# 模型运行时 {#ai}

:::info 参考
ChatLuna 的模型适配器实现 `@chatluna/ai` 定义的 `Provider` 接口。关于模型工厂、请求参数和响应流，请参阅以下文档。

- [提供商接口定义](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/ai/core/src/provider.ts)
- [模型接口定义](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/ai/core/src/model.ts)
- [编写模型提供商](/guide/extend/provider)
- [模型绑定](/architecture/models)
:::

`ctx.ai` 解析模型地址，选择提供商并绑定具体模型。`ctx.ai.chat(address)` 返回可复用的模型对象。直接提交消息可使用 [ctx.chatluna.chat()](./chatluna#chat)。

**服务**　`ctx.ai`　**来源**　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/ai/runtime/src/service.ts)

## ctx.ai.model() {#model}

按模态和模型地址创建模型对象。各模态的快捷方法等价于传入对应的 `modality`。

**类型**

```ts
model<M extends Modality>(modality: M, address: string): Model<M>
```

## ctx.ai.chat() {#chat}

以下方法分别创建对话、向量、重排、绘图、语音合成、语音识别和判断模型。

```ts
chat: (address: string) => Model<'chat'>
embed: (address: string) => Model<'embed'>
rerank: (address: string) => Model<'rerank'>
draw: (address: string) => Model<'draw'>
speak: (address: string) => Model<'speak'>
listen: (address: string) => Model<'listen'>
decide: (address: string) => Model<'decide'>
```

`provider:model` 指向具体模型。`@chat` 等角色由注册的解析器选择模型。绑定时才确定此次请求使用的具体地址。

**示例**

```ts
const model = ctx.ai.chat('@chat')
const bound = await model.bind()
console.log(bound.resolved.provider, bound.resolved.id)
```

## ctx.ai.provide() {#provide}

按提供商 ID 注册驱动实现。返回的句柄用于管理该提供商。

**类型**

```ts
provide(id: ProviderId, provider: Provider): ProviderHandle
```

## ctx.ai.providers() {#providers}

`providers()` 返回已经注册的提供商。`configurableProviders()` 返回可供配置的选项，可能包含尚未配置的提供商。

**类型**

```ts
providers(): readonly ProviderInfo[]
configurableProviders(): ConfigurableProvider[]
```

## ctx.ai.role() {#role}

注册动态角色解析器或静态别名。前者在绑定时求值，后者指向另一个模型地址。可分别列出角色名和别名映射。

**类型**

```ts
role(
  name: string,
  resolve: RoleResolver,
  options?: { fallback?: boolean }
): Disposable
alias(name: string, target: string): Disposable
listRoles(): readonly string[]
listAliases(): readonly { name: string; target: string }[]
```

## ctx.ai.models() {#models}

`models()` 按提供商和模态列出模型。`caps()` 读取指定地址的能力声明。两者均可传入取消信号。

**类型**

```ts
models(
  provider: ProviderId,
  modality: Modality,
  signal?: AbortSignal
): Promise<readonly ModelInfo[]>
caps<M extends Modality>(
  address: string,
  signal?: AbortSignal
): Promise<CapabilityMap[M]>
```

## ctx.ai.use() {#use}

注册调用拦截器。传入 `owner` 可限定所属对象。返回的注销函数移除当前拦截器。

**类型**

```ts
use(interceptor: AIInterceptor, options?: { owner?: object }): Disposable
```

## ctx.ai.probe() {#probe}

`probe()` 按端点参数查询远端模型列表。`probeWith()` 为此操作注册处理函数。

**类型**

```ts
probe(
  provider: ProviderId,
  endpoint: ProbeInput
): Promise<readonly ModelInfo[]>
probeWith(hook: ProbeHook): Disposable
```

## ctx.ai.compact() {#compact}

请求提供商使用原生压缩能力处理消息，返回原生内容块。会话级压缩流程见 [ctx.compaction](./compaction)。

**类型**

```ts
compact(
  address: string,
  input: readonly ChatMessage[],
  signal?: AbortSignal
): Promise<readonly ChatNativeBlock[]>
```
