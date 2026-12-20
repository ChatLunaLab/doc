# 聊天服务 {#chat}

:::info 参考
聊天服务接收 Satori 的 `Session`，通过 Koishi 中间件处理平台消息。关于事件对象和平台消息接口，请参阅以下文档。

- [Koishi 会话对象](https://koishi.chat/zh-CN/api/core/session.html)
- [Satori 消息接口](https://satori.chat/zh-CN/resources/message.html)
- [消息处理](/guide/extend/messages)
- [入站处理](/architecture/chat-pipeline)
:::

`ctx.chat` 按会话调度输入，并将回复投递到指定路由。本页的 `Session` 指[平台事件对象](./platform-session)。

**服务**　`ctx.chat`　**来源**　[`@chatluna/chat`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/chat/core/src/service.ts)

## ctx.chat.receive() {#receive}

将消息提交给接收队列。`submit()` 返回调度回执。需要在队列中重新检查提交条件时，可传入异步的 `validate`。

**类型**

```ts
receive(session: Session): Promise<boolean>
submit(
  session: Session,
  validate?: () => Promise<void>
): Promise<ChatDispatchReceipt | undefined>
```

`receive()` 将回执转换为布尔值。没有回执时返回 `false`。若回执状态为 `queued`，仅当该消息已标记为写入时返回 `true`。要获取最终回复，请监听[聊天事件](./chat-events)。

## ctx.chat.normalize() {#normalize}

解析消息元素，返回规范化后的 `elements` 和拦截标志 `blocked`。同一个原始事件的多次调用共用一次 `chat/normalize` 处理结果。

**类型**

```ts
normalize(session: Session): Promise<{ elements: h[]; blocked: boolean }>
```

## ctx.chat.canSpeak() {#can-speak}

检查机器人能否在目标会话发言。只有 `true` 表示允许。拒绝时可能返回原因字符串，判断结果时应使用 `=== true`。

**类型**

```ts
canSpeak(context: ChatSpeakCheck): Promise<boolean | string>
```

## ctx.chat.decider() {#decider}

注册唤醒判断器。`id` 用于在规则中引用该判断器。`activationDeciders()` 返回当前注册项。

**类型**

```ts
decider<C>(id: string, decider: ActivationDecider<C>): Disposable
activationDeciders(): readonly ActivationDeciderEntry[]
```

## ctx.chat.dispatch() {#dispatch}

使用指定的唤醒决策提交消息。省略 `decision` 时使用 `{ effect: 'wake' }`。有调度回执时返回 `true`。

**类型**

```ts
dispatch(session: Session, decision?: Decision): Promise<boolean>
```

## ctx.chat.steer() {#steer}

`steer()` 向正在运行的 Agent 补充输入。`wake()` 按目标和唤醒选项发起执行，适用于定时任务等没有当前入站消息的场景。

**类型**

```ts
steer(agent: Agent, message: ChatMessage): Promise<void>
wake(target: WakeTarget, options: WakeOptions): Promise<void>
```

## ctx.chat.askAside() {#ask-aside}

在当前会话中发起旁路提问。若没有处理结果，返回 `undefined`。

**类型**

```ts
askAside(
  session: Session,
  question: string
): Promise<ChatAsideReply | undefined>
```

## ctx.chat.stop() {#stop}

请求中止 Agent。`actor` 可以标明发起停止操作的来源路由和用户。已完成的外部操作仍然生效。

**类型**

```ts
stop(agent: Agent, actor?: { route: string; user: string }): Promise<void>
```

## ctx.chat.reset() {#reset}

`reset()` 切换当前会话，返回切换前后的日志 ID。`fork()` 根据平台事件定位会话，从指定边界创建分支。

**类型**

```ts
reset(
  conversationKey: string,
  options?: ChatResetOptions
): Promise<{ previous: SessionId; current: SessionId }>
fork(
  session: Session,
  options?: { at?: number; title?: string }
): Promise<SessionId>
```

**示例**

```ts
const { previous, current } = await ctx.chat.reset(session.conversation.key)
ctx.logger.info('%s -> %s', previous, current)
```

## ctx.chat.platform() {#platform}

在指定平台有机器人账号时挂载子插件。移除最后一个匹配账号后，子插件随之卸载。监听消息时仍需检查 `session.platform`。

**类型**

```ts
platform<T>(
  platforms: string | string[],
  plugin: Plugin<T>,
  ...args: undefined extends T ? [config?: T] : [config: T]
): Disposable
```

## ctx.chat.capabilities() {#capabilities}

查询目标路由的投递能力。平台插件可通过 `satori/capabilities` 补充媒体格式、成员查询等实现。

**类型**

```ts
capabilities(route: ConversationRoute): DeliveryCapabilities
```

## ctx.chat.send() {#send}

向指定路由发送 Satori 消息片段。使用返回的投递结果跟踪实际发送的消息。

**类型**

```ts
send(
  route: ConversationRoute,
  content: Fragment,
  options?: DeliverSendOptions
): Promise<DeliverSendResult>
```

**示例**

```ts
await ctx.chat.send(session.route, '处理完成。')
```

## ctx.chat.edit() {#edit}

编辑或撤回平台消息。`messageId` 使用目标平台返回的消息 ID。可用操作取决于适配器及机器人在目标频道的权限。

**类型**

```ts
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
```
