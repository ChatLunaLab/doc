# 运行时事件 {#runtime-events}

:::info 参考
运行时事件使用 Cordis 的事件系统。有关各类分发方法和返回值的说明，请参阅以下文档。

- [Cordis 事件分发](https://cordis.dev/reference/cordis/cordis/events)
- [事件分发](./events)
- [工具授权](./permissions#authorize)
- [模型绑定](/architecture/models)
:::

下列签名节选自各服务对 `Events` 的类型声明。

## 会话索引 {#conversation}

### chatluna/conversation-change {#chatluna-conversation-change}

当前会话指针发生变更，可以据此刷新会话列表。

```ts twoslash
import type { ConversationChange } from '@chatluna/conversations'
interface Events {
// ---cut---
'chatluna/conversation-change'(change: ConversationChange): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/conversations/core/src/service.ts)

### chatluna/conversation-identity-change {#chatluna-conversation-identity-change}

会话键关联的路由身份发生变化后触发。`previous` 和 `current` 分别表示变更前后的身份。首次写入时省略 `previous`，移除时省略 `current`。只切换当前日志时，身份相同就会跳过这次通知。

```ts twoslash
import type { ConversationIdentityChange } from '@chatluna/conversations'
interface Events {
// ---cut---
'chatluna/conversation-identity-change'(change: ConversationIdentityChange): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/conversations/core/src/heads.ts)

### chatluna/session-branch {#chatluna-session-branch}

会话日志创建分支后触发。`parent` 是父日志 ID，`session` 是子日志。`at` 表示子日志共享的条目数，`parentLength` 是分叉时父日志的长度。当两者相等时，`isHead` 为 `true`。要同步远端会话，请实现[运行时的分叉钩子](./agent-runtime#fork)。

```ts twoslash
import type { SessionBranchEvent } from '@chatluna/session'
interface Events {
// ---cut---
'chatluna/session-branch'(event: SessionBranchEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/session`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/session/core/src/service.ts)

### chatluna/session-title-updated {#chatluna-session-title-updated}

标题更新时给出日志 ID、标题和来源。

```ts twoslash
import type { TitleSource } from '@chatluna/conversations'
interface Events {
// ---cut---
'chatluna/session-title-updated'(payload: {
  sessionId: string
  title: string
  source: TitleSource
}): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/conversations/core/src/service.ts)

### chatluna/sessions-removed {#chatluna-sessions-removed}

收到已删除的日志 ID 列表，可用于清理索引。

```ts twoslash
interface Events {
// ---cut---
'chatluna/sessions-removed'(payload: { ids: readonly string[] }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/conversations/core/src/service.ts)

### chatluna/conversation-record {#chatluna-conversation-record}

会话写入插件执行记录等标记时触发。参数是发生变化的日志 ID。轨迹页面据此重新读取这份日志。

```ts twoslash
import type { SessionId } from '@chatluna/symbol'
interface Events {
// ---cut---
'chatluna/conversation-record'(sessionId: SessionId): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/conversations/core/src/service.ts)

### chatluna/sessions-indexed {#chatluna-sessions-indexed}

会话索引批量写入或更新后触发。`count` 是本次处理的记录数。会话列表可以据此重新查询。

```ts twoslash
interface Events {
// ---cut---
'chatluna/sessions-indexed'(payload: { count: number }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/conversations/core/src/service.ts)

### chatluna/conversation-removed {#chatluna-conversation-removed}

会话键和当前日志的关联移除后触发。[删除或解除关联](./conversations#remove)都会触发此事件。要取得已删除的日志 ID，请监听 [`chatluna/sessions-removed`](#chatluna-sessions-removed)。

```ts twoslash
interface Events {
// ---cut---
'chatluna/conversation-removed'(payload: {
  conversationKey: string
  sessionId?: string
}): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/conversations/core/src/service.ts)

## 配置变更 {#configuration}

### chatluna/config-change {#chatluna-config-change}

配置写入结束后触发。`by`、`ids` 和 `reason` 记录操作者、受影响的条目和原因。写入失败时也会触发，`ok` 为 `false`，`error` 给出失败原因。

```ts twoslash
import type { ConfigChangeEvent } from '@chatluna/runtime-config'
interface Events {
// ---cut---
'chatluna/config-change'(payload: ConfigChangeEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/runtime-config`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/runtime/config/src/writer.ts)

### chatluna/rules-change {#chatluna-rules-change}

场景规则或引擎可用性变化时触发。`revision` 是当前版本号。调用 [`ctx.chatluna.routing.invalidate()`](./routing#invalidate) 时，即使版本号相同也会收到通知。

```ts twoslash
interface Events {
// ---cut---
'chatluna/rules-change'(change: { revision: number }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/routing`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/routing/core/src/service.ts)

### routing/peer-profile {#routing-peer-profile}

[查询聊天对象的资料](./routing#peers)时，`event.profile` 包含从平台取得的名称和头像。可以调用 `next()` 取得后续处理的结果，再返回补充过的 `PeerProfile`。

```ts twoslash
import type { PeerProfile, PeerProfileEvent } from '@chatluna/routing'
interface Events {
// ---cut---
'routing/peer-profile'(event: PeerProfileEvent, next: () => PeerProfile): PeerProfile
// ---cut-after---
}
```

**分发方式**　`waterfall`　[`@chatluna/routing`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/routing/core/src/peers.ts)

### registry/change {#registry-change}

工具、提示词、上下文区块、MCP 服务器、技能、消息元素或操作注册和撤销时触发。`op` 为 `register` 或 `unregister`。`registrant` 提供注册插件的名称和可用的条目信息。

```ts twoslash
import type { RegistrationEvent } from '@chatluna/utils'
interface Events {
// ---cut---
'registry/change'(event: RegistrationEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/utils`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/core/utils/src/registrant.ts)

### chatluna/runtime-plugin {#chatluna-runtime-plugin}

动态插件的运行状态发生变化时触发。`pluginId` 标识插件，`status` 可以是 `draft`、`checked`、`starting`、`running`、`waiting`、`failed` 或 `stopped`。等待服务就绪时可以读取 `missingServices`，失败时可以从 `error` 取得诊断信息。

```ts twoslash
import type { RuntimePluginStateEvent } from '@chatluna/runtime-config'
interface Events {
// ---cut---
'chatluna/runtime-plugin'(payload: RuntimePluginStateEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/runtime-config`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/runtime/config/src/types.ts)

### prompt/variables {#prompt-variables}

模板变量目录变化时触发。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/prompt'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('prompt/variables', listener)
```

**分发方式**　`emit`　[`@chatluna/prompt`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/prompt/core/src/index.ts)

### presets/change {#presets-change}

预设目录变化时触发。需要完整记录时重新查询 `ctx.chatluna.presets.list()`。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/preset'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('presets/change', listener)
```

**分发方式**　`emit`　[`@chatluna/preset`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/preset/core/src/index.ts)

### presets/remove {#presets-remove}

预设移除时传入预设 ID。

```ts twoslash
interface Events {
// ---cut---
'presets/remove'(id: string): Promise<void>
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/preset`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/preset/core/src/index.ts)

## 插件安装 {#installation}

### packages/change {#packages-change}

安装成功或强制刷新后，包管理服务在释放写入队列后分发这次扫描的[快照](./installer#snapshot)。监听器可以直接使用 `snapshot.packages` 读取包声明。

```ts twoslash
import type { PackageSnapshot } from '@chatluna/runtime-packages'
interface Events {
// ---cut---
'packages/change'(event: { snapshot: PackageSnapshot }): void
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/runtime-packages`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/runtime/packages/src/service.ts)

### packages/before-mount {#packages-before-mount}

安装后准备添加普通插件条目时触发。返回 `true` 跳过本次挂载。例如，已经由提供商页面接管的包会在用户保存配置时创建实例。

```ts twoslash
import type { PackageMount } from '@chatluna/runtime-packages'
interface Events {
// ---cut---
'packages/before-mount'(event: PackageMount): boolean | undefined
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/runtime-packages`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/runtime/packages/src/transactions.ts)

### chatluna/market-change {#chatluna-market-change}

索引开始刷新、来源返回新结果或整个刷新任务结束时触发。通过 [`snapshot()`](./market#snapshot) 的 `loading` 判断刷新是否结束。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/market'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('chatluna/market-change', listener)
```

**分发方式**　`parallel`　[`@chatluna/market`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/market/core/src/index.ts)

### chatluna/installer-log {#chatluna-installer-log}

包管理器产生一行输出时触发。`requestId` 关联安装请求，`stream` 表示 `stdout` 或 `stderr`，`line` 是这一行的内容。

```ts twoslash
import type { InstallerLog } from '@chatluna/runtime-packages'
interface Events {
// ---cut---
'chatluna/installer-log'(event: InstallerLog): void
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/runtime-packages`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/runtime/packages/src/index.ts)

### chatluna/installer-change {#chatluna-installer-change}

包管理器返回结果后触发。`deps` 是本次提交的依赖变更，`result` 包含退出码、命令输出和可能的重启提示。安装是否成功请检查 [`result.code`](./installer#install)。

```ts twoslash
import type { InstallerChange } from '@chatluna/runtime-packages'
interface Events {
// ---cut---
'chatluna/installer-change'(event: InstallerChange): void
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/runtime-packages`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/runtime/packages/src/index.ts)

### chatluna/updates-available {#chatluna-updates-available}

监管进程完成更新检查后，`@chatluna/runtime-daemon` 将收到的包列表转发到实例。`packages` 中每一项均包含 `name`，还可以包含 `current`、`latest` 和 `compatible`。

```ts twoslash
import type { UpdatesAvailable } from '@chatluna/runtime-inspect'
interface Events {
// ---cut---
'chatluna/updates-available'(payload: UpdatesAvailable): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/runtime-inspect`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/plugins/runtime/runtime-inspect/src/types.ts)

## 模型请求 {#model}

### chatluna/model-change {#chatluna-model-change}

代理使用的模型选择发生变化时触发。`source` 表示选择的来源。要获取具体一次请求使用的模型，请监听 [`ai/model-bound`](#ai-model-bound)。

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { ModelSelection } from '@chatluna/agent-model-selection'
interface Events {
// ---cut---
'chatluna/model-change'(payload: {
  agent: Agent
  model: string
  source: ModelSelection['source']
}): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent-model-selection`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/model-selection/src/index.ts)

### providers/change {#providers-change}

[提供商模板](./providers#recipes)或驱动的注册发生变化时触发。控制台收到此事件后会刷新可添加的提供商。已加载的模型提供商发生变化时，运行时还会发送 [`ai/providers-change`](#ai-providers-change)。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/provider-registry'
declare const ctx: Context
declare function listener(): void
// ---cut---
ctx.on('providers/change', listener)
```

**分发方式**　`emit`　[`@chatluna/provider-registry`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/provider/registry/src/registry.ts)

### ai/providers-change {#ai-providers-change}

已注册的提供商集合变化时触发。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/ai-runtime'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('ai/providers-change', listener)
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/index.ts)

### ai/group-health-change {#ai-group-health-change}

[路由组](/architecture/reliability#groups)中成员的健康状态发生变化时触发。例如，成员连续失败进入冷却期，或冷却期结束时，控制台都会收到通知。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/ai-group'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('ai/group-health-change', listener)
```

**分发方式**　`emit`　[`@chatluna/ai-group`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/group/src/index.ts)

### model-catalog/updated {#model-catalog-updated}

从 models.dev 取得并载入新版本的模型目录后触发。服务器返回 `304` 或目录内容与上次相同时，插件只更新检查时间。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/ai-models-dev'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('model-catalog/updated', listener)
```

**分发方式**　`emit`　[`@chatluna/ai-models-dev`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/models-dev/src/index.ts)

### ai/caps-change {#ai-caps-change}

模型能力声明变化时触发。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/ai-runtime'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('ai/caps-change', listener)
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/index.ts)

### ai/model-bound {#ai-model-bound}

追踪中的模型调用完成绑定时触发。参数为追踪区间、实际提供商和模型 ID。

```ts twoslash
import type { Span } from '@chatluna/trace'
interface Events {
// ---cut---
'ai/model-bound'(span: Span, provider: string, model: string): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/index.ts)

### ai/calls-change {#ai-calls-change}

模型调用开始、结束或随会话释放时触发。`sessionId` 标识受影响的会话日志。没有关联会话的请求会省略它。

```ts twoslash
interface Events {
// ---cut---
'ai/calls-change'(sessionId?: string): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/calls.ts)

控制台的 `usage.running` 在收到通知后重新读取 [`ctx.ai.calls.list()`](./ai#calls)。持久化用量记录的通知见 [`usage/recorded`](./plugin-events#usage-recorded)。

### ai/unavailable {#ai-unavailable}

解析模型地址时，如果对应的提供商尚未注册，可以返回另一个地址。运行时最多接受一次替换。返回 `undefined` 可让后续监听器继续处理。

```ts twoslash
import type { UnavailableModel } from '@chatluna/ai-runtime'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'ai/unavailable'(model: UnavailableModel): Awaitable<string | undefined>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/index.ts)

### ai/retry {#ai-retry}

决定重试时触发。`attempt` 从 1 开始，`delayMs` 是本次等待的毫秒数。此次重试改用非流式请求时，`fallback` 为 `'non-stream'`。

```ts twoslash
import type { AIRetryEventPayload } from '@chatluna/ai-retry'
interface Events {
// ---cut---
'ai/retry'(payload: AIRetryEventPayload): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/ai-retry`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/plugins/ai/ai-retry/src/events.ts)

### ai/retry-started {#ai-retry-started}

等待结束，即将开始第 `attempt` 次重试时触发。若等待期间请求已被取消，这个事件就不会触发。

```ts twoslash
import type { AIRetryStartedEventPayload } from '@chatluna/ai-retry'
interface Events {
// ---cut---
'ai/retry-started'(payload: AIRetryStartedEventPayload): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/ai-retry`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/plugins/ai/ai-retry/src/events.ts)

### ai/before-dispatch {#ai-before-dispatch}

对话请求经过各个 `before` 拦截器后、交给提供商之前触发。`params` 是即将发送的参数，`resolved` 给出提供商和模型，`facts.degradations` 列出本次调用中已生效的降级规则。

运行时会等待监听器执行完毕。监听器抛出异常会使本次请求以不可重试的协议错误结束。可以用 `callId` 将这里的参数和下方的 `ai/exchange` 对应起来。

```ts twoslash
import type { BeforeDispatchEvent } from '@chatluna/ai-runtime'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'ai/before-dispatch'(payload: BeforeDispatchEvent): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/index.ts)

### ai/exchange {#ai-exchange}

提供商记录请求或响应时触发。`request` 和 `response` 都是可选的脱敏快照。结构化提取还可以通过 `attempt` 报告某一次解析或校验的结果。

```ts twoslash
import type { AIExchangeEvent } from '@chatluna/ai-runtime'
interface Events {
// ---cut---
'ai/exchange'(payload: AIExchangeEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/index.ts)

### ai/http-timing {#ai-http-timing}

收到模型请求的 HTTP 耗时数据时触发。`timing` 给出各阶段的计时，`callId` 和 `trace` 可用于关联调用。

```ts twoslash
import type { AIHttpTimingEvent } from '@chatluna/ai-runtime'
interface Events {
// ---cut---
'ai/http-timing'(payload: AIHttpTimingEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/index.ts)

## 提供商密钥 {#keys}

### provider/key-target {#provider-key-target}

使用密钥池的提供商调用此事件，读取当前请求的[密钥选择条件](./ai#key-target)。没有指定密钥时返回 `undefined`。

```ts twoslash
import type { KeyTarget } from '@chatluna/ai'
interface Events {
// ---cut---
'provider/key-target'(): KeyTarget | undefined
// ---cut-after---
}
```

**分发方式**　`bail`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/index.ts)

### provider/key-used {#provider-key-used}

密钥池成功发起调用后，报告从 0 开始的索引 `keyIndex`、末四位 `keyTail` 和可选的标签 `keyLabel`。实际使用的密钥和首选密钥不同时，`keyDegraded` 为 `true`。只有一个无标签的密钥且请求未指定密钥时，内置密钥池会省略这个事件。

```ts twoslash
import type { KeyHit } from '@chatluna/ai'
interface Events {
// ---cut---
'provider/key-used'(hit: KeyHit): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/index.ts)

## 文件引用 {#files}

### file/resolve {#file-resolve}

解析文件引用。监听器返回 [`ResolvedFile`](./files#resolve-file) 时，调用方可以先检查元数据，再决定是否读取内容。返回 `undefined` 继续查找，返回 `false` 表示该插件负责这个引用，但资源不可用。示例见[解析文件引用](/guide/extend/files#resolving-references)。

```ts twoslash
import type { Awaitable } from '@chatluna/utils'
import type { ResolvedFile } from '@chatluna/storage-files'
interface Events {
// ---cut---
'file/resolve'(reference: string): Awaitable<ResolvedFile | false | undefined>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/storage-files`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/storage/files/src/ref.ts)

### file/invalidate {#file-invalidate}

引用指向的内容发生变化或已删除时触发。临时文件服务会同时传入按文件 ID 生成的引用和按文件名生成的别名。按引用缓存内容的插件需要清除这两项。

```ts twoslash
interface Events {
// ---cut---
'file/invalidate'(reference: string, alias?: string): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/storage-files`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/storage/files/src/store.ts)

### ai/file-downgraded {#ai-file-downgraded}

提供商将无法直接发送的附件替换为文字说明时触发。`mediaType` 和可选的 `filename` 标识附件，`reason` 说明替换原因。

```ts twoslash
import type { AIFileDowngradedEvent } from '@chatluna/ai-runtime'
interface Events {
// ---cut---
'ai/file-downgraded'(payload: AIFileDowngradedEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/index.ts)

## 调用追踪 {#trace}

### chatluna/span-start {#chatluna-span-start}

创建 [Span](./trace#span) 时通知监听器。`payload.span` 包含 `traceId`、`id`、`parentId` 和开始时间。

```ts twoslash
import type { TraceSpanEventPayload } from '@chatluna/trace'
interface Events {
// ---cut---
'chatluna/span-start'(payload: TraceSpanEventPayload): void
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/trace`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/trace/core/src/index.ts)

### chatluna/span-end {#chatluna-span-end}

Span 结束时触发。`payload.span` 是结束时的快照，包含状态、结束时间和累计用量。发送通知时，追踪服务会继续处理后续调用。

```ts twoslash
import type { TraceSpanEventPayload } from '@chatluna/trace'
interface Events {
// ---cut---
'chatluna/span-end'(payload: TraceSpanEventPayload): void
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/trace`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/trace/core/src/index.ts)

## 控制台交互 {#interaction}

### web-chat/live {#web-chat-live}

网页会话的回合开始、结束或产生实时输出时触发。`kind: 'tool-update'` 表示工具执行进度。客户端使用 [`/live` 事件流](./http-streams#live)接收这些变化。

至少有一个客户端连接到实时流时，服务才会分发此事件。插件如果需要持续接收 Agent 的输出，请监听 [`chatluna/agent-output`](./agent-events#chatluna-agent-output)。

```ts twoslash
import type { WebLiveEvent } from '@chatluna/chat-web'
interface Events {
// ---cut---
'web-chat/live'(event: WebLiveEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat-web`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/web/src/service.ts)

### chatluna/interaction-widget-updated {#chatluna-interaction-widget-updated}

待处理的[交互请求](./interaction)更新组件时触发。`id` 用于找到原来的问题，`spec` 包含新的交互内容。

```ts twoslash
import type { AskSpec } from '@chatluna/interaction'
interface Events {
// ---cut---
'chatluna/interaction-widget-updated'(id: string, spec: AskSpec): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/interaction`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/interaction/core/src/index.ts)

### chatluna/interaction-changed {#chatluna-interaction-changed}

网页端的交互列表发生变化。需要展示待处理问题时，重新读取当前会话的交互列表。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/interaction-web'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('chatluna/interaction-changed', listener)
```

**分发方式**　`emit`　[`@chatluna/interaction-web`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/interaction/web/src/index.ts)

## 上下文压缩 {#compaction}

### compaction/cache-ttl {#compaction-cache-ttl}

当 `idleTiming` 为 `cache` 时，自动压缩插件通过此事件查询模型的[提示词缓存有效期](/architecture/compaction#cache-ttl)，单位为毫秒。返回 `undefined` 表示无法估计。

```ts twoslash
interface Events {
// ---cut---
'compaction/cache-ttl'(target: { provider: string; model: string }): number | undefined
// ---cut-after---
}
```

**分发方式**　`bail`　[`@chatluna/compaction`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/compaction/core/src/types.ts)

### chatluna/compact-before {#chatluna-compact-before}

在压缩前补充说明，或返回 `{ block: '原因' }` 阻止本次压缩。

```ts twoslash
import type { CompactBeforeHook } from '@chatluna/compaction'
interface Events {
// ---cut---
'chatluna/compact-before'(
  hook: CompactBeforeHook
): { block: string } | void | Promise<{ block: string } | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/compaction`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/compaction/core/src/types.ts)

### chatluna/compact-after {#chatluna-compact-after}

压缩完成后传入 Agent 和实际写入的 `cut` 条目。

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { CutEntry } from '@chatluna/session'
interface Events {
// ---cut---
'chatluna/compact-after'(hook: {
  agent: Agent
  cut: CutEntry
}): void | Promise<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/compaction`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/compaction/core/src/types.ts)

## 工具授权 {#tool}

### chatluna/run-code-workers {#chatluna-run-code-workers}

查询[对话配置工具](/manual/usage/tools#self-configuration)的工作线程状态。未加载相应服务时返回 `undefined`。

```ts twoslash
import type { WorkerDiagnostics } from '@chatluna/tool-config/worker'
interface Events {
// ---cut---
'chatluna/run-code-workers'(): WorkerDiagnostics | undefined
// ---cut-after---
}
```

**分发方式**　`bail`　[`@chatluna/tool-config`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/tool/config/src/runner.ts)

### chatluna/tool-change {#chatluna-tool-change}

工具目录发生变化。提供 `agent` 时，变更只涉及该代理。监听器可以重新读取[当前代理可用的工具](./tools)。

```ts twoslash
interface Events {
// ---cut---
'chatluna/tool-change'(payload?: { agent?: object }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/tool/core/src/service.ts)

### chatluna/tool-before {#chatluna-tool-before}

在工具执行前检查调用。可以返回含 `block` 的对象说明阻止原因。

```ts twoslash
import type { ToolBeforeHook } from '@chatluna/tool'
interface Events {
// ---cut---
'chatluna/tool-before'(
  hook: ToolBeforeHook
): { block: string } | void | Promise<{ block: string } | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/tool/core/src/hooks.ts)

### chatluna/tool-authorize {#chatluna-tool-authorize}

进入工具授权时触发，返回授权结果可结束后续判定。

```ts twoslash
import type { ToolAuthorizeRequest, ToolAuthorizeResult } from '@chatluna/permission'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'chatluna/tool-authorize'(
  request: ToolAuthorizeRequest
): Awaitable<ToolAuthorizeResult | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/permission/core/src/service.ts)

### chatluna/permission-settle {#chatluna-permission-settle}

投递普通审批请求前，等级策略可以返回带有决定和决定方的 `Answered`。返回 `undefined` 则继续后续的审批流程。

```ts twoslash
import type { Answered, PermissionQuestion } from '@chatluna/permission'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'chatluna/permission-settle'(question: PermissionQuestion): Awaitable<Answered | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/permission/core/src/service.ts)

### chatluna/permission-ask {#chatluna-permission-ask}

投递审批问题时触发。普通的当前会话请求可以直接返回答复。需要人工确认、严格答复或转交所有者时，权限服务会继续等待符合条件的答复。

```ts twoslash
import type { Answer, PermissionQuestion } from '@chatluna/permission'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'chatluna/permission-ask'(
  question: PermissionQuestion
): Awaitable<Answer | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/permission/core/src/service.ts)

### chatluna/permission-answer {#chatluna-permission-answer}

进入交互投递的请求结束后触发。事件包含问题 ID 和答复，供界面移除已处理的卡片。

```ts twoslash
import type { PermissionAnswerEvent } from '@chatluna/permission'
interface Events {
// ---cut---
'chatluna/permission-answer'(event: PermissionAnswerEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/permission/core/src/service.ts)

### chatluna/permission-log {#chatluna-permission-log}

记录一次权限判定时触发。要显示被拒绝的请求，可以根据记录的判定结果筛选。

```ts twoslash
import type { PermissionLog } from '@chatluna/permission'
interface Events {
// ---cut---
'chatluna/permission-log'(log: PermissionLog): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/permission/core/src/service.ts)

### chatluna/permission-rules {#chatluna-permission-rules}

首次载入或更新权限规则、默认等级时触发。需要展示当前规则的界面可以在这里重新读取 [`rules()`](./permissions#rules)。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/permission'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('chatluna/permission-rules', listener)
```

**分发方式**　`emit`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/permission/core/src/service.ts)

### chatluna/tool-start {#chatluna-tool-start}

工具开始执行时触发。可以用 `callId` 关联后续结果。

```ts twoslash
import type { ToolCall } from '@chatluna/tool'
interface Events {
// ---cut---
'chatluna/tool-start'(call: ToolCall): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/tool/core/src/hooks.ts)

### chatluna/tool-after {#chatluna-tool-after}

工具处理结束后触发，等待监听器完成。

```ts twoslash
import type { ToolAfterHook } from '@chatluna/tool'
interface Events {
// ---cut---
'chatluna/tool-after'(hook: ToolAfterHook): void | Promise<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/tool/core/src/hooks.ts)
