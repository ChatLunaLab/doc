# 代理实例 {#agent}

:::info 参考
`Agent` 是 `@chatluna/agent` 提供的执行实例。要了解回合调度和步骤执行过程，请参阅以下章节。

- [Agent 循环](/architecture/agent-loop)
:::

代理负责一个会话的输入队列和回合执行。`agent.ctx` 是该实例的上下文，`agent.session` 指向可写的[会话日志](./session)。

**来源**　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/agent.ts)

## agent.status {#status}

`status` 的取值为空闲 (`idle`)、执行中 (`busy`)、关闭中 (`closing`) 和已关闭 (`closed`)。`turn` 为回合编号。异步操作可通过 `signal` 响应取消。

**类型**

```ts
readonly status: AgentStatus
readonly turn: number
readonly signal: AbortSignal
```

## agent.receive() {#receive}

将消息放入收件箱。`receive()` 默认使用 `turn`。`receiveAll()` 接受一批 `{ message, intent }`，返回值按输入顺序排列。

**类型**

```ts
receive(
  message: ChatMessage,
  intent?: InputIntent
): Promise<ChatMessage | undefined>
receiveAll(
  inputs: readonly AgentInput[]
): Promise<readonly (ChatMessage | undefined)[]>
```

- `observe` 只提供上下文，单独到达时不启动回合。
- `merge` 可以合入当前回合的后续步骤。
- `turn` 要求开始单独的回合。

提交完成时，模型可能仍在生成。需要等待执行结束时调用 `idle()`。

**示例**

```ts
await agent.receiveAll([
  { message: ChatMessage.user('明天八点开会。'), intent: 'observe' },
  { message: ChatMessage.user('翻译上一条消息。'), intent: 'turn' }
])
await agent.idle()
```

## agent.pending {#pending}

`pending` 列出等待处理的消息。`admit()` 将匹配的输入写入历史，`cancel()` 取消匹配的待处理输入。

**类型**

```ts
readonly pending: readonly ChatMessage[]
admit(match: (message: ChatMessage) => boolean): Promise<void>
cancel(match: (message: ChatMessage) => boolean): Promise<void>
```

## agent.principal() {#principal}

返回当前回合的执行主体。多个发送者共同触发回合时，应检查 `mixed` 标志。

**类型**

```ts
principal(): TurnPrincipal | undefined
```

## agent.abort() {#abort}

请求中止当前执行。`pending` 指定如何处理尚未消费的输入。`abort()` 同步返回，等待收尾请调用 `idle()`。

**类型**

```ts
abort(
  reason?: string,
  options?: { pending?: 'keep' | 'admit' | 'record' }
): void
```

## agent.exclusive() {#exclusive}

在当前工作完成后独占执行异步任务。独占期间新输入排队。当前回合内等待自己的独占任务会形成循环等待。

**类型**

```ts
exclusive<T>(task: (signal: AbortSignal) => Promise<T>): Promise<T>
```

## agent.idle() {#idle}

`idle()` 等待当前工作及等待期间追加的工作结束。`close()` 结束实例的生命周期。

**类型**

```ts
idle(): Promise<void>
close(): Promise<void>
```

## agent.on() {#on}

订阅当前 Agent 的本地事件。返回的函数用于取消该监听。要监听多个 Agent 的执行过程，请使用 [Cordis 事件](./agent-events)。

**类型**

```ts
on<K extends AgentEventName>(
  name: K,
  listener: (payload: AgentEventPayloads[K]) => void
): Disposable
```
