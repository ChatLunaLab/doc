# 入站处理 {#chat-pipeline}

`ctx.chat` 将 Satori 事件转换为 Agent 输入。接收路径依次涉及路由解析、去重、接收检查、唤醒判断和输入分发。来自同一会话的操作通过 `ChatChannel.run()` 串行执行。

```mermaid
flowchart TD
  S[Satori Session] --> K[计算入站键]
  K --> D{频道内已有记录}
  D -->|是| X[结束接收]
  D -->|否| I[登记 in-flight]
  I --> C[进入 channel.run]
  C --> V[接收检查及规范化]
  V -->|通过| Q[合并输入并判定唤醒]
  V -->|拦截| X
  Q -->|分发| A[Agent.receiveAll]
```

## 事件对象 {#platform-message}

[平台适配器](/guide/extend/adapters)将平台事件转换为 Satori `Session`。以下是一次群聊事件中参与路由和去重的主要字段。

```js twoslash
/** @satisfies {Partial<import('@satorijs/core').Session>} */
// ---cut---
const event = {
  platform: 'qq',
  selfId: 'bot-1',
  channelId: 'group-1',
  userId: 'alice',
  messageId: '42',
  content: '再简短一点。'
}
```

每个 Satori `Session` 对应一次平台事件。`session.rules` 保存[路由解析结果](./routing)，`session.conversation.key` 标识目标会话。多个事件可以指向同一个会话。

在 Koishi 中间件中，`ctx.chat.receive(session)` 会把消息交给队列。已经由指令处理的消息有单独的处理分支。比如 `/new` 可以直接切换会话，无需把字符串 `/new` 发给对话模型。

## 入站去重 {#deduplication}

`inboundKey()` 将来源路由和平台消息 ID 组合为入站键。适配器重连后重发同一事件时，聊天服务按键去重。

```ts twoslash
import { seenKey } from '@chatluna/chat'
import { sha256 } from '@chatluna/utils'
import type { Session } from '@satorijs/core'
// ---cut---
function inboundKey(session: Session) {
  return seenKey(session.routeId, session.messageId || sha256(session.content ?? ''))
}
```

平台分配了 ID 时，`42` 和 `43` 即使正文相同也对应不同的键。缺少 ID 时，服务使用正文摘要作为替代值，同一路由内的相同正文可能命中同一个键。

`ChatChannel.seen` 记录键及其处理状态。异步处理前登记 `in-flight`，进入合并窗口后改为 `held`，写入完成后标为 `written`。重复事件即使在附件下载期间到达，也会命中正在处理的键。

:::details 重启后的去重状态恢复
`seen` 以 1,024 个键为容量目标，清理时会跳过 `held` 和 `in-flight` 状态的记录。恢复频道时，`ChatChannels.seed()` 从当前日志读取 `chat/seen`、`chat/delivered`、`agent/input-enqueued` 等标记，每类最多 256 条，再应用尚未处理的输入。旧会话缺少这些标记时才需要读取消息正文。如果读取期间会话发生了切换，还要用新的会话 ID 重新查一次。可识别的历史范围受这些记录和缓存容量限制。
:::

## 接收检查 {#admission}

去重后，`ChatInbound` 检查引擎是否关闭、机器人是否允许发言，然后依次处理 `chat/before-receive` 和 `chat/normalize`。前一个事件可以阻止接收，或返回一段替换文字。后一个事件负责整理消息元素和引用内容。观察插件和输入分发器可以共用同一次规范化的结果。消息被编辑后，`ChatInbound` 会使这条消息的规范化、正文转换和引用缓存一起失效。旧的异步操作在编辑后才完成时，会改用新记录。

接收检查通过后，队列根据[连发合并策略](./queue)确定批次，再对需要判定的输入执行[唤醒逻辑](./activation)。同一批次中已有明确呼叫时，后续输入可作为补充上下文。

## 输入分发 {#dispatch}

`ChatDispatch` 会为准备交给 Agent 的消息取得模型、附件、引用和发送者信息。`chat/before-open` 在打开会话前运行，`chat/before-input` 在输入已经构造好、即将提交时运行。需要调整输入的处理方式时，后者可以直接访问 `input.intent`。

打开 Agent 后，`ChatDispatch` 会再次核对入站键，排除已经写入日志的重放消息。分发器按路由和绑定分组，在调用 `agent.receiveAll()` 前登记要写入的消息，只有返回结果中确实存在的消息才标记为 `written`。详见[输入回执](./queue#admission)。

`agent.session` 负责读写[会话日志](./session)。它可以跨多次 Satori 事件复用。`agent.receiveAll()` 一次接收一批输入，实际回复由 [Agent 循环](./agent-loop)异步生成。

沿着[中间件](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/plugins/runtime/wiring.ts)、[接收队列](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/plugins/queue/index.ts)和[ChatDispatch](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/dispatch.ts)可以找到这两种 `Session` 交接的位置。
