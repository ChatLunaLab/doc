# 聊天服务 {#chat}

:::info 参考
聊天服务接收 Satori 的 `Session`，通过 Koishi 中间件处理平台消息。关于事件对象和平台消息接口，请参阅以下文档。

- [Koishi 会话对象](https://koishi.chat/zh-CN/api/core/session.html)
- [Satori 消息接口](https://satori.chat/zh-CN/resources/message.html)
- [消息处理](/guide/extend/messages)
- [入站处理](/architecture/chat-pipeline)
:::

`ctx.chat` 按会话调度输入，并将回复投递到指定路由。本页的 `Session` 指[平台事件对象](./platform-session)。

**服务**　`ctx.chat`　**来源**　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/service.ts)

## ctx.chat.receive() {#receive}

将消息提交给接收队列。`submit()` 返回调度回执。需要在队列中重新检查提交条件时，可传入异步的 `validate`。

**类型**

```ts twoslash
import type { ChatDispatchReceipt } from '@chatluna/chat'
import type { Session } from '@satorijs/core'
interface ChatService {
// ---cut---
receive(session: Session): Promise<boolean>
submit(
  session: Session,
  validate?: () => Promise<void>
): Promise<ChatDispatchReceipt | undefined>
// ---cut-after---
}
```

`submit()` 返回的 `id` 标识这条输入。`state` 可以是以下几个值。

- `accepted`、`merged` 和 `queued` 分别表示已接收、并入当前回合和排队等待。详见 [Agent 的输入队列](./agent#receive)。
- `cancelled` 表示已写入的输入被标记为取消。
- `aside` 表示[旁路提问](#ask-aside)已接管本次请求。回复信息在 `aside` 字段中。

`receive()` 将回执转换为布尔值。没有回执时返回 `false`。若回执状态为 `queued`，仅当该消息已标记为写入时返回 `true`。要获取最终回复，请监听[聊天事件](./chat-events)。

## ctx.chat.normalize() {#normalize}

解析消息元素，返回规范化后的 `elements` 和拦截标志 `blocked`。同一个原始事件的多次调用共用一次 `chat/normalize` 处理结果。

**类型**

```ts twoslash
import type { Session, h } from '@satorijs/core'
interface ChatService {
// ---cut---
normalize(session: Session): Promise<{ elements: h[]; blocked: boolean }>
// ---cut-after---
}
```

## ctx.chat.sanitizeElements() {#sanitize-elements}

同步派发 [`chat/sanitize-elements`](./chat-events#chat-sanitize-elements)，返回处理后的元素。适用于从平台取得的引用内容、历史消息和编辑后的消息。

```ts twoslash
import type { RouteIdentity } from '@chatluna/satori'
import type { Session, h } from '@satorijs/core'
interface ChatService {
// ---cut---
sanitizeElements(elements: readonly h[], target: RouteIdentity | Session, routeId?: string): readonly h[]
// ---cut-after---
}
```

## ctx.chat.canSpeak() {#can-speak}

检查机器人能否在目标会话发言。只有 `true` 表示允许。拒绝时可能返回原因字符串，判断结果时应使用 `=== true`。

**类型**

```ts twoslash
import type { ChatSpeakCheck } from '@chatluna/chat'
interface ChatService {
// ---cut---
canSpeak(context: ChatSpeakCheck): Promise<boolean | string>
// ---cut-after---
}
```

## ctx.chat.decider() {#decider}

注册唤醒判断器。`id` 用于在规则中引用该判断器。`activationDeciders()` 返回当前注册项。

**类型**

```ts twoslash
import type { ActivationDecider, ActivationPolicy } from '@chatluna/chat'
import type { Session } from '@satorijs/core'
import type { Context, Disposable } from 'cordis'
type ActivationDeciderEntry = ReturnType<Context['chat']['activationDeciders']>[number]
interface ChatService {
// ---cut---
decider<C>(id: string, decider: ActivationDecider<C>): Disposable
activationDeciders(): readonly ActivationDeciderEntry[]
isDeciderEnabled(session: Session, id: string): boolean
onDecidersChange(listener: () => void): Disposable
activationPolicy(policy: ActivationPolicy): Disposable
// ---cut-after---
}
```

`isDeciderEnabled()` 查询当前会话是否启用指定判断器。`onDecidersChange()` 订阅注册项的变化。要参与判断策略的选择，可以使用 `activationPolicy()`。

## ctx.chat.dispatch() {#dispatch}

使用指定的唤醒决策提交消息。省略 `decision` 时使用 `{ effect: 'wake' }`。有调度回执时返回 `true`。

**类型**

```ts twoslash
import type { Decision } from '@chatluna/chat'
import type { Session } from '@satorijs/core'
interface ChatService {
// ---cut---
dispatch(session: Session, decision?: Decision): Promise<boolean>
// ---cut-after---
}
```

## ctx.chat.steer() {#steer}

`steer()` 向正在运行的 Agent 补充输入。`wake()` 按目标和唤醒选项发起执行，适用于定时任务等没有当前入站消息的场景。

**类型**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { WakeOptions, WakeTarget } from '@chatluna/chat'
import type { ChatMessage } from '@chatluna/message'
interface ChatService {
// ---cut---
steer(agent: Agent, message: ChatMessage): Promise<void>
wake(target: WakeTarget, options: WakeOptions): Promise<void>
// ---cut-after---
}
```

## ctx.chat.askAside() {#ask-aside}

`canAskAside()` 检查是否有插件能处理当前会话的[旁路提问](./chat-events#aside)。`askAside()` 通过发言检查后提交问题，返回包含 `question` 和 `text` 的回答。发言检查未通过或没有处理结果时返回 `undefined`。

可选的 `validate` 在发言检查通过后、分发 `chat/aside-ask` 前同步执行。例如，网页聊天会在这里确认用户仍然绑定到原来的会话。若回调抛出错误，调用会被拒绝。

**类型**

```ts twoslash
import type { ChatAsideReply } from '@chatluna/chat'
import type { Session } from '@satorijs/core'
interface ChatService {
// ---cut---
canAskAside(session: Session): Promise<boolean>
askAside(
  session: Session,
  question: string,
  validate?: () => void
): Promise<ChatAsideReply | undefined>
// ---cut-after---
}
```

## ctx.chat.stop() {#stop}

请求中止 Agent。`actor` 可以标明发起停止操作的来源路由和用户。已完成的外部操作仍然生效。

**类型**

```ts twoslash
import type { Agent } from '@chatluna/agent'
interface ChatService {
// ---cut---
stop(agent: Agent, actor?: { route: string; user: string }): Promise<void>
// ---cut-after---
}
```

## ctx.chat.reset() {#reset}

`reset()` 切换当前会话，返回切换前后的日志 ID。`fork()` 根据平台事件定位会话，从指定边界创建分支。

**类型**

```ts twoslash
import type { ChatResetOptions } from '@chatluna/chat'
import type { SessionId } from '@chatluna/symbol'
import type { Session } from '@satorijs/core'
interface ChatService {
// ---cut---
reset(
  conversationKey: string,
  options?: ChatResetOptions
): Promise<{ previous: SessionId; current: SessionId }>
fork(
  session: Session,
  options?: { at?: number; title?: string }
): Promise<SessionId>
// ---cut-after---
}
```

**详细信息**

`reset()` 在同一个会话中串行执行。传入 `{ clean: true }` 时，新日志会记录切换时间，之后补齐平台历史时会跳过这个时间点以前的消息。切换完成后会触发 [`chat/reset`](./chat-events#chat-reset)。

[`options.reason`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/types.ts#L492) 可以是 `'manual'` 或 `'idle'`，默认为 `'manual'`。要配置自动切换，请设置 [`chat.session.idleReset`](./defaults#chat-session)。

**示例**

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@cordisjs/logger'
import type { Session } from '@satorijs/core'
import type { Context } from 'cordis'
declare const session: Session
declare const ctx: Context
// ---cut---
const { previous, current } = await ctx.chat.reset(session.conversation.key)
ctx.std.logger.info('%s -> %s', previous, current)
```

## ctx.chat.platform() {#platform}

在指定平台有机器人账号时挂载子插件。移除最后一个匹配账号后，子插件随之卸载。监听消息时仍需检查 `session.platform`。

**类型**

```ts twoslash
import type { Component, Disposable } from 'cordis'
interface ChatService {
// ---cut---
platform<T>(
  platforms: string | string[],
  plugin: Component<T>,
  ...args: undefined extends T ? [config?: T] : [config: T]
): Disposable
// ---cut-after---
}
```

## ctx.chat.capabilities() {#capabilities}

查询目标路由的投递能力。平台插件可通过 `satori/capabilities` 补充媒体格式、成员查询等实现。

**类型**

```ts twoslash
import type { DeliveryCapabilities } from '@chatluna/chat'
import type { ConversationRoute } from '@chatluna/protocol'
interface ChatService {
// ---cut---
capabilities(route: ConversationRoute): DeliveryCapabilities
// ---cut-after---
}
```

## ctx.chat.send() {#send}

向指定路由发送 Satori 消息片段。使用返回的投递结果跟踪实际发送的消息。

**类型**

```ts twoslash
import type { DeliverSendOptions, DeliverSendResult } from '@chatluna/chat'
import type { ConversationRoute } from '@chatluna/protocol'
import type { Fragment } from '@satorijs/core'
interface ChatService {
// ---cut---
send(
  route: ConversationRoute,
  content: Fragment,
  options?: DeliverSendOptions
): Promise<DeliverSendResult>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/chat'
import type { Session } from '@satorijs/core'
import type { Context } from 'cordis'
declare const session: Session
declare const ctx: Context
// ---cut---
await ctx.chat.send(session.route, '处理完成。')
```

## ctx.chat.onStreamReply() {#on-stream-reply}

监听流式主回复的首次可见输出或最终编辑。回调按注册顺序执行，返回的函数用于取消订阅。插件卸载时，订阅会自动取消。

```ts twoslash
import type { StreamReplyListener } from '@chatluna/chat'
import type { Disposable } from 'cordis'
interface ChatService {
// ---cut---
onStreamReply(listener: StreamReplyListener): Disposable
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/chat'
declare const ctx: Context
// ---cut---
ctx.chat.onStreamReply(event => {
  if (event.isCompletion) {
    console.log(event.routeId, event.messageId, event.deliveredAt)
  }
})
```

`event.elements` 是本次投递的消息元素。`messageId` 取决于平台是否返回了消息 ID。需要记录每次普通发送时，请监听 [`chat/sent`](./chat-events#chat-sent)。

## ctx.chat.deliveryOf() {#delivery-of}

等待指定回合的回复队列处理完毕，返回该回合的投递结果。`sessionId` 是会话日志 ID，`turn` 是回合号。

```ts twoslash
import type { ChatTurnDelivery } from '@chatluna/chat'
interface ChatService {
// ---cut---
deliveryOf(sessionId: string, turn: number): Promise<ChatTurnDelivery | undefined>
drain(sessionId: string): Promise<number | undefined>
// ---cut-after---
}
```

- `sent` 是确认发送成功的消息条数。进度提示单独处理。
- `failed` 表示投递过程中是否出现发送失败。
- `actions` 列出本轮执行的动作，`hidden` 保存状态、思考等隐藏元素。

没有挂载渲染器时，`deliveryOf()` 返回 `undefined`。渲染器记录的是当前回合，传入其他回合号会得到条数为 0 的空结果。在 [`agent/after-turn`](./agent-events#agent-after-turn) 中读取本轮结果的例子见[伪装引擎](/architecture/character#settlement)。

`drain()` 则返回自上一次调用以来成功发送的消息条数，并清空计数。调用 `deliveryOf()` 不会消耗这个计数。

## ctx.chat.edit() {#edit}

编辑或撤回平台消息。`messageId` 使用目标平台返回的消息 ID。可用操作取决于适配器及机器人在目标频道的权限。

**类型**

```ts twoslash
import type { ConversationRoute } from '@chatluna/protocol'
import type { Fragment } from '@satorijs/core'
interface ChatService {
// ---cut---
edit(
  route: ConversationRoute,
  messageId: string,
  content: Fragment
): Promise<void>
recall(
  route: ConversationRoute,
  messageId: string,
  options?: { notice?: boolean }
): Promise<void>
// ---cut-after---
}
```
