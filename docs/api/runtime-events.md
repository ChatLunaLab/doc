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

```ts
'chatluna/conversation-change'(change: ConversationChange): void
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/conversations/core/src/service.ts)

### chatluna/session-branch {#chatluna-session-branch}

会话日志创建分支后触发。`parent` 是父日志 ID，`session` 是子日志。`at` 表示子日志共享的条目数，`parentLength` 是分叉时父日志的长度。当两者相等时，`isHead` 为 `true`。要同步远端会话，请实现[运行时的分叉钩子](./agent-runtime#fork)。

```ts
'chatluna/session-branch'(event: SessionBranchEvent): void
```

**分发方式**　`emit`　[`@chatluna/session`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/session/core/src/service.ts)

### chatluna/session-title-updated {#chatluna-session-title-updated}

标题更新时给出日志 ID、标题和来源。

```ts
'chatluna/session-title-updated'(payload: {
  sessionId: string
  title: string
  source: TitleSource
}): void
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/conversations/core/src/service.ts)

### chatluna/sessions-removed {#chatluna-sessions-removed}

收到已删除的日志 ID 列表，可用于清理索引。

```ts
'chatluna/sessions-removed'(payload: { ids: readonly string[] }): void
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/conversations/core/src/service.ts)

### chatluna/conversation-record {#chatluna-conversation-record}

会话写入插件执行记录等标记时触发。参数是发生变化的日志 ID。轨迹页面据此重新读取这份日志。

```ts
'chatluna/conversation-record'(sessionId: SessionId): void
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/conversations/core/src/service.ts)

### chatluna/sessions-indexed {#chatluna-sessions-indexed}

会话索引批量写入或更新后触发。`count` 是本次处理的记录数。会话列表可以据此重新查询。

```ts
'chatluna/sessions-indexed'(payload: { count: number }): void
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/conversations/core/src/service.ts)

### chatluna/conversation-removed {#chatluna-conversation-removed}

会话键和当前日志的关联移除后触发。[删除或解除关联](./conversations#remove)都会触发此事件。要取得已删除的日志 ID，请监听 [`chatluna/sessions-removed`](#chatluna-sessions-removed)。

```ts
'chatluna/conversation-removed'(payload: { conversationKey: string }): void
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/conversations/core/src/service.ts)

## 配置变更 {#configuration}

### chatluna/config-change {#chatluna-config-change}

配置写入结束后触发。`by`、`ids` 和 `reason` 记录操作者、受影响的条目和原因。写入失败时也会触发，`ok` 为 `false`，`error` 给出失败原因。

```ts
'chatluna/config-change'(payload: ConfigChangeEvent): void
```

**分发方式**　`emit`　[`@chatluna/runtime-config`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/runtime/config/src/writer.ts)

### chatluna/rules-change {#chatluna-rules-change}

场景规则或引擎可用性变化时触发。`revision` 是当前版本号。调用 [`ctx.routing.invalidate()`](./routing#invalidate) 时，即使版本号相同也会收到通知。

```ts
'chatluna/rules-change'(change: { revision: number }): void
```

**分发方式**　`emit`　[`@chatluna/routing`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/routing/core/src/service.ts)

### routing/peer-profile {#routing-peer-profile}

[查询聊天对象的资料](./routing#peers)时，`event.profile` 包含从平台取得的名称和头像。可以调用 `next()` 取得后续处理的结果，再返回补充过的 `PeerProfile`。

```ts
'routing/peer-profile'(event: PeerProfileEvent, next: () => PeerProfile): PeerProfile
```

**分发方式**　`waterfall`　[`@chatluna/routing`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/routing/core/src/peers.ts)

### registry/change {#registry-change}

工具、提示词、上下文区块、MCP 服务器、技能、消息元素或操作注册和撤销时触发。`op` 为 `register` 或 `unregister`。`registrant` 提供注册插件的名称和可用的条目信息。

```ts
'registry/change'(event: RegistrationEvent): void
```

**分发方式**　`emit`　[`@chatluna/utils`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/core/utils/src/registrant.ts)

### chatluna/runtime-plugin {#chatluna-runtime-plugin}

动态插件的运行状态发生变化时触发。`pluginId` 标识插件，`status` 可以是 `draft`、`checked`、`starting`、`running`、`waiting`、`failed` 或 `stopped`。等待服务就绪时可以读取 `missingServices`，失败时可以从 `error` 取得诊断信息。

```ts
'chatluna/runtime-plugin'(payload: RuntimePluginStateEvent): void
```

**分发方式**　`emit`　[`@chatluna/runtime-config`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/runtime/config/src/types.ts)

### prompt/variables {#prompt-variables}

模板变量目录变化时触发。

```ts
'prompt/variables'(): void
```

**分发方式**　`emit`　[`@chatluna/prompt`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/prompt/core/src/index.ts)

### presets/change {#presets-change}

预设目录变化时触发。需要完整记录时重新查询 `ctx.presets.list()`。

```ts
'presets/change'(): void
```

**分发方式**　`emit`　[`@chatluna/preset`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/preset/core/src/index.ts)

### presets/remove {#presets-remove}

预设移除时传入预设 ID。

```ts
'presets/remove'(id: string): Promise<void>
```

**分发方式**　`parallel`　[`@chatluna/preset`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/preset/core/src/index.ts)

## 插件安装 {#installation}

### chatluna/market-change {#chatluna-market-change}

索引开始刷新、来源返回新结果或整个刷新任务结束时触发。通过 [`snapshot()`](./market#snapshot) 的 `loading` 判断刷新是否结束。

```ts
'chatluna/market-change'(): void
```

**分发方式**　`parallel`　[`@chatluna/market`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/market/core/src/index.ts)

### chatluna/installer-log {#chatluna-installer-log}

包管理器产生一行输出时触发。`requestId` 关联安装请求，`stream` 表示 `stdout` 或 `stderr`，`line` 是这一行的内容。

```ts
'chatluna/installer-log'(event: InstallerLog): void
```

**分发方式**　`parallel`　[`@chatluna/runtime-packages`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/runtime/packages/src/index.ts)

### chatluna/installer-change {#chatluna-installer-change}

包管理器返回结果后触发。`deps` 是本次提交的依赖变更，`result` 包含退出码、命令输出和可能的重启提示。安装是否成功请检查 [`result.code`](./installer#install)。

```ts
'chatluna/installer-change'(event: InstallerChange): void
```

**分发方式**　`parallel`　[`@chatluna/runtime-packages`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/runtime/packages/src/index.ts)

### chatluna/updates-available {#chatluna-updates-available}

监管进程完成更新检查后，`@chatluna/runtime-daemon` 将收到的包列表转发到实例。`packages` 中每一项均包含 `name`，还可以包含 `current`、`latest` 和 `compatible`。

```ts
'chatluna/updates-available'(payload: UpdatesAvailable): void
```

**分发方式**　`emit`　[`@chatluna/runtime-inspect`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/runtime/runtime-inspect/src/types.ts)

## 模型请求 {#model}

### chatluna/model-change {#chatluna-model-change}

代理使用的模型选择发生变化时触发。`source` 表示选择的来源。要获取具体一次请求使用的模型，请监听 [`ai/model-bound`](#ai-model-bound)。

```ts
'chatluna/model-change'(payload: {
  agent: Agent
  model: string
  source: ModelSelection['source']
}): void
```

**分发方式**　`emit`　[`@chatluna/agent-model-selection`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/agent/model-selection/src/index.ts)

### ai/providers-change {#ai-providers-change}

已注册的提供商集合变化时触发。

```ts
'ai/providers-change'(): void
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

### ai/group-health-change {#ai-group-health-change}

[路由组](/architecture/reliability#groups)中成员的健康状态发生变化时触发。例如，成员连续失败进入冷却期，或冷却期结束时，控制台都会收到通知。

```ts
'ai/group-health-change'(): void
```

**分发方式**　`emit`　[`@chatluna/ai-group`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/group/src/index.ts)

### model-catalog/updated {#model-catalog-updated}

从 models.dev 取得并载入新版本的模型目录后触发。服务器返回 `304` 或目录内容与上次相同时，插件只更新检查时间。

```ts
'model-catalog/updated'(): void
```

**分发方式**　`emit`　[`@chatluna/ai-models-dev`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/models-dev/src/index.ts)

### ai/caps-change {#ai-caps-change}

模型能力声明变化时触发。

```ts
'ai/caps-change'(): void
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

### ai/model-bound {#ai-model-bound}

追踪中的模型调用完成绑定时触发。参数为追踪区间、实际提供商和模型 ID。

```ts
'ai/model-bound'(span: Span, provider: string, model: string): void
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

### ai/unavailable {#ai-unavailable}

解析模型地址时，如果对应的提供商尚未注册，可以返回另一个地址。运行时最多接受一次替换。返回 `undefined` 可让后续监听器继续处理。

```ts
'ai/unavailable'(model: UnavailableModel): Awaitable<string | undefined>
```

**分发方式**　`serial`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

### ai/retry {#ai-retry}

决定重试时触发。`attempt` 从 1 开始，`delayMs` 是本次等待的毫秒数。此次重试改用非流式请求时，`fallback` 为 `'non-stream'`。

```ts
'ai/retry'(payload: AIRetryEventPayload): void
```

**分发方式**　`emit`　[`@chatluna/ai-retry`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/ai/ai-retry/src/events.ts)

### ai/retry-started {#ai-retry-started}

等待结束，即将开始第 `attempt` 次重试时触发。若等待期间请求已被取消，这个事件就不会触发。

```ts
'ai/retry-started'(payload: AIRetryStartedEventPayload): void
```

**分发方式**　`emit`　[`@chatluna/ai-retry`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/ai/ai-retry/src/events.ts)

### ai/before-dispatch {#ai-before-dispatch}

对话请求经过各个 `before` 拦截器后、交给提供商之前触发。`params` 是即将发送的参数，`resolved` 给出提供商和模型，`facts.degradations` 列出本次调用中已生效的降级规则。

运行时会等待监听器执行完毕。监听器抛出异常会使本次请求以不可重试的协议错误结束。可以用 `callId` 将这里的参数和下方的 `ai/exchange` 对应起来。

```ts
'ai/before-dispatch'(payload: BeforeDispatchEvent): Awaitable<void>
```

**分发方式**　`serial`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

### ai/exchange {#ai-exchange}

提供商记录请求或响应时触发。`request` 和 `response` 都是可选的脱敏快照。结构化提取还可以通过 `attempt` 报告某一次解析或校验的结果。

```ts
'ai/exchange'(payload: AIExchangeEvent): void
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

### ai/http-timing {#ai-http-timing}

收到模型请求的 HTTP 耗时数据时触发。`timing` 给出各阶段的计时，`callId` 和 `trace` 可用于关联调用。

```ts
'ai/http-timing'(payload: AIHttpTimingEvent): void
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

## 提供商密钥 {#keys}

### provider/key-target {#provider-key-target}

使用密钥池的提供商调用此事件，读取当前请求的[密钥选择条件](./ai#key-target)。没有指定密钥时返回 `undefined`。

```ts
'provider/key-target'(): KeyTarget | undefined
```

**分发方式**　`bail`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

### provider/key-used {#provider-key-used}

密钥池成功发起调用后，报告从 0 开始的索引 `keyIndex`、末四位 `keyTail` 和可选的标签 `keyLabel`。实际使用的密钥和首选密钥不同时，`keyDegraded` 为 `true`。只有一个无标签的密钥且请求未指定密钥时，内置密钥池会省略这个事件。

```ts
'provider/key-used'(hit: KeyHit): void
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

## 文件引用 {#files}

### ai/resolve-file {#ai-resolve-file}

读取文件引用指向的内容。第一个返回 `Buffer` 的监听器提供文件数据。对于当前插件无法处理的引用，返回 `undefined`。示例见[解析文件引用](/guide/extend/files#resolving-references)。

```ts
'ai/resolve-file'(reference: string): Awaitable<Buffer | undefined>
```

**分发方式**　`serial`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

### ai/locate-file {#ai-locate-file}

查找引用对应的本地路径。例如，模型无法直接接收附件时，提供商可以在附件说明中保留路径。

```ts
'ai/locate-file'(reference: string): Awaitable<string | undefined>
```

**分发方式**　`serial`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

### ai/invalidate-file {#ai-invalidate-file}

文件更新、删除或过期后，通知监听器清除该引用的缓存。

```ts
'ai/invalidate-file'(reference: string): void
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

### ai/file-downgraded {#ai-file-downgraded}

提供商将无法直接发送的附件替换为文字说明时触发。`mediaType` 和可选的 `filename` 标识附件，`reason` 说明替换原因。

```ts
'ai/file-downgraded'(payload: AIFileDowngradedEvent): void
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/runtime/src/index.ts)

## 调用追踪 {#trace}

### chatluna/span-start {#chatluna-span-start}

创建 [Span](./trace#span) 时通知监听器。`payload.span` 包含 `traceId`、`id`、`parentId` 和开始时间。

```ts
'chatluna/span-start'(payload: TraceSpanEventPayload): void
```

**分发方式**　`parallel`　[`@chatluna/trace`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/trace/core/src/index.ts)

### chatluna/span-end {#chatluna-span-end}

Span 结束时触发。`payload.span` 是结束时的快照，包含状态、结束时间和累计用量。发送通知时，追踪服务会继续处理后续调用。

```ts
'chatluna/span-end'(payload: TraceSpanEventPayload): void
```

**分发方式**　`parallel`　[`@chatluna/trace`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/trace/core/src/index.ts)

## 控制台交互 {#interaction}

### web-chat/live {#web-chat-live}

网页会话的回合开始、结束或产生实时输出时触发。`kind: 'tool-update'` 表示工具执行进度。客户端使用 [`/live` 事件流](./http-streams#live)接收这些变化。

在 `2.0.0-alpha.2` 之后的开发版中，至少有一个客户端连接到实时流时，服务才会分发此事件。插件如果需要持续接收 Agent 的输出，请监听 [`chatluna/agent-output`](./agent-events#chatluna-agent-output)。

```ts
'web-chat/live'(event: WebLiveEvent): void
```

**分发方式**　`emit`　[`@chatluna/chat-web`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/chat/web/src/service.ts)

### chatluna/interaction-widget-updated {#chatluna-interaction-widget-updated}

待处理的[交互请求](./interaction)更新组件时触发。`id` 用于找到原来的问题，`spec` 包含新的交互内容。

```ts
'chatluna/interaction-widget-updated'(id: string, spec: AskSpec): void
```

**分发方式**　`emit`　[`@chatluna/interaction`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/interaction/core/src/index.ts)

### chatluna/interaction-changed {#chatluna-interaction-changed}

网页端的交互列表发生变化。需要展示待处理问题时，重新读取当前会话的交互列表。

```ts
'chatluna/interaction-changed'(): void
```

**分发方式**　`emit`　[`@chatluna/interaction-web`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/interaction/web/src/index.ts)

## 上下文压缩 {#compaction}

### compaction/cache-ttl {#compaction-cache-ttl}

当 `idleTiming` 为 `cache` 时，自动压缩插件通过此事件查询模型的[提示词缓存有效期](/architecture/compaction#cache-ttl)，单位为毫秒。返回 `undefined` 表示无法估计。

```ts
'compaction/cache-ttl'(target: { provider: string; model: string }): number | undefined
```

**分发方式**　`bail`　[`@chatluna/compaction`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/compaction/core/src/types.ts)

### chatluna/compact-before {#chatluna-compact-before}

在压缩前补充说明，或返回 `{ block: '原因' }` 阻止本次压缩。

```ts
'chatluna/compact-before'(
  hook: CompactBeforeHook
): { block: string } | void | Promise<{ block: string } | void>
```

**分发方式**　`serial`　[`@chatluna/compaction`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/compaction/core/src/types.ts)

### chatluna/compact-after {#chatluna-compact-after}

压缩完成后传入 Agent 和实际写入的 `cut` 条目。

```ts
'chatluna/compact-after'(hook: {
  agent: Agent
  cut: CutEntry
}): void | Promise<void>
```

**分发方式**　`serial`　[`@chatluna/compaction`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/compaction/core/src/types.ts)

## 工具授权 {#tool}

### chatluna/run-code-workers {#chatluna-run-code-workers}

查询[对话配置工具](/manual/usage/tools#self-configuration)的工作线程状态。未加载相应服务时返回 `undefined`。

```ts
'chatluna/run-code-workers'(): WorkerDiagnostics | undefined
```

**分发方式**　`bail`　[`@chatluna/tool-config`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/tool/config/src/runner.ts)

### chatluna/tool-change {#chatluna-tool-change}

工具目录发生变化。提供 `agent` 时，变更只涉及该代理。监听器可以重新读取[当前代理可用的工具](./tools)。

```ts
'chatluna/tool-change'(payload?: { agent?: object }): void
```

**分发方式**　`emit`　[`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/tool/core/src/service.ts)

### chatluna/tool-before {#chatluna-tool-before}

在工具执行前检查调用。可以返回含 `block` 的对象说明阻止原因。

```ts
'chatluna/tool-before'(
  hook: ToolBeforeHook
): { block: string } | void | Promise<{ block: string } | void>
```

**分发方式**　`serial`　[`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/tool/core/src/hooks.ts)

### chatluna/tool-authorize {#chatluna-tool-authorize}

进入工具授权时触发，返回授权结果可结束后续判定。

```ts
'chatluna/tool-authorize'(
  request: ToolAuthorizeRequest
): Awaitable<ToolAuthorizeResult | void>
```

**分发方式**　`serial`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/permission/core/src/service.ts)

### chatluna/permission-settle {#chatluna-permission-settle}

投递普通审批请求前，等级策略可以返回带有决定和决定方的 `Answered`。返回 `undefined` 则继续后续的审批流程。

```ts
'chatluna/permission-settle'(question: PermissionQuestion): Awaitable<Answered | void>
```

**分发方式**　`serial`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/permission/core/src/service.ts)

### chatluna/permission-ask {#chatluna-permission-ask}

投递审批问题时触发。普通的当前会话请求可以直接返回答复。需要人工确认、严格答复或转交所有者时，权限服务会继续等待符合条件的答复。

```ts
'chatluna/permission-ask'(
  question: PermissionQuestion
): Awaitable<Answer | void>
```

**分发方式**　`serial`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/permission/core/src/service.ts)

### chatluna/permission-answer {#chatluna-permission-answer}

进入交互投递的请求结束后触发。事件包含问题 ID 和答复，供界面移除已处理的卡片。

```ts
'chatluna/permission-answer'(event: PermissionAnswerEvent): void
```

**分发方式**　`emit`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/permission/core/src/service.ts)

### chatluna/permission-log {#chatluna-permission-log}

记录一次权限判定时触发。要显示被拒绝的请求，可以根据记录的判定结果筛选。

```ts
'chatluna/permission-log'(log: PermissionLog): void
```

**分发方式**　`emit`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/permission/core/src/service.ts)

### chatluna/permission-rules {#chatluna-permission-rules}

首次载入或更新权限规则、默认等级时触发。需要展示当前规则的界面可以在这里重新读取 [`rules()`](./permissions#rules)。

```ts
'chatluna/permission-rules'(): void
```

**分发方式**　`emit`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/permission/core/src/service.ts)

### chatluna/tool-start {#chatluna-tool-start}

工具开始执行时触发。可以用 `callId` 关联后续结果。

```ts
'chatluna/tool-start'(call: ToolCall): void
```

**分发方式**　`emit`　[`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/tool/core/src/hooks.ts)

### chatluna/tool-after {#chatluna-tool-after}

工具处理结束后触发，等待监听器完成。

```ts
'chatluna/tool-after'(hook: ToolAfterHook): void | Promise<void>
```

**分发方式**　`serial`　[`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/tool/core/src/hooks.ts)
