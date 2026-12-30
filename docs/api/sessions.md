# 会话存储服务 {#sessions}

:::info 参考
`ctx.sessions` 由 [`@chatluna/session`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/session/core/src/service.ts) 提供。

- [会话运行时](./conversation-runtime)
- [持久化存储](/architecture/storage)
:::

会话存储服务按 ID 创建、打开和查询[会话日志](./session)。显式传入的 `store` 优先于 `ctx.chatluna.session_store`。没有注册存储后端时，日志保存在进程内存中。

## ctx.chatluna.session_store {#store}

`@chatluna/session` 在上下文中声明了可选的 `chatluna:session_store` 服务。[数据库存储插件](/architecture/storage)提供了它的默认实现。插件通常只需要使用 `ctx.sessions` 读写会话。需要指定后端时，可以将实现了 `SessionStore` 的对象传给 `view()`、`head()` 等方法。

## ctx.sessions.view() {#view}

打开只读视图。日志不存在时返回 `undefined`。读取其他 Agent 正在使用的日志时，优先使用这个方法。

**类型**

```ts twoslash
import type { ReadonlySession, SessionStore } from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
interface SessionsService {
// ---cut---
view(
  id: SessionId | string,
  store?: SessionStore
): Promise<ReadonlySession | undefined>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
import type { Context } from 'cordis'
declare const id: SessionId
declare const ctx: Context
// ---cut---
const log = await ctx.sessions.view(id)
//    ^?
const recent = await log?.read({ kind: 'message', last: 10 })
```

## ctx.sessions.head() {#head}

只读取头信息和日志长度。`length` 包含标记和压缩边界，因此可能大于消息数。

**类型**

```ts twoslash
import type { SessionHead, SessionStore } from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
interface SessionsService {
// ---cut---
head(
  id: SessionId | string,
  store?: SessionStore
): Promise<SessionHead | undefined>
// ---cut-after---
}
```

## ctx.sessions.getLocal() {#get-local}

按日志 ID 读取[会话局部数据](./session#local)。即使代理已被回收，也可以直接查询。日志不存在、没有写入该键或已删除时返回 `undefined`。

```ts twoslash
import type { SessionStore } from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
interface SessionsService {
// ---cut---
getLocal<T = unknown>(
  id: SessionId | string,
  key: string,
  store?: SessionStore
): Promise<T | undefined>
// ---cut-after---
}
```

## ctx.sessions.appendMark() {#append-mark}

:::info 写入已关闭的会话
本节的[三个写入方法](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/session/core/src/service.ts)可以在会话关闭时使用。已打开的会话仍然通过 [`session.mark()`](./session#mark) 或 `session.write()` 写入。
:::

向一份已存在且当前没有打开的会话日志追加标记。只读取日志头就可以确定新标记的序号，无需加载整段历史。

**类型**

```ts twoslash
import type { MarkEntry, MarkName, Marks, QueuedInput, SessionEntryInput, SessionStore } from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
interface SessionsService {
// ---cut---
appendMark<K extends MarkName>(
  id: SessionId | string,
  name: K,
  data: Marks[K],
  options?: { time?: number; store?: SessionStore }
): Promise<MarkEntry<K> | undefined>

appendMarkEntry(
  id: SessionId | string,
  entry: Extract<SessionEntryInput, { kind: 'mark' }>,
  options?: { store?: SessionStore }
): Promise<MarkEntry | undefined>

enqueueCold(
  id: SessionId | string,
  input: QueuedInput,
  options?: { time?: number; store?: SessionStore }
): Promise<MarkEntry<'agent/input-enqueued'> | undefined>
// ---cut-after---
}
```

**详细信息**

- 已知标记名称和数据时，使用 `appendMark()`。已构造好包含 `kind: 'mark'`、`name` 和 `data` 的条目时，可以直接传给 `appendMarkEntry()`。
- 要在下次打开会话时恢复一条待处理的输入，使用 `enqueueCold()`。`input` 中的 `messageId`、`message`、`enqueuedAt` 和 `intent` 分别表示消息 ID、消息正文、入队时间和处理意图。入队标记和待处理正文在同一次写入中提交。
- 找不到日志时，这三个方法都返回 `undefined`。写入期间如果另一个调用者已经追加了条目，服务会重新读取日志长度，最多重试三次。再次发生冲突时抛出 `SessionConflictError`。

## 批量查询 {#batch}

`batchHeaders()` 批量查询日志头。`batchLatestMark()` 返回每份日志中指定名称的最后一个标记。结果以日志 ID 为键。存储后端没有实现对应批量接口时，方法返回 `undefined`，调用方可以改用逐条查询。

```ts twoslash
import type { MarkEntry, MarkName, SessionHeader, SessionStore } from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
interface SessionsService {
// ---cut---
batchHeaders(
  ids: readonly (SessionId | string)[],
  store?: SessionStore
): Promise<ReadonlyMap<string, SessionHeader> | undefined>
batchLatestMark<K extends MarkName>(
  ids: readonly (SessionId | string)[],
  name: K,
  store?: SessionStore
): Promise<ReadonlyMap<string, MarkEntry<K>> | undefined>
// ---cut-after---
}
```

## ctx.sessions.open() {#open}

`open()` 打开可写日志，缺失时创建。`openExisting()` 在日志缺失时返回 `undefined`。每次打开都有自己的写入快照。

**类型**

```ts twoslash
import type { Session, SessionOpenOptions, SessionStore } from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
interface SessionsService {
// ---cut---
open(
  id: SessionId | string,
  options?: SessionOpenOptions
): Promise<Session>
openExisting(
  id: SessionId | string,
  store?: SessionStore
): Promise<Session | undefined>
// ---cut-after---
}
```

## ctx.sessions.create() {#create}

创建新日志。省略 `id` 时生成 UUID。`seed` 提供初始消息，`meta` 提供元数据。

**类型**

```ts twoslash
import type { Session, SessionOpenOptions } from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
interface SessionsService {
// ---cut---
create(
  id?: SessionId | string,
  options?: SessionOpenOptions
): Promise<Session>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/session'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const log = await ctx.sessions.create()
const header = await ctx.sessions.head(log.id)
```

## ctx.sessions.branch() {#branch}

创建共享历史前缀的分支。`at` 是保留的条目数，取值范围为 `0` 到父日志的 `length`。

**类型**

```ts twoslash
import type { Session, SessionBranchOptions, SessionStore } from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
interface SessionsService {
// ---cut---
branch(
  source: Session | SessionId | string,
  at?: number,
  options?: SessionBranchOptions & { store?: SessionStore }
): Promise<Session>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Session } from '@chatluna/session'
import type { Context } from 'cordis'
declare const log: Session
declare const ctx: Context
// ---cut---
const child = await ctx.sessions.branch(log, 0)
```

## ctx.sessions.define() {#define}

`define()` 为指定的标记注册构型。写入时校验标记数据。`retain()` 声明需要随会话保留的标记。两者都返回注销函数。

**类型**

```ts twoslash
import type { Schema } from '@chatluna/schema'
import type { MarkEntry, MarkName, Marks } from '@chatluna/session'
import type { Disposable } from 'cordis'
interface SessionsService {
// ---cut---
define<K extends MarkName>(name: K, schema: Schema<Marks[K]>): Disposable
define(name: string, schema: Schema<unknown>): Disposable
retain(name: string, options?: RetainOptions): Disposable

// ---cut-start---
}
// ---cut-end---
interface RetainOptions {
  readonly latest?: true | ((entry: MarkEntry) => string | undefined)
}
```

`latest: true` 表示窗口移过这些标记之后，只在内存中保留最后一条。传入函数时，返回相同键的标记保留最新一条，返回 `undefined` 的标记则全部保留。例如，保存每条路由的回填位置时，可以按 `routeId` 分别保留最新记录。

这项设置只影响内存中的保留范围。查询较早的标记时，可以使用[只读视图](#view)。

## ctx.sessions.list() {#list}

列出日志头。可以按父日志过滤分支或限制条数。后端未实现列表查询时返回空数组。

**类型**

```ts twoslash
import type { SessionHeader, SessionStore } from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
interface SessionsService {
// ---cut---
list(options?: {
  parent?: SessionId
  limit?: number
  store?: SessionStore
}): Promise<readonly SessionHeader[]>
// ---cut-after---
}
```

## ctx.sessions.updateTitle() {#update-title}

修改标题或删除日志。后端未实现相应操作时返回 `false`。需要同时维护会话索引时使用 [ctx.conversations](./conversations)。

**类型**

```ts twoslash
import type { SessionStore } from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
interface SessionsService {
// ---cut---
updateTitle(
  id: SessionId | string,
  title: string,
  store?: SessionStore
): Promise<boolean>
delete(id: SessionId | string, store?: SessionStore): Promise<boolean>
// ---cut-after---
}
```
