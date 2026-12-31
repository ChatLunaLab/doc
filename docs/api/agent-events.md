# 代理事件 {#agent-events}

:::info 参考
代理事件使用 Cordis 的监听器注册接口。`agent/` 事件还会按当前代理筛选监听器。通用注册方法见以下文档。

- [Cordis 事件分发](https://cordis.dev/reference/cordis/cordis/events)
- [Cordis 上下文](https://cordis.dev/reference/cordis/cordis/context)
- [代理实例](./agent)
- [代理运行时](./agent-runtime)
- [引擎事件](./engine-events)
- [步骤控制](/guide/extend/steps)
- [代理执行循环](/architecture/agent-loop)
:::

`agent/` 钩子通过 [`ctx.serial()`](./events#serial) 依次调用全局和当前代理作用域内的监听器。返回有效的处理结果时会结束分发。`chatluna/agent-*` 中的执行通知可用于观察整个实例。

```ts twoslash
import type {} from '@chatluna/agent'
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('chatluna/agent-turn', ({ agent, reason, steps }) => {
  ctx.std.logger.debug('%s: %s (%d steps)', agent.id, reason, steps.length)
})
```

代理负责接收输入、调用运行时和结束回合。`agent/before-step`、`agent/before-request` 等步骤钩子由内置的 `loop` 运行时分发。自定义运行时可以直接提交结果，此时不会经过模型请求阶段。

## 输入处理 {#input}

### agent/before-take {#agent-before-take}

代理在开始回合或取出下一步输入前触发。`kind` 为 `turn` 或 `step`。聊天服务可以在这里把[等待队列](/architecture/queue#busy)中路由和绑定相容的消息送入收件箱。

```ts twoslash
import type { AgentTake } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/before-take'(take: AgentTake): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### agent/admit-files {#agent-admit-files}

处理文件预览和附件标记。后续监听器可以读取已经合入的标记。

```ts twoslash
import type { AgentIngest } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/admit-files'(batch: AgentIngest): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### agent/before-ingest {#agent-before-ingest}

文件处理后、输入正式写入前触发。可以对本批消息补充信息。

```ts twoslash
import type { AgentIngest } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/before-ingest'(batch: AgentIngest): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### chatluna/agent-input {#chatluna-agent-input}

输入状态变化。`state` 为 `queued`、`taken` 或 `dropped`。当 `taken` 的输入实际进入推理回合时，`consumed` 为 `true`。仅将观察消息写入历史时会省略它。

```ts twoslash
import type { AgentInputEvent } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-input'(payload: AgentInputEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

## 回合执行 {#turn}

### chatluna/agent-turn-start {#chatluna-agent-turn-start}

开始处理一批输入时发出的通知。`agent` 是当前代理，`turn` 是它的回合编号。

```ts twoslash
import type { AgentEventPayloads } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-turn-start'(payload: AgentEventPayloads['chatluna/agent-turn-start']): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### chatluna/prompt-submit {#chatluna-prompt-submit}

逐条处理开启本轮的输入。`subject` 标识输入者。可以向 `context` 中追加说明，或返回 `{ block: '原因' }` 阻止本轮执行。修改 `input` 会将这条消息的内容替换成单个文本块。需要保留原有附件时，请通过 `context` 补充说明。

```ts twoslash
import type { PromptSubmitHook } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/prompt-submit'(payload: PromptSubmitHook): { block: string } | void | Promise<{ block: string } | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### agent/prepare-turn {#agent-prepare-turn}

在调用运行时前准备回合。返回 `TurnResult` 时，代理直接采用这个结果，跳过 `agent/before-turn`、`runtime.execute()` 和 `agent/after-turn`。

```ts twoslash
import type { AgentTurn, TurnResult } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/prepare-turn'(turn: AgentTurn): Awaitable<TurnResult | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### agent/before-turn {#agent-before-turn}

调用 [`runtime.execute()`](./agent-runtime#runtime) 前触发。返回 `TurnResult` 会直接结束本轮，跳过运行时和 `agent/after-turn`。

```ts twoslash
import type { AgentTurn, TurnResult } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/before-turn'(turn: AgentTurn): Awaitable<TurnResult | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### chatluna/agent-source {#chatluna-agent-source}

收集本轮的输入来源。监听器可以同步填写 `facts.routing` 和 `facts.origin`，用于记录命中的规则、平台、群和用户。

```ts twoslash
import type { Agent, AgentSourceFacts } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-source'(payload: { agent: Agent; facts: AgentSourceFacts }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### agent/turn-context {#agent-turn-context}

组装本回合的上下文快照。监听器可以向 `sections` 添加区块。

```ts twoslash
import type { AgentTurn } from '@chatluna/agent'
import type { SnapshotSection } from '@chatluna/message'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/turn-context'(
  turn: AgentTurn,
  sections: SnapshotSection[]
): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### agent/before-step {#agent-before-step}

在执行单个步骤前检查计划。返回 `StepBlocked` 可以阻止该步骤。

```ts twoslash
import type { AgentStep, StepBlocked } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/before-step'(step: AgentStep): Awaitable<StepBlocked | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### agent/before-request {#agent-before-request}

模型请求发出前触发。一次回合可以产生多次请求。

```ts twoslash
import type { AgentRequest } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/before-request'(request: AgentRequest): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### chatluna/agent-dispatch {#chatluna-agent-dispatch}

内置运行时准备好本次请求后触发。`request` 是准备阶段的请求，`params` 是实际派发的参数，`resolved` 指出选择的提供商和模型。追踪插件可以同步填入 `breakdown`，将各类内容的用量写入 `request/context` 标记。要在模型层处理请求，请参阅 [`ai/before-dispatch`](./runtime-events#ai-before-dispatch)。

```ts twoslash
import type { AgentDispatchEvent } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-dispatch'(payload: AgentDispatchEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### agent/before-restart {#agent-before-restart}

本步输出前又收到可以合并的消息时，代理会考虑重新执行。返回 `{ keep: true }` 可以保留当前尝试。

```ts twoslash
import type { AgentRestart } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/before-restart'(restart: AgentRestart): Awaitable<{ keep: boolean } | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### chatluna/agent-output {#chatluna-agent-output}

接收代理的实时输出。`sessionId`、`turn` 和 `attemptId` 将同一次尝试的事件关联起来。

```ts twoslash
import type { AgentOutput } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-output'(payload: AgentOutput): void
// ---cut-after---
}
```

- `frame`　`part` 包含本次增量。`interim` 为 `true` 时表示过渡内容。
- `tool-update`　`update` 含有 `toolCallId` 和[进度信息](./agent-runtime#tool-updates)。
- `settled`　`outcome` 记录本次尝试的结束状态。要读取已提交的步骤，请监听 [`chatluna/agent-step`](#chatluna-agent-step)。

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### agent/before-commit {#agent-before-commit}

在提交模型输出前触发，监听器接收本次提交对象。

```ts twoslash
import type { AgentCommit } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/before-commit'(commit: AgentCommit): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### chatluna/agent-step {#chatluna-agent-step}

一步执行完成后触发。`step` 包含本步的模型输出和工具调用记录。

```ts twoslash
import type { Agent, Step } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-step'(payload: { agent: Agent; step: Step }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### chatluna/agent-stop {#chatluna-agent-stop}

内置运行时的停止条件满足时触发。`last` 是最近完成的步骤。返回 `{ continue: ... }` 可追加一条通知或一组消息，要求运行时继续执行。每轮最多接受三次这样的请求。

```ts twoslash
import type { AgentStopHook } from '@chatluna/agent'
import type { ChatMessage } from '@chatluna/message'
interface Events {
// ---cut---
'chatluna/agent-stop'(
  payload: AgentStopHook
):
  | { continue: string | readonly ChatMessage[] }
  | void
  | Promise<{ continue: string | readonly ChatMessage[] } | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### agent/after-turn {#agent-after-turn}

运行时返回后、输入结算前触发。监听器可以更新 `turn.result`。监听器抛出错误时，代理记录警告并继续结算。

```ts twoslash
import type { TurnSettlement } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/after-turn'(turn: TurnSettlement): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### chatluna/agent-turn {#chatluna-agent-turn}

通知回合结束原因和本轮完成的步骤。

```ts twoslash
import type { Agent, Step, TurnResult } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-turn'(payload: {
  agent: Agent
  reason: TurnResult['reason']
  steps: readonly Step[]
}): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

## 失败处理 {#failure}

### agent/request-failed {#agent-request-failed}

模型请求失败时触发。返回 `{ retry: true }` 请求重试该请求。

```ts twoslash
import type { AgentRequest } from '@chatluna/agent'
import type { Failure } from '@chatluna/ai'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/request-failed'(
  request: AgentRequest,
  failure: Failure
): Awaitable<{ retry: boolean } | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### agent/step-failed {#agent-step-failed}

步骤执行失败时触发。返回 `{ retry: true }` 请求重试该步骤。

```ts twoslash
import type { AgentStep } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/step-failed'(
  step: AgentStep,
  error: unknown
): Awaitable<{ retry: boolean } | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

### agent/turn-failed {#agent-turn-failed}

回合失败时触发。`inputPersisted` 表示本次输入是否已持久化，恢复逻辑可据此避免重复写入。

```ts twoslash
import type { AgentTurn } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'agent/turn-failed'(
  turn: AgentTurn,
  error: unknown,
  inputPersisted: boolean
): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/hooks.ts)

## 实例状态 {#status}

### chatluna/agent-open {#chatluna-agent-open}

Agent 打开时通知监听器。

```ts twoslash
import type { AgentOpen } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-open'(payload: AgentOpen): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### chatluna/session-start {#chatluna-session-start}

新建、恢复会话或完成默认压缩后触发。`source` 分别为 `open`、`resume` 和 `compact`。监听器可以向 `context` 添加需要保留在会话中的说明。

```ts twoslash
import type { SessionStartHook } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/session-start'(payload: SessionStartHook): void | Promise<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### chatluna/session-end {#chatluna-session-end}

代理关闭时触发。`reason` 是中止原因，未指定时为 `closed`。以后重新打开同一份会话日志时，仍会收到 `session-start`。

```ts twoslash
import type { Agent } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/session-end'(payload: { agent: Agent; reason: string }): void | Promise<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### chatluna/agent-status {#chatluna-agent-status}

Agent 状态变更时触发。`status` 是变更后的状态。

```ts twoslash
import type { Agent, AgentStatus } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-status'(payload: {
  agent: Agent
  status: AgentStatus
}): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### chatluna/agent-abort {#chatluna-agent-abort}

收到中止请求时触发，`reason` 是中止原因。

```ts twoslash
import type { Agent } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-abort'(payload: { agent: Agent; reason: string }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### chatluna/agent-idle {#chatluna-agent-idle}

Agent 再次进入空闲状态时触发。

```ts twoslash
import type { Agent } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-idle'(payload: { agent: Agent }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)

### chatluna/agent-close {#chatluna-agent-close}

Agent 关闭时触发。可在此释放按实例缓存的数据。

```ts twoslash
import type { Agent } from '@chatluna/agent'
interface Events {
// ---cut---
'chatluna/agent-close'(payload: { agent: Agent }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/events.ts)
