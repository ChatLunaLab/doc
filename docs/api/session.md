# 会话日志 {#session}

:::info 参考
本页的 `Session` 来自 `@chatluna/session`，表示会话日志。指令回调中的 `session` 则是 Koishi 会话对象。两种类型的用途见以下文档。

- [Koishi 会话对象](https://koishi.chat/zh-CN/api/core/session.html)
- [平台事件对象](./platform-session)
- [会话日志](/architecture/session)
- [模型请求重建](/architecture/reconstruction)
:::

`Session` 继承 `ReadonlySession` 的读取接口。`ctx.sessions.view()` 返回只读视图，`ctx.sessions.open()` 返回可写对象。

**来源**　[`@chatluna/session`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/session/core/src/session.ts)

## session.length {#length}

日志中的条目总数。条目序号 `n` 从 `0` 开始，下一条追加记录的序号为当前长度。

**类型**

```ts twoslash
interface Session {
// ---cut---
get length(): number
// ---cut-after---
}
```

## session.read() {#read}

按区间读取条目。`from` 包含起点，`before` 排除终点。`kind` 可以是 `message`、`mark` 或 `cut`。`last` 限制最后返回的匹配条数。

**类型**

```ts twoslash
import type { SessionEntry, SessionReadOptions } from '@chatluna/session'
interface Session {
// ---cut---
read(options?: SessionReadOptions): Promise<readonly SessionEntry[]>
pages(
  options: Omit<SessionReadOptions, 'last'>
): AsyncGenerator<readonly SessionEntry[], void, unknown>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Session } from '@chatluna/session'
declare const session: Session
// ---cut---
const tail = await session.read({ kind: 'message', last: 20 })
for await (const page of session.pages({ kind: 'cut' })) {
  console.log(page.length)
}
```

## session.messages() {#messages}

`messages()` 返回当前上下文中的消息。`entries()` 返回已加载的日志条目，其中还可能包含标记和压缩边界。查询历史区间时使用 [read()](#read)。

**类型**

```ts twoslash
import type { ChatMessage } from '@chatluna/message'
import type { SessionEntry } from '@chatluna/session'
interface Session {
// ---cut---
messages(): readonly ChatMessage[]
entries(from?: number): readonly SessionEntry[]
// ---cut-after---
}
```

## session.push() {#push}

追加一条或多条消息，返回实际写入的消息条目。

**类型**

```ts twoslash
import type { ChatMessage, ChatMessageMeta } from '@chatluna/message'
import type { MessageEntry } from '@chatluna/session'
interface Session {
// ---cut---
push(
  messages: ChatMessage | readonly ChatMessage[],
  meta?: ChatMessageMeta
): Promise<readonly MessageEntry[]>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Session } from '@chatluna/session'
declare const session: Session
// ---cut---
import { ChatMessage } from '@chatluna/message'

const [entry] = await session.push(ChatMessage.user('明天八点开会。'))
console.log(entry.n)
```

## session.mark() {#mark}

`mark()` 追加结构化标记。`marks()` 按名称读取标记。标记可以记录调度状态，不会作为用户消息发送给模型。

**类型**

```ts twoslash
import type { MarkEntry, MarkName, Marks, SessionReadOptions } from '@chatluna/session'
interface Session {
// ---cut---
mark<K extends MarkName>(name: K, data: Marks[K]): Promise<MarkEntry<K>>
marks<K extends MarkName>(
  name: K,
  options?: Omit<SessionReadOptions, 'kind' | 'name'>
): Promise<readonly MarkEntry<K>[]>
// ---cut-after---
}
```

## 会话局部数据 {#local}

`setLocal()` 为当前日志保存一个值。重新打开同一日志仍能读取它，子日志不会继承父日志的值。适合保存[远端会话 ID](/guide/extend/agent-runtime#remote-session) 等不能由两个分支共用的数据。

**类型**

```ts twoslash
interface Session {
// ---cut---
getLocal<T = unknown>(key: string): T | undefined
setLocal(key: string, value: unknown): Promise<void>
deleteLocal(key: string): Promise<void>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Session } from '@chatluna/session'
declare const session: Session
// ---cut---
await session.setLocal('typeset:id', 'draft-1')
const child = await session.branch()
console.log(session.getLocal<string>('typeset:id')) // 'draft-1'
console.log(child.getLocal<string>('typeset:id'))   // undefined
```

上面的 `session` 是可写的 `Session`。如果持有的是 `ReadonlySession`，请用 `await view.getLocal(key)`，只读视图可能需要向存储查询。只知道 ID 时使用 [`ctx.sessions.getLocal()`](./sessions#get-local)。

## session.queued() {#queued}

读取已入队但尚未处理的输入，用于会话恢复。

**类型**

```ts twoslash
import type { QueuedInput } from '@chatluna/session'
interface Session {
// ---cut---
queued(): Promise<readonly QueuedInput[]>
// ---cut-after---
}
```

## session.request() {#request}

`request()` 从历史记录重建指定位置的模型请求。`getPrompt()` 读取提示词快照。重建过程只访问已保存的数据。

**类型**

```ts twoslash
import type { ChatRequest } from '@chatluna/message'
import type { PromptSnapshot } from '@chatluna/session'
interface Session {
// ---cut---
request(atN: number): Promise<ChatRequest>
getPrompt(): Promise<PromptSnapshot | undefined>
// ---cut-after---
}
```

## session.branch() {#branch}

创建分支。父日志中 `n < at` 的记录构成共享前缀。省略 `at` 表示使用当前长度。超出范围时抛出 `SessionError`。

**类型**

```ts twoslash
import type { Session, SessionBranchOptions } from '@chatluna/session'
interface SessionBranch {
// ---cut---
branch(at?: number, options?: SessionBranchOptions): Promise<Session>
// ---cut-after---
}
```
