# 代理实例 {#agent}

:::info 参考
`Agent` 是 `@chatluna/agent` 提供的执行实例。要了解回合调度和步骤执行过程，请参阅以下章节。

- [代理运行时](./agent-runtime)
- [Agent 循环](/architecture/agent-loop)
:::

代理负责一个会话的输入队列和回合执行。`agent.ctx` 是该实例的上下文，`agent.session` 指向可写的[会话日志](./session)。

**来源**　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/agent/core/src/agent.ts)

## agent.status {#status}

`status` 的取值为空闲 (`idle`)、执行中 (`busy`)、关闭中 (`closing`) 和已关闭 (`closed`)。`turn` 为回合编号。异步操作可通过 `signal` 响应取消。

**类型**

```ts twoslash
import type { AgentStatus } from '@chatluna/agent'
interface Agent {
// ---cut---
readonly status: AgentStatus
readonly alive: boolean
readonly turn: number
readonly signal: AbortSignal
// ---cut-after---
}
```

进入 `closing` 或 `closed` 时，`alive` 为 `false`。

## agent.capabilities {#capabilities}

当前代理实际使用的[运行时能力](./agent-runtime#capabilities)。插件可以在读取模型配置之前检查 `agent.capabilities.model`。使用自管模型的代理可能没有 `agent.options.config`。

```ts twoslash
import type { RuntimeCapabilities } from '@chatluna/agent'
interface Agent {
// ---cut---
readonly capabilities: RuntimeCapabilities
// ---cut-after---
}
```

## agent.preset {#preset}

读取当前回合实际使用的预设。`agent.options.presetId` 是创建代理时传入的选项，之后的切换要等到[下一轮准备阶段](/architecture/engine#turn-preset)才会生效。

```ts twoslash
import type { AgentPreset } from '@chatluna/agent'
interface Agent {
// ---cut---
readonly preset?: AgentPreset | undefined
// ---cut-after---
}
```

`presetId` 标识生效的预设，`record` 是这次挂载的预设记录。独立创建、尚未挂载引擎的代理可以用 `presetOfAgent(ctx, agent)` 从启动选项中解析预设。

## agent.receive() {#receive}

将消息放入收件箱。`receive()` 默认使用 `turn`。`receiveAll()` 接受一批 `{ message, intent }`，返回值按输入顺序排列。

**类型**

```ts twoslash
import type { AgentInput, InputAdmission, InputIntent } from '@chatluna/agent'
import type { ChatMessage } from '@chatluna/message'
interface Agent {
// ---cut---
receive(
  message: ChatMessage,
  intent?: InputIntent
): Promise<ChatMessage | undefined>
receiveAll(
  inputs: readonly AgentInput[],
  report?: (index: number, admission: InputAdmission) => void
): Promise<readonly (ChatMessage | undefined)[]>
// ---cut-after---
}
```

- `observe` 只提供上下文，单独到达时不启动回合。
- `merge` 可以合入当前回合的后续步骤。
- `turn` 要求开始单独的回合。

`report` 只报告已写入的输入。`index` 是这条输入在原数组中的下标，从 0 开始。`admission` 是入队时确定的处理方式。

- `accepted` 表示 Agent 当时空闲，已接收这条消息。
- `merged` 表示这条 `merge` 输入可以在本轮的后续步骤中取出。
- `queued` 表示 Agent 正忙，这条消息已经排队。

输入的 `intent` 表示调用方的意图，实际结果还取决于[队列中更早的消息](/architecture/queue#admission)。未写入的输入在返回数组中对应 `undefined`。需要等待执行结束时，调用 `idle()`。

**示例**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import { ChatMessage } from '@chatluna/message'
declare const agent: Agent
// ---cut---
await agent.receiveAll([
  { message: ChatMessage.user('明天八点开会。'), intent: 'observe' },
  { message: ChatMessage.user('翻译上一条消息。'), intent: 'turn' }
], (index, admission) => {
  console.log(index, admission)
//                   ^?
})
await agent.idle()
```

## agent.pending {#pending}

`pending` 列出等待处理的消息。`admit()` 将匹配的输入写入历史，`cancel()` 取消匹配的待处理输入。

**类型**

```ts twoslash
import type { ChatMessage } from '@chatluna/message'
interface Agent {
// ---cut---
readonly pending: readonly ChatMessage[]
admit(match: (message: ChatMessage) => boolean): Promise<void>
cancel(match: (message: ChatMessage) => boolean): Promise<void>
// ---cut-after---
}
```

可选方法 `agent.hasWakePending?.()` 返回是否有等待唤醒代理的输入。只有 `observe` 消息排队时，`pending.length` 可以大于零，`hasWakePending()` 仍然返回 `false`。详见[会话回收](/architecture/conversations#eviction)。

## agent.principal() {#principal}

返回当前回合的执行主体。多个发送者共同触发回合时，应检查 `mixed` 标志。

**类型**

```ts twoslash
import type { TurnPrincipal } from '@chatluna/agent'
interface Agent {
// ---cut---
principal(): TurnPrincipal | undefined
// ---cut-after---
}
```

## agent.abort() {#abort}

请求中止当前执行。`reason` 默认为 `'user'`。`abort()` 同步返回，等待收尾请调用 `idle()`。

默认情况下，尚未消费的输入会被取消。传入 `{ pending: 'keep' }` 会将它们留在队列中，传入 `{ pending: 'admit' }` 则将它们写入会话历史。

**类型**

```ts twoslash
interface Agent {
// ---cut---
abort(
  reason?: string,
  options?: { pending?: 'keep' | 'admit' }
): void
// ---cut-after---
}
```

## agent.exclusive() {#exclusive}

在当前工作完成后独占执行异步任务。独占期间新输入排队。当前回合内等待自己的独占任务会形成循环等待。

**类型**

```ts twoslash
interface Agent {
// ---cut---
exclusive<T>(task: (signal: AbortSignal) => Promise<T>): Promise<T>
// ---cut-after---
}
```

## agent.idle() {#idle}

`idle()` 等待当前工作及等待期间追加的工作结束。`close()` 结束实例的生命周期。

**类型**

```ts twoslash
interface Agent {
// ---cut---
idle(): Promise<void>
close(): Promise<void>
// ---cut-after---
}
```

## agent.reply() {#reply}

消费事件流并返回完成原因和可选的步骤记录。第二个参数可以是引擎 ID，也可以是指定来源、步骤号及过渡帧的选项。编写运行时的 `execute()` 时可以直接用 [`turn.reply()`](./agent-runtime#turn) 取得 `Step`。

```ts twoslash
import type { EmitSummary, RuntimeReplyOptions } from '@chatluna/agent'
import type { ChatPart } from '@chatluna/ai'
interface Agent {
// ---cut---
reply(
  stream: AsyncIterable<ChatPart>,
  options?: string | RuntimeReplyOptions
): Promise<EmitSummary>
// ---cut-after---
}
```

## agent.on() {#on}

订阅当前 Agent 的本地事件。返回的函数用于取消该监听。要监听多个 Agent 的执行过程，请使用 [Cordis 事件](./agent-events)。

**类型**

```ts twoslash
import type { AgentEventName, AgentEventPayloads } from '@chatluna/agent'
import type { Disposable } from 'cordis'
interface Agent {
// ---cut---
on<K extends AgentEventName>(
  name: K,
  listener: (payload: AgentEventPayloads[K]) => void
): Disposable
// ---cut-after---
}
```
