# 消息观察器 {#observer}

:::info 参考
消息观察器通过 Satori 读取平台消息。关于消息字段和历史查询接口，请参阅以下文档。

- [Satori 消息接口](https://satori.chat/zh-CN/resources/message.html)
- [Satori 机器人](https://satori.chat/zh-CN/sdk/bot.html)
- [唤醒判定](/architecture/activation)
:::

消息观察服务在会话存活期间维护有限的消息缓冲区。缓冲区中可以包含只供观察、没有触发 Agent 回合的发言。

**服务**　`ctx.chat_observer`　**来源**　[`@chatluna/chat-observer`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/chat/observer/src/service.ts)

要监听新消息、等待判定结果或处理回填的历史记录，请参阅[消息观察事件](./chat-events#observation)。

## ctx.chat_observer.recent() {#recent}

读取近期观察到的消息。`limit` 限制条数，`since` 和 `until` 限制时间范围。查询结果受当前缓冲区容量限制。

**类型**

```ts
recent(
  conversationKey: string,
  options?: RecentOptions
): readonly ObservedMessage[]
```

**示例**

```ts
const messages = ctx.chat_observer.recent(session.conversation.key, { limit: 10 })
```

## ctx.chat_observer.historySince() {#history-since}

`historySince()` 按来源身份读取指定时间之后的消息。`backfill()` 为会话补充历史，返回补入的数量。可读取的历史取决于平台能力。

**类型**

```ts
historySince(
  identity: RouteIdentity,
  since: number,
  options?: HistorySinceOptions
): Promise<ObservedMessage[]>
backfill(conversationKey: string): Promise<number>
```

`historySince()` 还可传入 `conversationKey`、`limit`、`until` 和 `excludeJobId`。例如，定时任务读取最近的消息时可以排除该任务自己的发送记录。

## ctx.chat_observer.vetoed() {#vetoed}

运行 [`chat/before-observe`](./chat-events#chat-before-observe) 检查。返回 `true` 表示应跳过这条消息。

```ts
vetoed(session: Session): Promise<boolean>
```

## ctx.chat_observer.statsOf() {#stats-of}

读取会话的观察统计。`buffered` 是缓冲条数，`bufferLimit` 是容量上限，`backfilled` 是回填数量。

**类型**

```ts
statsOf(conversationKey: string): ObserveStats
```

## ctx.chat_observer.suppress() {#suppress}

按路由 ID 和平台消息 ID 标记或查询需要忽略的消息。相同平台消息 ID 在不同路由上分别处理。

**类型**

```ts
suppress(routeId: string, messageId: string): void
isSuppressed(routeId: string, messageId: string): boolean
```
