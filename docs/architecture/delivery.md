# 消息投递 {#delivery}

聊天服务把模型输出转换成平台消息，负责元素展开、流式编辑、内容检查和媒体处理。一个模型回复可以产生多次发送，一条已发送的消息也可以对应多次编辑。

## 从内容块到消息元素 {#rendering}

模型运行时把提供商的响应转换成[内容块](./streaming)。在聊天服务中，渲染逻辑再将可以展示的内容转换为 Satori 能处理的消息片段 (`Fragment`)。文字、图片、提及和引用都可以用消息元素表示。

```ts twoslash
import { h } from '@satorijs/core'

const content = [h.at('alice'), h.text(' 会议改到九点。')]
```

`h.at('alice')` 保留了被提及用户的标识。投递前，插件可以展开自定义元素，恢复平台使用的引用 ID，或根据[平台能力](/guide/extend/platform-features)处理媒体。

### 代码示例中的标签 {#code-fences}

假设模型在解释如何引用图片，示例代码里写了 `<img>`。解析器会先识别 Markdown 代码块的边界，保留代码中的标签。网页聊天的流式预览、历史回放、搜索和平台投递都遵循这个规则。

当回复正文已经在相应位置引用了图片，网页聊天会在该位置显示图片，并从末尾的附件中去掉重复项。

## 交互式回复 {#interactive-replies}

模型输出的 [`ui` 代码块](/api/chat-ui#markup)保存在助手消息的文本中。网页聊天将其中的标记解析为组件，其他聊天平台收到的是根据初始值生成的文字。

```mermaid
flowchart TD
  A[助手消息中的文本] --> B{显示位置}
  B -->|网页聊天| C[分离 Markdown 和 ui 片段]
  C --> D[解析组件树和初始值]
  D --> E[应用当前页面的交互状态]
  B -->|聊天平台| F[按初始值生成文字]
  F --> G[保留原有的 Satori 消息元素]
  G --> H[发送或结束流式编辑]
```

在网页聊天中，`UiFenceReader` 增量识别代码块，`UiDocumentReader` 解析其中的组件。每个代码块按它在回复里的位置保存用户修改过的值。草稿替换为已提交的消息时，[`UiEdits`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/webui/client/intelligent-ui/runtime.ts) 会沿用这些值。重试生成或重新加载页面时，组件从初始值开始渲染。

投递到其他平台时，[`projectUiContent()`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/render/ui-fallback.ts) 先合并相邻的文本节点，再解析可能跨越多个节点的代码块。图片、提及等元素仍保留在原来的位置。[复制和搜索回复](/api/chat-ui#degrade-ui-blocks-for-text)时也使用初始值。

## 投递钩子 {#hooks}

`chat/before-reply` 在普通模型回复交给发送端之前触发。`reply.index` 是回合内从 0 开始的回复序号，每次进入新回合时重置。监听器可以修改 `reply.content`，或返回 `true` 跳过这条回复。

流式更新和带有流引用的结束消息跳过 `chat/before-reply`。针对实际发送或编辑的消息片段，使用 `chat/before-send`。

```mermaid
flowchart TD
  R[普通模型回复] --> B[chat/before-reply]
  B --> S[发送端]
  F[流式更新] --> S
  S --> P[chat/before-send]
  P --> A[发送新消息]
  P --> E[编辑已有消息]
```

`chat/before-send` 使用[瀑布式调用](/guide/plugin/events#waterfall)。监听器共同修改 `payload.content`。在一次普通发送中，内置逻辑先展开元素，再进行内容检查和媒体处理。处理完成后发送端读取最终的 `content`，空片段会被拦下。因此只停止调用后续监听器，仍有可能把当前片段发送出去。

## 流式编辑 {#updates}

[运行时](/api/agent-runtime#turn) 标为 `interim` 的过渡文字在网页聊天中可见，聊天平台的文本投递会略过这些片段。如果引擎不支持内置工具，配置为工具回复的会话会回退到文本投递。

使用编辑方式投递流式回复时，发送端先发送首段内容，取得平台返回的消息 ID。后续更新引用同一个 ID。

```text
send  会议             → 平台返回 m1
edit  m1 会议改到       → 更新 m1
edit  m1 会议改到九点。 → 更新 m1
```

渲染端按流引用查找已发送的内容。发送端串行执行编辑请求，防止较早提交的更新覆盖较新的内容。长回复拆分发送时，一次发送操作可能返回多个平台消息 ID。取得 ID 后，聊天服务通过 [`chat/sent`](/api/chat-events#chat-sent) 通知观察器和其他插件，事件中包含实际投递内容、路由和来源。

在上面的例子里，判断器需要知道机器人何时开始回复，以及最后一条编辑完成的时间。聊天服务通过 [`onStreamReply()`](/api/chat#on-stream-reply) 通知订阅者，并使用开始流式回复时的入站会话筛选监听器。普通发送和流式编辑共用一份主回复状态。统计每小时的回复数量时，只计入已送达且有可见内容的消息。

## 回合投递结果 {#turn-delivery}

[`deliveryOf(sessionId, turn)`](/api/chat#delivery-of) 等待回复队列清空，再返回本轮确认发送的消息数、动作、隐藏元素和失败标记。[伪装引擎](./character#settlement)根据这份结果决定是否更新状态。这里按回合读取结果，和用于累计发送条数的 `drain()` 各自计数。

一轮对话可能包含多次模型调用。渲染输出时，`SentReply` 会记录当时的 `attemptId`。即使平台确认发送时下一次模型调用已经开始，也可以把投递结果关联到原来的请求。

## 投递失败 {#failure}

语音元素带有备用文字时，投递逻辑可以在语音发送失败后改发文字。备用文字也会经过 `chat/before-send`，重新执行内容检查。

[轨迹](./traces)中的模型请求记录反映的是生成结果。判断回复是否已投递，还需检查渲染端输出的片段及适配器返回的消息 ID。

对应的源码是[回复处理](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/render/attach.ts)、[渲染输出](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/render/sink.ts)和[平台投递](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/plugins/reply/deliver.ts)。
