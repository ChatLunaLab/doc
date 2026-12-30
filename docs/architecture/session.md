# 会话日志 {#session-log}

`@chatluna/session` 用追加式日志保存消息、状态标记和压缩边界。Agent 在内存中维护当前窗口，历史查询和分支创建通过存储接口读取需要的条目。

## 日志条目 {#entries}

`Session` 按追加顺序为每个 `SessionEntry` 分配从 0 开始的序号 `n`。以下两个 `push()` 调用分别追加一条用户消息。

```ts twoslash
import { Session } from '@chatluna/session'
import { ChatMessage } from '@chatluna/message'

const session = new Session('translation')
await session.push(ChatMessage.user('明天八点开会。'))
await session.push(ChatMessage.user('请翻译成英文。'))

console.log(session.entries().map(entry => entry.n)) // [0, 1]
console.log(session.messages().length) // 2
```

日志包含三类条目。

- `message` 保存用户输入、助手回复、工具结果等消息。
- `mark` 保存带名字的数据。例如 `agent/input-enqueued` 表示有一条输入进入了收件箱。这个标记本身不作为用户发言交给模型。
- `cut` 记录一次[压缩](./compaction)的边界、摘要和相关信息。后续读取当前上下文时会用到它。

因此，一段会话的最后一个条目号、消息数和对话轮数通常是三个不同的数字。

## 并发追加 {#append}

同一 `Session` 对象上的写入由 `serial()` 排队。两个独立打开的对象拥有不同的队列，必须在 `store.put()` 时核对预期日志长度。

```mermaid
sequenceDiagram
  participant A as 写入者 A
  participant S as SessionStore
  participant B as 写入者 B
  A->>S: put，预期长度 8
  S-->>A: 已提交，长度 9
  B->>S: put，预期长度 8
  S-->>B: SessionConflictError，实际长度 9
  B->>S: 补读序号 8
  B->>S: 重建批次，预期长度 9
  S-->>B: 已提交，长度 10
```

`append()` 会在有限次数内补读并重新构造批次。存储写入成功后，才把条目应用到内存窗口，再通知监听器。它也允许传入一个根据起始位置构造条目的函数。如果冲突导致重新计算，这个函数就会再次执行。

### 待处理输入 {#queued-input}

`enqueueAll()` 将入队标记和待处理正文放入同一次 `store.put()`。输入被接纳或丢弃后，存储层移除对应的待处理正文。恢复会话时，`AgentInstance.start()` 通过 `session.queued()` 读取未结算的输入，并按消息 ID 去重后放回收件箱。

如果日志末尾仍有缺少返回值的工具调用，启动逻辑会为每个缺失的 `toolCallId` 追加一条中断结果。这样可以保持请求和结果配对，同时避免重复执行已经产生副作用的操作。

## 共享前缀的分支 {#branch}

以下分支共享第 0 项，随后在子日志中写入新的第 1 项。

```ts twoslash
import { ChatMessage } from '@chatluna/message'
import type { Session } from '@chatluna/session'
declare const session: Session
// ---cut---
const child = await session.branch(1)
await child.push(ChatMessage.user('请翻译成日文。'))
```

```mermaid
flowchart TD
  A[0 明天八点开会。] --> B[1 请翻译成英文。]
  A --> C[1 请翻译成日文。]
```

`branch(1)` 中的 `1` 是第一个**不共享**的序号。子日志的头部保存 `parent` 和 `at`，因此只需要引用父日志的 `[0, at)`。两边随后追加的第 1 项互不影响。这里的偏移量按日志条目计算，包含 `mark` 和 `cut`。

### 向未打开的日志追加记录 {#cold-append}

后台操作可以通过 [`appendMark()`](/api/sessions#append-mark) 向已关闭的会话追加标记。例如，用户给一段已被回收的网页会话切换模型时，服务只需要在日志末尾写入一条 `model/selected` 记录。

存储层先读出日志长度 `n`，再以 `n` 为预期长度调用 `store.put()`。如果另一笔写入抢先占用了序号 `n`，存储层会报告冲突。服务重新读取日志头，按新的长度重试。需要同时保存待处理消息时，`enqueueCold()` 会把正文和标记一起交给 `store.put()`。

## 只读视图 {#read-only}

当前 `Session` 在内存中保留最近一次 `cut.before` 之后的窗口，以及插件通过 `ctx.sessions.retain()` 声明要保留的标记。`entries()` 遍历的是内存中的条目。查询压缩前的原文时，可以用只读视图访问底层存储。

```ts twoslash
import type {} from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
import type { Context } from 'cordis'
declare const sessionId: SessionId
declare const ctx: Context
// ---cut---
const log = await ctx.sessions.view(sessionId)
const recent = await log?.read({ kind: 'message', last: 20 })
```

`sessionId` 由[会话指针](./conversations)或历史索引提供。只读视图直接访问底层存储，无需为目标会话创建 Agent。

[Session 实现](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/session/core/src/session.ts)中的 `append()`、`branch()` 和 `ingestUntil()` 分别处理上述三种操作。还可以对照[会话日志测试](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/tests/unit/session-log.test.ts)查看边界条件。
