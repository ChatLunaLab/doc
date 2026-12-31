# 会话服务 {#conversations}

:::info 参考
`ctx.conversations` 由 [`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/conversations/core/src/service.ts) 提供。

- [会话管理](/architecture/conversations)
:::

会话键 `key` 标识一组共享上下文的消息。当前指针将它映射到一个 `SessionId`。执行 `/new` 后，会话键可以保持不变，后续消息写入新的日志。

## ctx.conversations.current() {#current}

`current()` 查询当前指针。`peek()` 同步读取缓存的会话 ID，缓存未命中时返回 `undefined`。

**类型**

```ts twoslash
import type { ConversationHead } from '@chatluna/conversations'
import type { SessionId } from '@chatluna/symbol'
interface ConversationsService {
// ---cut---
current(key: string): Promise<ConversationHead | undefined>
peek(key: string): SessionId | undefined
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@chatluna/conversations'
import type {} from '@cordisjs/logger'
import type { Session } from '@satorijs/core'
import type { Context } from 'cordis'
declare const session: Session
declare const ctx: Context
// ---cut---
const head = await ctx.conversations.current(session.conversation.key)
//    ^?
if (head) ctx.std.logger.debug('session %s', head.sessionId)
```

## ctx.conversations.head() {#head}

取得当前会话 ID。首次建立映射时使用 `initial`，可同时记录来源、预设和身份。`identity` 接受 `RouteIdentity` 对象，也兼容旧版的 JSON 字符串。只查询已有记录时使用 [`current()`](#current)。

**类型**

```ts twoslash
import type { RouteIdentity } from '@chatluna/satori'
import type { SessionId } from '@chatluna/symbol'
interface ConversationsService {
// ---cut---
head(
  key: string,
  initial: SessionId,
  options?: { peer?: string; presetId?: string; identity?: RouteIdentity | string }
): Promise<SessionId>
// ---cut-after---
}
```

## ctx.conversations.reset() {#reset}

`reset()` 把指针移到 `next` 并返回新旧 ID。`switch()` 指向已有日志。`fork()` 从当前日志的指定边界创建分支。

**类型**

```ts twoslash
import type { SessionId } from '@chatluna/symbol'
interface ConversationsService {
// ---cut---
reset(
  key: string,
  next: SessionId
): Promise<{ previous: SessionId; current: SessionId }>
switch(key: string, to: SessionId): Promise<void>
fork(
  key: string,
  options?: { at?: number; title?: string; engineId?: string; signal?: AbortSignal }
): Promise<SessionId>
// ---cut-after---
}
```

`fork()` 默认从日志末尾创建分支。`engineId` 决定采用哪一个引擎的[分叉策略](./agent-runtime#fork)，`signal` 会传给运行时的分叉钩子。

从聊天插件重置正在运行的会话时，请使用 [ctx.chat.reset()](./chat#reset)，由聊天服务安排同一会话内的操作顺序。

## ctx.conversations.history() {#history}

`history()` 分页读取同一个会话键的历史。`list()` 跨会话查询，可以按来源、对端、关键词及归档状态过滤。

**类型**

```ts twoslash
import type { Page, PageResult, SessionRow } from '@chatluna/conversations'
interface ConversationsService {
// ---cut---
history(key: string, page?: Page): Promise<PageResult<SessionRow>>
list(
  page?: Page & {
    origin?: string
    peer?: string
    q?: string
    archived?: boolean
  }
): Promise<PageResult<SessionRow>>
// ---cut-after---
}
```

## ctx.conversations.botPresetCounts() {#bot-preset-counts}

按机器人账号和预设 ID 统计会话数量。`ConversationBot` 包含 `platform` 和 `selfId` 两个字段。返回的每一项还包含 `presetId` 和 `count`。

```ts twoslash
import type { ConversationBot, BotPresetCount } from '@chatluna/conversations'
interface ConversationsService {
// ---cut---
botPresetCounts(bots: readonly ConversationBot[]): Promise<BotPresetCount[]>
// ---cut-after---
}
```

控制台的[预设页](/manual/usage/presets#updating)会按当前路由计算各账号使用的预设。运行中的代理本轮采用的预设可从 [`agent.preset`](./agent#preset) 读取。

## ctx.conversations.updateTitle() {#update-title}

写入标题时必须提供来源。指定 `expectedSource` 可以避免自动标题覆盖已经修改的标题。返回值表示是否更新。

**类型**

```ts twoslash
import type { TitleSource } from '@chatluna/conversations'
interface ConversationsService {
// ---cut---
updateTitle(
  sessionId: string,
  title: string,
  options: {
    source: TitleSource
    expectedSource?: TitleSource | undefined
  }
): Promise<boolean>
titleSourceOf(sessionId: string): Promise<TitleSource | undefined>
// ---cut-after---
}
```

## ctx.conversations.archive() {#archive}

按日志 ID 归档、取消归档或查询归档状态。归档保留历史记录。归档当前指针指向的日志需要显式允许 `allowHead`。

**类型**

```ts twoslash
interface ConversationsService {
// ---cut---
archive(sessionId: string, options?: { allowHead?: boolean }): Promise<void>
unarchive(sessionId: string): Promise<void>
isArchived(sessionId: string): Promise<boolean>
// ---cut-after---
}
```

## ctx.conversations.open() {#open}

`open()` 打开运行中的会话。`live()` 按会话键查找，`session()` 按日志 ID 查找。两种同步查询都只访问活跃实例。完整的参数和运行记录字段见[会话运行时](./conversation-runtime)。

**类型**

```ts twoslash
import type { LiveConversation, LiveRecord, OpenInput } from '@chatluna/conversations'
interface ConversationsService {
// ---cut---
open(input: OpenInput): Promise<LiveConversation>
live(key: string): LiveConversation | undefined
session(sessionId: string): LiveConversation | undefined
lives(): readonly LiveRecord[]
// ---cut-after---
}
```

## ctx.conversations.release() {#release}

释放指定的活跃实例。其持久化日志仍可通过 [ctx.sessions](./sessions) 读取。

**类型**

```ts twoslash
interface ConversationsService {
// ---cut---
release(sessionId: string): Promise<void>
// ---cut-after---
}
```

## ctx.conversations.setPreset() {#set-preset}

`setPreset()` 按会话键设置预设。切换具体会话的预设使用 `switchSessionPreset()`，参数为日志 ID。

**类型**

```ts twoslash
interface ConversationsService {
// ---cut---
setPreset(key: string, presetId: string | undefined): Promise<void>
switchSessionPreset(
  sessionId: string,
  presetId: string | undefined
): Promise<void>
// ---cut-after---
}
```

## ctx.conversations.reasoningEffortOf() {#reasoning-effort-of}

读取或更新当前会话的推理强度。传入 `undefined` 清除会话级设置。

**类型**

```ts twoslash
interface ConversationsService {
// ---cut---
reasoningEffortOf(sessionId: string): string | undefined
setReasoningEffort(
  sessionId: string,
  effort: string | undefined
): Promise<string | undefined>
// ---cut-after---
}
```

## ctx.conversations.remove() {#remove}

`remove()` 删除一份日志。`removeConversation()` 按会话键删除关联记录，返回是否执行了删除以及涉及的日志数。如果只想解除当前日志和会话键的关联，可以调用 `detachConversation()`。

**类型**

```ts twoslash
interface ConversationsService {
// ---cut---
remove(sessionId: string): Promise<void>
removeConversation(
  key: string,
  options?: { expectedSessionId?: string, beforeRemove?: () => void }
): Promise<{ removed: boolean, sessionsRemoved: number }>
detachConversation(key: string): Promise<void>
// ---cut-after---
}
```

如果删除操作需要等待用户确认，可将打开确认窗口时的日志 ID 传给 `expectedSessionId`。等待期间用户执行了 `/new`，当前指针已经改变，删除就会返回 `{ removed: false, sessionsRemoved: 0 }`。`beforeRemove` 只在检查通过后调用。
