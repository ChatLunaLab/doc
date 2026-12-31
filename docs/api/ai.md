# 模型运行时 {#ai}

:::info 参考
ChatLuna 的模型适配器实现 `@chatluna/ai` 定义的 `Provider` 接口。关于模型工厂、请求参数和响应流，请参阅以下文档。

- [提供商接口定义](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/core/src/provider.ts)
- [模型接口定义](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/core/src/model.ts)
- [编写模型提供商](/guide/extend/provider)
- [模型绑定](/architecture/models)
:::

`ctx.ai` 解析模型地址，选择提供商并绑定具体模型。`ctx.ai.chat(address)` 返回可复用的模型对象。直接提交消息可使用 [ctx.chatluna.chat()](./chatluna#chat)。

**服务**　`ctx.ai`　**来源**　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/service.ts)

## ctx.ai.model() {#model}

按模态和模型地址创建模型对象。各模态的快捷方法等价于传入对应的 `modality`。

**类型**

```ts twoslash
import type { Modality } from '@chatluna/ai'
import type { Model } from '@chatluna/ai-runtime'
interface AIService {
// ---cut---
model<M extends Modality>(modality: M, address: string): Model<M>
// ---cut-after---
}
```

## ctx.ai.chat() {#chat}

以下方法分别创建对话、向量、重排、绘图、语音合成、语音识别和判断模型。

```ts twoslash
import type { Model } from '@chatluna/ai-runtime'
interface AIService {
// ---cut---
chat: (address: string) => Model<'chat'>
embed: (address: string) => Model<'embed'>
rerank: (address: string) => Model<'rerank'>
draw: (address: string) => Model<'draw'>
speak: (address: string) => Model<'speak'>
listen: (address: string) => Model<'listen'>
decide: (address: string) => Model<'decide'>
// ---cut-after---
}
```

`provider:model` 指向具体模型。`@chat` 等角色由注册的解析器选择模型。绑定时才确定此次请求使用的具体地址。

**示例**

```ts twoslash
import type {} from '@chatluna/ai-runtime'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const model = ctx.ai.chat('@chat')
//    ^?
const bound = await model.bind()
//    ^?
console.log(bound.resolved.provider, bound.resolved.id)
```

## model.bind() {#bind}

解析模型地址，返回一次请求所用的绑定。绑定的 `resolved` 包含提供商 ID 和模型 ID，`caps` 描述模型能力。每个绑定只能调用一次 `call()`。

**类型**

```ts twoslash
import type { KeyTarget, Modality } from '@chatluna/ai'
import type { Bound } from '@chatluna/ai-runtime'
interface Model<M extends Modality> {
// ---cut---
bind(options?: {
  signal?: AbortSignal
  owner?: object
  timeout?: CallTimeout
  keyTarget?: KeyTarget
}): Promise<Bound<M>>

// ---cut-start---
}
// ---cut-end---
interface CallTimeout {
  first?: number
  idle?: number
  total?: number
}
```

`first` 限制等待首个有效片段的时间，`idle` 限制相邻有效片段的间隔，`total` 限制整个请求的耗时，包含重试。单位均为毫秒，设为 `0` 可关闭对应的限制。

### 指定密钥 {#key-target}

使用内置密钥池的提供商支持为单次请求指定密钥。

```ts twoslash
interface KeyTarget {
  readonly selector: string
  readonly mode: 'strict' | 'prefer'
}
```

- `selector` 为密钥标签或从 `0` 开始的数字索引，如 `'0'` 表示第一项。标签按完整名称匹配。
- `strict` 只使用指定的密钥。`prefer` 优先使用它，在它处于冷却期或请求遇到限流等密钥错误时，可以改用其他可用密钥。

两种模式都要求选择器能匹配到已配置的密钥。模型地址也可以携带选择条件，`@small#key=work` 对应 `strict`，`@small#key~=work` 和 `@small#key=work?` 对应 `prefer`。解析角色和别名时，最外层地址指定的条件优先于内层地址，地址上的条件优先于 `bind()` 的选项。

**示例**

```ts twoslash
import type {} from '@chatluna/ai-runtime'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const model = ctx.ai.chat('@small')
const bound = await model.bind({
  keyTarget: { selector: 'work', mode: 'strict' }
})
```

使用 [ChatLuna 服务](./chatluna)发起多次调用时，可以在派生的上下文中设置默认值。

```ts twoslash
import type {} from '@chatluna/ai-runtime/ops'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const work = ctx.intercept('chatluna:core', {
  keyTarget: { selector: 'work', mode: 'prefer' }
})
const result = await work.chatluna.ask({ model: '@small', prompt: '把「会议」译成英文。' })
```

**参考**　[密钥选择事件](./runtime-events#keys) · [配置多个密钥](/manual/usage/models#multiple-api-keys)

## ctx.ai.calls {#calls}

查询当前进程中正在执行的模型调用。运行时按 `spanId` 记录每一次尝试。同一会话里同时运行的两个请求各有一条记录。

```ts twoslash
import type { ActiveCall } from '@chatluna/ai-runtime'
interface ActiveCalls {
// ---cut---
get(spanId: string): ActiveCall | undefined
list(): ActiveCall[]
forSession(sessionId: string): ActiveCall[]
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/ai-runtime'
declare const ctx: Context
declare const sessionId: string
// ---cut---
const calls = ctx.ai.calls.forSession(sessionId)
const models = calls.map(call => call.providerId + ':' + call.modelId)
```

`list()` 按开始时间从近到远排列，最多保留 512 条活动记录。`forSession()` 以[会话日志 ID](./session) 筛选。调用结束后，对应记录会从列表中移除。列表变化时触发 [`ai/calls-change`](./runtime-events#ai-calls-change)。已经完成的调用可以在[用量](/manual/usage/usage)中查看。

## ctx.ai.keyStates() {#key-states}

读取一个运行中的提供商所报告的密钥状态。没有注册该提供商，或提供商没有实现 `keyStates()` 时，返回 `undefined`。

```ts twoslash
import type { ProviderKeyState } from '@chatluna/ai'
import type { ProviderId } from '@chatluna/symbol'
interface AIService {
// ---cut---
keyStates(id: ProviderId): readonly ProviderKeyState[] | undefined
// ---cut-after---
}
```

`tail` 和可选的 `label` 用来区分密钥。`resting` 表示密钥是否在冷却中，`restRemainingMs` 表示剩余毫秒数。提供商还可以在 `reason` 中给出原因。

## ctx.ai.provide() {#provide}

按提供商 ID 注册驱动实现。返回的句柄用于管理该提供商。

**类型**

```ts twoslash
import type { Provider } from '@chatluna/ai'
import type { ProviderHandle } from '@chatluna/ai-runtime'
import type { ProviderId } from '@chatluna/symbol'
interface AIService {
// ---cut---
provide(id: ProviderId, provider: Provider): ProviderHandle
// ---cut-after---
}
```

## ctx.ai.providers() {#providers}

`providers()` 返回已经注册的提供商。`configurableProviders()` 返回可供配置的选项，可能包含尚未配置的提供商。

**类型**

```ts twoslash
import type { ProviderInfo } from '@chatluna/ai-runtime'
import type { Context } from 'cordis'
type ConfigurableProvider = ReturnType<Context['ai']['configurableProviders']>[number]
interface AIService {
// ---cut---
providers(): readonly ProviderInfo[]
configurableProviders(): ConfigurableProvider[]
// ---cut-after---
}
```

## ctx.ai.role() {#role}

注册动态角色解析器或静态别名。前者在绑定时求值，后者指向另一个模型地址。可分别列出角色名和别名映射。

**类型**

```ts twoslash
import type { RoleResolver } from '@chatluna/ai-runtime'
import type { Disposable } from 'cordis'
interface AIService {
// ---cut---
role(
  name: string,
  resolve: RoleResolver,
  options?: { fallback?: boolean }
): Disposable
alias(name: string, target: string): Disposable
listRoles(): readonly string[]
listAliases(): readonly { name: string; target: string }[]
// ---cut-after---
}
```

## ctx.ai.models() {#models}

`models()` 按提供商和模态列出模型。`caps()` 读取指定地址的能力声明。两者均可传入取消信号。

**类型**

```ts twoslash
import type { CapabilityMap, Modality, ModelInfo } from '@chatluna/ai'
import type { ProviderId } from '@chatluna/symbol'
interface AIService {
// ---cut---
models(
  provider: ProviderId,
  modality: Modality,
  signal?: AbortSignal
): Promise<readonly ModelInfo[]>
caps<M extends Modality>(
  address: string,
  signal?: AbortSignal
): Promise<CapabilityMap[M]>
// ---cut-after---
}
```

## ctx.ai.use() {#use}

注册调用拦截器。传入 `owner` 可限定所属对象。返回的注销函数移除当前拦截器。

**类型**

```ts twoslash
import type { AIInterceptor } from '@chatluna/ai-runtime'
import type { Disposable } from 'cordis'
interface AIService {
// ---cut---
use(interceptor: AIInterceptor, options?: { owner?: object }): Disposable
// ---cut-after---
}
```

## ctx.ai.probe() {#probe}

`probe()` 按端点参数查询远端模型列表。`probeWith()` 为此操作注册处理函数。

**类型**

```ts twoslash
import type { ModelInfo, ProbeInput } from '@chatluna/ai'
import type { ProbeHook } from '@chatluna/ai-runtime'
import type { ProviderId } from '@chatluna/symbol'
import type { Disposable } from 'cordis'
interface AIService {
// ---cut---
probe(
  provider: ProviderId,
  endpoint: ProbeInput
): Promise<readonly ModelInfo[]>
probeWith(hook: ProbeHook): Disposable
// ---cut-after---
}
```

## ctx.ai.compact() {#compact}

请求提供商使用原生压缩能力处理消息，返回原生内容块。会话级压缩流程见 [ctx.chatluna.compaction](./compaction)。

**类型**

```ts twoslash
import type { ChatMessage, ChatNativeBlock } from '@chatluna/message'
interface AIService {
// ---cut---
compact(
  address: string,
  input: readonly ChatMessage[],
  signal?: AbortSignal
): Promise<readonly ChatNativeBlock[]>
// ---cut-after---
}
```
