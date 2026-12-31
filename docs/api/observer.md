# 消息观察器 {#observer}

:::info 参考
消息观察器通过 Satori 读取平台消息。关于消息字段和历史查询接口，请参阅以下文档。

- [Satori 消息接口](https://satori.chat/zh-CN/resources/message.html)
- [Satori 机器人](https://satori.chat/zh-CN/sdk/bot.html)
- [唤醒判定](/architecture/activation)
:::

消息观察服务在会话存活期间维护有限的消息缓冲区。缓冲区中可以包含只供观察、没有触发 Agent 回合的发言。

**服务**　`ctx.chatluna.chat_observer`　**来源**　[`@chatluna/chat-observer`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/observer/src/service.ts)

要监听新消息、等待判定结果或处理回填的历史记录，请参阅[消息观察事件](./chat-events#observation)。

## ctx.chatluna.chat_observer.recent() {#recent}

读取近期观察到的消息。`limit` 限制条数，`since` 和 `until` 限制时间范围。查询结果受当前缓冲区容量限制。如果多个路由共用同一个会话键，`recent()` 会返回这些路由的消息。

**类型**

```ts twoslash
import type { ObservedMessage, RecentOptions } from '@chatluna/chat-observer'
interface ChatObserverService {
// ---cut---
recent(
  conversationKey: string,
  options?: RecentOptions
): readonly ObservedMessage[]
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@chatluna/chat-observer'
import type { Session } from '@satorijs/core'
import type { Context } from 'cordis'
declare const session: Session
declare const ctx: Context
// ---cut---
const messages = ctx.chatluna.chat_observer.recent(session.conversation.key, { limit: 10 })
```

## ctx.chatluna.chat_observer.historySince() {#history-since}

`historySince()` 只读取指定会话中属于目标路由的消息。`backfill()` 为会话补充历史，返回补入的数量。可读取的历史取决于平台能力。

**类型**

```ts twoslash
import type { HistorySinceOptions, ObservedMessage } from '@chatluna/chat-observer'
import type { RouteIdentity } from '@chatluna/satori'
interface ChatObserverService {
// ---cut---
historySince(
  identity: RouteIdentity,
  since: number,
  options?: HistorySinceOptions
): Promise<ObservedMessage[]>
backfill(conversationKey: string): Promise<number>
// ---cut-after---
}
```

`options.conversationKey` 用来指定会话。无法确定个人会话的键时，结果为空数组。即使同一路由上还有其他活跃会话，也只查询指定会话的缓存、日志和队列。

`since` 和 `until` 都包含端点。结果先按路由筛选，合并同一条消息的各个版本，再按时间排序。`excludeJobId` 可以排除指定定时任务自己发出的消息，`limit` 在筛选之后生效。

## ctx.chatluna.chat_observer.vetoed() {#vetoed}

运行 [`chat/before-observe`](./chat-events#chat-before-observe) 检查。返回 `true` 表示应跳过这条消息。

```ts twoslash
import type { Session } from '@satorijs/core'
interface ChatObserverService {
// ---cut---
vetoed(session: Session): Promise<boolean>
// ---cut-after---
}
```

## ctx.chatluna.chat_observer.statsOf() {#stats-of}

读取会话的观察统计。`buffered` 是缓冲条数，`bufferLimit` 是容量上限，`backfilled` 是回填数量。

**类型**

```ts twoslash
import type { ObserveStats } from '@chatluna/chat-observer'
interface ChatObserverService {
// ---cut---
statsOf(conversationKey: string): ObserveStats
// ---cut-after---
}
```

## ctx.chatluna.chat_observer.suppress() {#suppress}

按路由 ID 和平台消息 ID 标记或查询需要忽略的消息。相同平台消息 ID 在不同路由上分别处理。

**类型**

```ts twoslash
interface ChatObserverService {
// ---cut---
suppress(routeId: string, messageId: string): void
isSuppressed(routeId: string, messageId: string): boolean
// ---cut-after---
}
```
