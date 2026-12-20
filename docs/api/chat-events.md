# 聊天事件 {#chat-events}

:::info 参考
聊天事件由 ChatLuna 在处理 Satori 平台事件时触发。平台事件的类型、字段和 Koishi 内置事件见以下文档。

- [Koishi 内置事件](https://koishi.chat/zh-CN/api/core/events.html)
- [Satori 事件协议](https://satori.chat/zh-CN/protocol/events.html)
- [Koishi 会话对象](https://koishi.chat/zh-CN/api/core/session.html)
- [聊天服务](./chat)
:::

签名中的 `this` 是分发对象，不占用监听器的参数位置。需要读取 `this` 时使用普通函数。

```ts
ctx.on('chat/before-receive', session => {
  if (session.content?.startsWith('随手记：')) return true
})
```

同一消息可能在接收、合并、唤醒或投递阶段结束处理。下列事件按处理阶段排列。

## 消息接收 {#receive}

### satori/capabilities {#satori-capabilities}

查询目标路由的能力。同步修改 `caps`，附加语音格式选择方法或成员查询函数。

```ts
'satori/capabilities'(route: PlatformRoute, caps: RouteCapabilities): void
```

**分发方式**　`emit`　[`@chatluna/satori`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/core/satori/src/capabilities.ts)

### chat/resolve-conversation-key {#chat-resolve-conversation-key}

计算会话键时调用。返回字符串即可为该路由指定会话键。

```ts
'chat/resolve-conversation-key'(
  context: ConversationKeyContext
): string | undefined
```

**分发方式**　`bail`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/can-speak {#chat-can-speak}

检查指定路由能否发言。聊天服务依次等待监听器，返回 `false` 或非空字符串时拒绝发言。字符串会被用作原因。这里由聊天服务自行判断返回值。

```ts
'chat/can-speak'(
  context: ChatSpeakCheck
): Awaitable<boolean | string | void>
```

### chat/before-receive {#chat-before-receive}

接收检查通过后触发。返回 `true` 跳过本次接收，返回字符串替换后续使用的输入文字。

```ts
'chat/before-receive'(
  this: Session,
  session: Session
): Awaitable<boolean | string | void>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/normalize {#chat-normalize}

在消息进入调度前整理元素和引用。修改传入的 `payload`，同一事件的观察和分发共用处理结果。

```ts
'chat/normalize'(
  this: Session,
  payload: ChatNormalizePayload
): Awaitable<void>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/before-observe {#chat-before-observe}

观察插件记录消息前触发。返回 `true` 排除本条消息。

```ts
'chat/before-observe'(
  this: Session,
  session: Session
): Awaitable<boolean | void>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/before-queue {#chat-before-queue}

在消息进入队列前触发。返回调度回执表示已经接管本条消息。

```ts
'chat/before-queue'(
  this: Session,
  arrival: ChatArrival
): Awaitable<ChatDispatchReceipt | void>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

## 输入调度 {#queue}

### chat/before-burst {#chat-before-burst}

决定一条新消息是否开启、加入或结束合并窗口。

```ts
'chat/before-burst'(
  this: Session,
  arrival: ChatArrival
): Awaitable<BurstVerdict>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/before-burst-close {#chat-before-burst-close}

合并窗口即将到期时触发。返回延长时间，单位为毫秒。总等待时间仍受窗口上限约束。

```ts
'chat/before-burst-close'(
  this: Session,
  channel: ChatChannel,
  burst: ChatBurst
): Awaitable<number | void>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/before-decide {#chat-before-decide}

在唤醒判断器检查队列尾部消息前触发。

```ts
'chat/before-decide'(
  this: Session,
  session: Session,
  channel: ChatChannel
): Awaitable<void>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/before-ignore {#chat-before-ignore}

对没有触发回复的消息，返回 `true` 可以将它保留为历史。

```ts
'chat/before-ignore'(
  this: Session,
  session: Session
): Awaitable<boolean | void>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/before-open {#chat-before-open}

附件解析完成、会话打开之前触发。返回 `true` 放弃该输入。

```ts
'chat/before-open'(
  this: Session,
  session: Session
): Awaitable<boolean | void>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/before-input {#chat-before-input}

向 Agent 提交前触发。可修改 `input.intent`，返回 `true` 阻止提交。

```ts
'chat/before-input'(input: ChatInput): Awaitable<boolean | void>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/before-wake {#chat-before-wake}

主动唤醒前触发。返回 `true` 或拒绝原因字符串可以阻止唤醒。

```ts
'chat/before-wake'(
  event: ChatBeforeWake
): Awaitable<boolean | string | void>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/receive {#chat-receive}

通知监听器本次消息的分发结果。此时模型可能仍在执行。

```ts
'chat/receive'(
  this: Session,
  session: Session,
  result: ChatDispatchResult
): void
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/reset {#chat-reset}

当前会话重置后触发，可用于更新依赖当前日志的缓存。

```ts
'chat/reset'(reset: ChatReset): void
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

## 回复投递 {#delivery}

### chat/before-reply {#chat-before-reply}

普通模型回复拆分前触发。`reply.index` 从 0 开始。修改 `reply.content` 可以改写回复，返回 `true` 跳过该回复。流式更新不经过此事件。

```ts
'chat/before-reply'(reply: ChatReply): Awaitable<boolean | void>
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/before-send {#chat-before-send}

发送和编辑片段前触发。使用 `return next()` 继续处理链。需要拦截片段时将 `payload.content` 设为空片段，单独省略 `next()` 仍会保留原内容。

```ts
'chat/before-send'(
  this: SendFragment,
  payload: SendFragment,
  next: () => Promise<SendFragment>
): Promise<SendFragment>
```

**分发方式**　`waterfall`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/encode-message-id {#chat-encode-message-id}

将平台消息 ID 转换为提供给模型的短标识。返回 `undefined` 交给后续监听器。

```ts
'chat/encode-message-id'(
  id: string,
  context: ChatMessageIdContext
): string | undefined
```

**分发方式**　`bail`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/decode-message-id {#chat-decode-message-id}

还原引用消息使用的平台 ID，应与编码逻辑成对实现。

```ts
'chat/decode-message-id'(
  id: string,
  context: ChatMessageIdContext
): string | undefined
```

**分发方式**　`bail`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)

### chat/recall {#chat-recall}

通知消息撤回。通过 `routeId` 和 `messageId` 定位原消息。

```ts
'chat/recall'(payload: {
  routeId: string
  messageId: string
  notice: boolean
}): void
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/types.ts)
