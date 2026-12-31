# 聊天事件 {#chat-events}

:::info 参考
聊天事件由 ChatLuna 在处理 Satori 平台事件时触发。平台事件的类型、字段和 Koishi 内置事件见以下文档。

- [Koishi 内置事件](https://koishi.chat/zh-CN/api/core/events.html)
- [Satori 事件协议](https://satori.chat/zh-CN/protocol/events.html)
- [Koishi 会话对象](https://koishi.chat/zh-CN/api/core/session.html)
- [聊天服务](./chat)
:::

签名中的 `this` 是分发对象，不占用监听器的参数位置。需要读取 `this` 时使用普通函数。

```ts twoslash
import type {} from '@chatluna/chat'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('chat/before-receive', session => {
  if (session.content?.startsWith('随手记：')) return true
})
```

同一消息可能在接收、合并、唤醒或投递阶段结束处理。下列事件按处理阶段排列。

## 聊天通道 {#channels}

### chat/channel {#chat-channel}

创建聊天通道时触发。要为每个会话保留一份临时状态，可以用 `channel` 作为 WeakMap 的键。

```ts twoslash
import type { ChatChannel } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/channel'(channel: ChatChannel): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/plugins/runtime/session.ts)

### chat/channel-close {#chat-channel-close}

释放聊天通道时触发。`discard` 表示是否丢弃待处理的内容。

```ts twoslash
import type { ChatChannel } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/channel-close'(channel: ChatChannel, discard?: boolean): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/plugins/runtime/session.ts)

### chat/conversation-deleted {#chat-conversation-deleted}

删除会话时通知相关插件清理数据。`removeMemory` 指示是否同时删除相关记忆。

```ts twoslash
interface Events {
// ---cut---
'chat/conversation-deleted'(payload: {
  conversationKey: string
  removeMemory?: boolean | undefined
}): void | Promise<void>
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/service.ts)

## 消息接收 {#receive}

### satori/capabilities {#satori-capabilities}

查询目标路由的能力。同步修改 `caps`，附加语音格式选择方法或成员查询函数。

```ts twoslash
import type { PlatformRoute, RouteCapabilities } from '@chatluna/satori'
interface Events {
// ---cut---
'satori/capabilities'(route: PlatformRoute, caps: RouteCapabilities): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/satori`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/core/satori/src/capabilities.ts)

### satori/normalize-request {#satori-normalize-request}

收到好友申请、群邀请或入群申请时，平台插件可以从原始事件中补充用户、群组和验证信息。请同步修改传入的 `request`。

```ts twoslash
import type { PlatformRequestInfo } from '@chatluna/satori'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'satori/normalize-request'(session: Session, request: PlatformRequestInfo): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/satori`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/core/satori/src/capabilities.ts)

### chat/resolve-conversation-key {#chat-resolve-conversation-key}

计算会话键时调用。返回字符串即可为该路由指定会话键。

```ts twoslash
import type { ConversationKeyContext } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/resolve-conversation-key'(
  context: ConversationKeyContext
): string | undefined
// ---cut-after---
}
```

**分发方式**　`bail`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/can-speak {#chat-can-speak}

检查机器人在目标路由上是否可以发言。监听器返回 `true` 或非空原因字符串会阻止发言，返回 `undefined` 则继续检查。注意 [`ctx.chat.canSpeak()`](./chat#can-speak) 返回的是最终判断，其中 `true` 表示允许。

```ts twoslash
import type { ChatSpeakCheck } from '@chatluna/chat'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'chat/can-speak'(
  context: ChatSpeakCheck
): Awaitable<string | true | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/plugins/runtime/inbound.ts)

### chat/before-receive {#chat-before-receive}

接收检查通过后触发。返回 `true` 跳过本次接收，返回字符串替换后续使用的输入文字。

```ts twoslash
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/before-receive'(
  this: Session,
  session: Session
): Awaitable<true | string | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/normalize {#chat-normalize}

在消息进入调度前整理元素和引用。修改传入的 `payload`，同一事件的观察和分发共用处理结果。

```ts twoslash
import type { ChatNormalizePayload } from '@chatluna/chat'
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/normalize'(
  this: Session,
  payload: ChatNormalizePayload
): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/sanitize-elements {#chat-sanitize-elements}

同步处理引用预览、编辑后的消息或从平台读取的元素。通过 `payload.target` 判断目标，替换 `payload.elements` 即可修改结果。

```ts twoslash
import type { ChatSanitizeElementsPayload } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/sanitize-elements'(payload: ChatSanitizeElementsPayload): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/before-observe {#chat-before-observe}

观察插件记录消息前触发。返回 `true` 排除本条消息。

```ts twoslash
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/before-observe'(
  this: Session,
  session: Session
): Awaitable<true | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/before-queue {#chat-before-queue}

在消息进入队列前触发。返回调度回执表示已经接管本条消息。

```ts twoslash
import type { ChatArrival, ChatDispatchReceipt } from '@chatluna/chat'
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/before-queue'(
  this: Session,
  arrival: ChatArrival
): Awaitable<ChatDispatchReceipt | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

## 输入调度 {#queue}

### chat/before-burst {#chat-before-burst}

决定一条新消息是否开启、加入或结束合并窗口。

```ts twoslash
import type { BurstVerdict, ChatArrival } from '@chatluna/chat'
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/before-burst'(
  this: Session,
  arrival: ChatArrival
): Awaitable<BurstVerdict>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/before-burst-close {#chat-before-burst-close}

合并窗口即将到期时触发。返回延长时间，单位为毫秒。总等待时间仍受窗口上限约束。

```ts twoslash
import type { ChatBurst, ChatChannel } from '@chatluna/chat'
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/before-burst-close'(
  this: Session,
  channel: ChatChannel,
  burst: ChatBurst
): Awaitable<number | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/before-decide {#chat-before-decide}

在唤醒判断器检查队列尾部消息前触发。

```ts twoslash
import type { ChatChannel } from '@chatluna/chat'
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/before-decide'(
  this: Session,
  session: Session,
  channel: ChatChannel
): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/before-ignore {#chat-before-ignore}

对没有触发回复的消息，返回 `true` 可以将它保留为历史。

```ts twoslash
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/before-ignore'(
  this: Session,
  session: Session
): Awaitable<true | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/before-open {#chat-before-open}

附件解析完成、会话打开之前触发。返回 `true` 放弃该输入。

```ts twoslash
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/before-open'(
  this: Session,
  session: Session
): Awaitable<true | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/before-input {#chat-before-input}

向 Agent 提交前触发。可修改 `input.intent`，返回 `true` 阻止提交。

```ts twoslash
import type { ChatInput } from '@chatluna/chat'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'chat/before-input'(input: ChatInput): Awaitable<true | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/before-wake {#chat-before-wake}

主动唤醒前触发。返回 `true` 或拒绝原因字符串可以阻止唤醒。

```ts twoslash
import type { ChatBeforeWake } from '@chatluna/chat'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'chat/before-wake'(
  event: ChatBeforeWake
): Awaitable<true | string | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/receive {#chat-receive}

通知监听器本次消息的分发结果。此时模型可能仍在执行。

```ts twoslash
import type { ChatDispatchResult } from '@chatluna/chat'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/receive'(
  this: Session,
  session: Session,
  result: ChatDispatchResult
): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/wake {#chat-wake}

处理唤醒决定后触发。`outcome` 表示已接收、丢弃、取消或失败。`requestedDelayMs` 和 `actualDelayMs` 是计划和实际等待时间，`handoffMs` 则从消息进入系统开始计算。

```ts twoslash
import type { ChatWakeResult } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/wake'(result: ChatWakeResult): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/describe-wake {#chat-describe-wake}

将唤醒原因转换为模型可以读取的说明。可以返回描述对象，也可以直接返回 `trigger` 文本。没有监听器处理时，聊天服务会继续查询对应的唤醒判断器。

```ts twoslash
import type { ChatWakeMeta } from '@chatluna/agent'
import type { ChatWakeDescription } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/describe-wake'(wake: ChatWakeMeta): ChatWakeDescription | string | undefined
// ---cut-after---
}
```

**分发方式**　`bail`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/update-pending {#chat-update-pending}

排队中的平台消息被编辑时触发。监听器可以用 `session.messageId` 更新相应的待处理输入。

```ts twoslash
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/update-pending'(conversationKey: string, session: Session): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/settle {#chat-settle}

聊天服务处理完这条消息时触发，包括忽略、交给插件处理和写入会话等情况。

```ts twoslash
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/settle'(this: Session, session: Session): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/discard-pending {#chat-discard-pending}

消息进入代理收件箱前从队列移除时触发。处理跨路由共享的会话时，可以用 `routeId` 区分来源。

```ts twoslash
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'chat/discard-pending'(
  conversationKey: string,
  ids: readonly string[],
  routeId?: string
): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/reset {#chat-reset}

[重置会话](./chat#reset)后触发。`conversationKey` 是会话键，`previous` 和 `current` 分别是切换前后的日志 ID。`since` 表示平台历史回填的起点，普通的 `/new` 会省略它。

`reset.reason` 可以是 `'manual'` 或 `'idle'`。手动执行 `/new -c` 和[空闲后自动切换](/architecture/conversations#idle-reset)都会设置 `since`。插件需要区分这两种情况时，请检查 `reason`。

```ts twoslash
import type { ChatReset } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/reset'(reset: ChatReset): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

## 消息观察 {#observation}

### chat-observer/observed {#chat-observer-observed}

观察器记录一条入站消息时触发。`info` 包含路由 ID、会话键、身份和时间。需要读取原始平台事件时，访问 `info.event`。

```ts twoslash
import type { ObservedActivityEvent } from '@chatluna/chat-observer'
interface Events {
// ---cut---
'chat-observer/observed'(info: ObservedActivityEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat-observer`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/observer/src/service.ts)

### chatluna/observed {#chatluna-observed}

消息进入观察历史时触发。`event.message` 是观察器保存的消息，可用于更新会话的近期活动。

```ts twoslash
import type { ObservedEvent } from '@chatluna/chat-observer'
interface Events {
// ---cut---
'chatluna/observed'(event: ObservedEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat-observer`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/observer/src/service.ts)

### chatluna/observed-settled {#chatluna-observed-settled}

观察器在处理 [`chat/settle`](#chat-settle) 后发出此事件。这时可以读取合并和判定后的消息信息。

```ts twoslash
import type { ObservedEvent } from '@chatluna/chat-observer'
interface Events {
// ---cut---
'chatluna/observed-settled'(event: ObservedEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat-observer`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/observer/src/service.ts)

### chatluna/observed-backfill {#chatluna-observed-backfill}

平台历史回填后触发。`event.messages` 是本次写入的一批历史消息。

```ts twoslash
import type { ObservedBackfill } from '@chatluna/chat-observer'
interface Events {
// ---cut---
'chatluna/observed-backfill'(event: ObservedBackfill): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat-observer`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/observer/src/service.ts)

## 旁路提问 {#aside}

### chat/aside-available {#chat-aside-available}

检查当前平台会话能否发起[旁路提问](./chat#ask-aside)。支持时返回 `true`，无法处理时返回 `undefined`。内置插件会检查发起人、当前回合和路由。

```ts twoslash
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/aside-available'(this: Session, session: Session): Awaitable<true | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/aside-ask {#chat-aside-ask}

发言检查通过后，请求单独回答 `question`。处理它的监听器返回 `{ question, text }`。没有监听器给出回答时，`askAside()` 返回 `undefined`。

```ts twoslash
import type { ChatAsideReply } from '@chatluna/chat'
import type { Awaitable } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
interface Events {
// ---cut---
'chat/aside-ask'(
  this: Session,
  session: Session,
  question: string
): Awaitable<ChatAsideReply | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

## 附件解析 {#attachments}

### chat/resolve-attachment {#chat-resolve-attachment}

把工具给出的附件引用解析为文件块。监听器通过 `agent` 和 `actor` 确认调用者能否读取目标附件。没有监听器返回文件块时，`resolveAttachment()` 会抛出错误。参阅[会话引用](./session-reference)。

```ts twoslash
import type { AttachmentCaller } from '@chatluna/chat'
import type { ChatFileBlock } from '@chatluna/message'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'chat/resolve-attachment'(
  request: AttachmentCaller & { ref: string }
): Awaitable<ChatFileBlock | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/attachments.ts)

### transform/resolve-media {#transform-resolve-media}

根据文件块的 `origin` 取得新的媒体地址。可以返回 URL 字符串，也可以返回包含 `url`、`mediaType`、`filename` 和 `fileSize` 的对象。无法解析时返回 `undefined`，交给下一个监听器。

```ts twoslash
import type { ResolveMediaRequest, ResolvedMediaUrl } from '@chatluna/transform'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'transform/resolve-media'(
  request: ResolveMediaRequest
): Awaitable<string | ResolvedMediaUrl | undefined>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/transform`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/transform/core/src/resolve-media.ts)

### transform/alt {#transform-alt}

为缺少文字说明的图片提供描述。能读取图片时返回说明文字，否则返回 `undefined`。

```ts twoslash
import type { ChatFileBlock } from '@chatluna/message'
interface Events {
// ---cut---
'transform/alt'(file: ChatFileBlock): string | undefined | Promise<string | undefined>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/transform`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/transform/core/src/projection.ts)

## 回复投递 {#delivery}

### chat/before-reply {#chat-before-reply}

普通模型回复拆分前触发。`reply.index` 从 0 开始。修改 `reply.content` 可以改写回复，返回 `true` 跳过该回复。流式更新不经过此事件。

```ts twoslash
import type { ChatReply } from '@chatluna/chat'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'chat/before-reply'(reply: ChatReply): Awaitable<true | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/before-send {#chat-before-send}

发送和编辑片段前触发。使用 `return next()` 继续处理链。需要拦截片段时将 `payload.content` 设为空片段，单独省略 `next()` 仍会保留原内容。

```ts twoslash
import type { SendFragment } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/before-send'(
  this: SendFragment,
  payload: SendFragment,
  next: () => Promise<SendFragment>
): Promise<SendFragment>
// ---cut-after---
}
```

**分发方式**　`waterfall`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/encode-message-id {#chat-encode-message-id}

将平台消息 ID 转换为提供给模型的短标识。返回 `undefined` 交给后续监听器。

```ts twoslash
import type { ChatMessageIdContext } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/encode-message-id'(
  id: string,
  context: ChatMessageIdContext
): string | undefined
// ---cut-after---
}
```

**分发方式**　`bail`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/decode-message-id {#chat-decode-message-id}

还原引用消息使用的平台 ID，应与编码逻辑成对实现。

```ts twoslash
import type { ChatMessageIdContext } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/decode-message-id'(
  id: string,
  context: ChatMessageIdContext
): string | undefined
// ---cut-after---
}
```

**分发方式**　`bail`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/sent {#chat-sent}

一次发送取得平台消息 ID 后触发。`messageIds` 可能包含多个 ID。`source` 为 `chat`、`command`、`plugin` 或 `schedule`。`session` 只在可以取得原始平台事件时提供。

```ts twoslash
import type { ChatSentEvent } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/sent'(event: ChatSentEvent): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/session.ts)

### chat/send-slow {#chat-send-slow}

平台发送耗时较长时触发。`elapsedMs` 是已等待的时间。发送可能仍在进行，可以通过 `event.settled` 获取最终结果。

```ts twoslash
import type { ChatSendSlow } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/send-slow'(event: ChatSendSlow): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/failure-receipt {#chat-failure-receipt}

回合失败后，需要向用户说明已经执行的操作时触发。监听器可以根据 `results` 中的工具名称和元数据，同步填写 `summary`。

```ts twoslash
import type { ChatFailureReceipt } from '@chatluna/chat'
interface Events {
// ---cut---
'chat/failure-receipt'(payload: ChatFailureReceipt): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/recalled {#chat-recalled}

已经记录的消息被撤回且会话开启了撤回通知时触发。

```ts twoslash
interface Events {
// ---cut---
'chat/recalled'(payload: {
  readonly conversationKey: string
  readonly routeId: string
  readonly messageId: string
}): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)

### chat/recall {#chat-recall}

聊天服务撤回机器人自己的消息前触发。将 `notice` 设为 `false` 可以跳过给模型的撤回通知。

```ts twoslash
interface Events {
// ---cut---
'chat/recall'(payload: {
  routeId: string
  messageId: string
  notice: boolean
}): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/chat/core/src/types.ts)
