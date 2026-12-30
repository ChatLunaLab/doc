# 会话运行时 {#conversation-runtime}

:::info 参考
会话运行时由 `@chatluna/conversations` 管理。关于代理的生命周期和会话键的解析，请参阅以下文档。

- [代理实例](./agent)
- [会话管理](/architecture/conversations)
- [运行时类型声明](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/conversations/core/src/live.ts)
:::

[会话服务](./conversations)通过 `ctx.conversations.open()` 将当前日志关联到一个代理实例。返回的 `LiveConversation` 包含运行记录 `record` 和正在使用的 `agent`。

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { LiveRecord } from '@chatluna/conversations'
// ---cut---
interface LiveConversation {
  readonly record: LiveRecord
  readonly agent: Agent
}
```

## ctx.conversations.open() {#open}

打开会话并挂载执行引擎。同一个会话键已经指向另一份日志时，服务会先释放原来的活跃实例。归档的会话需要先恢复。

```ts twoslash
import type { LiveConversation, OpenInput } from '@chatluna/conversations'
interface ConversationsService {
// ---cut---
open(input: OpenInput): Promise<LiveConversation>
// ---cut-after---
}
```

**必填参数**

- `key`　会话键，用于查询当前指针。
- `initial`　首次建立映射时使用的 `SessionId`。
- `engineId`　执行引擎 ID。实例需要加载 `@chatluna/engine`。

**模型配置**

使用内置模型时，`config` 提供 `provider` 和 `model`，分别使用 `ProviderId` 和 `ModelId`。如果[引擎](./engines#runtime-of)声明了 `model: 'self-managed'`，可以省略 `config`。

**可选参数**

`engineConfig` 和 `presetId` 指定引擎配置及预设。`location` 提供用于路由和权限检查的身份。`setup(agent)` 在创建代理后、挂载引擎前执行。复用已有代理时不会重复执行初始化回调。

## ctx.conversations.live() {#live}

通过会话键读取活跃实例，或用 `session()` 直接按日志 ID 查找。日志已经存在但代理尚未运行时，返回 `undefined`。

```ts twoslash
import type { LiveConversation } from '@chatluna/conversations'
interface ConversationsService {
// ---cut---
live(key: string): LiveConversation | undefined
session(sessionId: string): LiveConversation | undefined
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@chatluna/conversations'
import type { Session } from '@satorijs/core'
import type { Context } from 'cordis'
declare const session: Session
declare const ctx: Context
// ---cut---
const live = ctx.conversations.live(session.conversation.key)
if (live) {
  const { engineId, sessionId } = live.record
  console.log(sessionId, engineId, live.agent.status)
}
```

## ctx.conversations.lives() {#lives}

按 `lastActiveAt` 从新到旧列出活跃记录。查询包含已释放实例的历史时，使用 [ctx.conversations.history()](./conversations#history)。

```ts twoslash
import type { LiveRecord } from '@chatluna/conversations'
interface ConversationsService {
// ---cut---
lives(): readonly LiveRecord[]
// ---cut-after---
}
```

**记录类型**

```ts twoslash
import type { SessionId } from '@chatluna/symbol'
// ---cut---
interface LiveRecord {
  sessionId: SessionId
  conversationKey?: string
  peer?: string
  engineId: string
  title?: string
  createdAt: number
  lastActiveAt: number
}
```

## ctx.conversations.release() {#release}

按日志 ID 释放活跃实例。会话服务保留持久化记录，后续可以重新打开日志。默认在空闲 10 分钟后允许回收。关闭空闲回收后，活跃实例仍受数量上限约束。

```ts twoslash
interface ConversationsService {
// ---cut---
release(sessionId: string): Promise<void>
// ---cut-after---
}
```
