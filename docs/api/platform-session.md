# 平台事件对象 {#platform-session}

:::info 参考
Koishi 的 `Session` 扩展自 Satori 的同名类型。关于平台事件的字段和 Koishi 提供的交互方法，请参阅以下文档。

- [Koishi 会话对象](https://koishi.chat/zh-CN/api/core/session.html)
- [Satori 会话对象](https://satori.chat/zh-CN/sdk/session.html)
- [Satori 事件协议](https://satori.chat/zh-CN/protocol/events.html)
- [Satori 标准元素](https://satori.chat/zh-CN/protocol/elements.html)
- [入站处理](/architecture/chat-pipeline)
:::

ChatLuna 通过 `@chatluna/satori` 和 `@chatluna/chat` 为平台事件对象补充来源路由、场景规则和会话键。读取已保存的对话历史，请使用[会话日志](./session)。

## 通用字段 {#platform}

`platform`、`selfId` 和 `userId` 分别标识平台、机器人和发送者。`channelId` 表示频道，`guildId` 表示所属群组。

### session.content {#content}

消息的文本表示。需要保留图片、引用或提及时，读取 `session.elements`。

### session.messageId {#message-id}

来源平台分配的消息 ID。ChatLuna 将它与 `routeId` 组合成入站去重键。

## session.route {#route}

`ConversationRoute` 类型的投递目标。`session.routeId` 是来源路由的标识。

## session.rules {#rules}

本次事件的路由解析结果。读取具体命名空间时可以使用 [ctx.chatluna.routing.get()](./routing#get)。

## session.conversation.key {#conversation-key}

当前消息所属的逻辑会话键。按此键查询当前指针，可以取得对应日志的 ID。

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@chatluna/conversations'
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('chat/before-receive', async session => {
  const head = await ctx.conversations.current(session.conversation.key)
  if (head) ctx.std.logger.debug('session %s', head.sessionId)
})
```

## session.prompted {#prompted}

当消息已被 `prompt()` 作为问题的回答消费时，该字段会被标记。

## 发送结果 {#chat-sent}

通过 [`chat/sent`](./chat-events#chat-sent) 读取发送来源、已投递的消息 ID 和相关指令。定时任务等主动发送的消息可能没有对应的入站 `Session`，使用 `event.routeId` 可以取得投递路由。
