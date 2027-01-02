# 网页聊天客户端 {#chat-ui}

:::info 参考
网页聊天的 React Hook、插槽类型和消息处理函数从 [`@chatluna/chat-ui/client`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/ui/client/exports.ts) 导出。会话列表和消息记录使用 TanStack Query 管理。

- [指南 · 聊天详情面板](/guide/extend/slots#chat-panel)
- [会话接口](./http-sessions)
- [交互式回复的组件和属性](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/platform/web/skills/intelligent-ui/references/components.md)
- [聊天插槽声明](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/ui/client/slots.ts)
- [会话组件的实现](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/ui/client/conversation.ts)
:::

## useSessions() {#sessions}

分页查询未归档的网页会话。要读取已归档的会话，使用 `useArchivedSessions()`。两个函数的第一个参数都可以传入标题关键词，第二个参数 `enabled` 控制是否开始查询，默认为 `true`。返回值的 `data` 合并已加载的各页，并按会话 ID 去重。

```tsx twoslash
import { useSessions } from '@chatluna/chat-ui/client'
// ---cut---
const { data: sessions, hasNextPage, isFetchingNextPage, fetchNextPage } = useSessions()
```

`hasNextPage` 为 `true` 时可以调用 `fetchNextPage()`。在滚动列表中使用时，先检查 `isFetchingNextPage`，以免同一页被反复请求。

## useSession() {#session}

按 ID 查询一段网页会话。打开直达链接时，即使这段会话尚未出现在侧边栏里，也可以取得它的标题、归档状态和模型设置。

```tsx twoslash
import { useSession, useSessionReplacement } from '@chatluna/chat-ui/client'

export function useCurrentSession(id: string) {
  const replacement = useSessionReplacement(id)
  return useSession(replacement ?? id)
}
```

重试或重置操作可能产生新的会话 ID。`useSessionReplacement(id)` 为仍在查看旧会话的组件返回新的 ID，尚未发生替换时结果为空。

只需要在侧边栏展示归档数量时，使用 `useArchivedCount()`。`usePinnedSessionDetails(pinned, sessions)` 会将当前列表缺少的置顶会话 ID 分批交给[批量查询接口](./http-sessions#lookup)，每批最多 50 个。

## useConversation() {#conversation}

读取一段网页会话，订阅[已提交的消息和正在生成的回复](./http-streams)。`sessionId` 可以从会话列表或[聊天插槽](#slots)的组件参数中取得。

**类型**

```ts twoslash
import type { ConversationState } from '@chatluna/chat-ui/client'
declare namespace ChatUi {
// ---cut---
function useConversation(
  sessionId: string,
  options?: { aroundMessageId?: string }
): ConversationState
// ---cut-after---
}
```

**返回值**

- `turns` 是按回合整理的只读数组，包括等待写入历史的输入、已提交的消息和正在生成的回复。`empty` 在加载结束且没有回合时为 `true`。`pendingId` 是最后一条待处理输入的 ID。
- `anchors` 为有用户输入的回合提供导航信息。每一项包含回合 `id`、从 1 开始的序号 `index`、提问摘要 `prompt`、回答摘要 `reply` 和运行状态 `running`。独立的后台回复可以出现在 `turns` 中，导航列表会跳过这些回复。
- `running` 表示当前回合是否仍在执行。`runningSince` 是可选的开始时间。判断是否显示「停止」按钮时使用 `running`。
- `loadOlder` 用于加载更早的一页，没有上一页时为 `undefined`。`loadingOlder` 表示是否正在加载上一页。
- `loading` 和 `error` 描述历史查询的状态。查询失败后可以调用 `retryLoad?.()`。`turnError` 表示最近一轮的执行错误。

指定 `aroundMessageId` 时，如果本地列表中没有这条消息，客户端会[按消息 ID 查询](./http-messages#list)。要直接读取已提交的消息，请使用 [`messagesQuery()`](#cache)。

### projectTurns() {#project-turns}

将一组消息整理成回合。例如，一个只显示已保存内容的导出面板可以这样读取历史记录。

```tsx twoslash
import { messagesQuery, projectTurns } from '@chatluna/chat-ui/client'
import { useQuery } from '@tanstack/react-query'

export function useSavedTurns(sessionId: string) {
  return useQuery({
    ...messagesQuery(sessionId),
    select: page => projectTurns(page.messages)
  })
}
```

显示实时回复时，直接使用 `useConversation(sessionId).turns`。每次收到新的文字时，客户端只需要更新正在生成的那一轮。

### turnSummary() {#turn-summary}

`turnSummary(turn)` 返回回合摘要。回合结束后，`copy` 包含可复制的回答正文，`preview` 提供第一段有效文字的简短预览。两者都会跳过推理和工具调用。交互式组件使用初始状态对应的文字。回合仍在生成时，这两个字段都是空字符串。

## useStartConversation() {#start}

返回一个用于[创建会话](./http-sessions#create)并发送第一条消息的操作。

```tsx twoslash
import { useStartConversation } from '@chatluna/chat-ui/client'
// ---cut---
const start = useStartConversation()

function startChat() {
  return start.mutateAsync({
    engine: 'typeset',
    content: [{ type: 'text', text: '周六 19:30,我们在观测室集合。' }]
  })
}
```

上例使用了[中文排版引擎](/guide/extend/agent-runtime#first-reply)。`await startChat()` 返回 `{ id, outcome }`，分别表示新会话的 ID 和消息提交结果。创建会话失败时，`mutateAsync()` 会抛出错误。如果会话已经创建，但第一条消息发送失败，调用方仍能拿到 `id`，此时 `outcome` 为 `'failed'`。

## useChatActions() {#actions}

返回一组操作，用于向已有的会话发送消息、取消回复或修改设置。第二个参数表示当前是否正在生成回复，默认为 `false`。它影响新提交的消息在客户端显示的排队状态。

```tsx twoslash
import { useChatActions } from '@chatluna/chat-ui/client'
declare const sessionId: string
declare const running: boolean
// ---cut---
const { send, sending, fork, rename } = useChatActions(sessionId, running)
```

- `send(content)` 接受文本块和文件块组成的数组。包含文件时自动使用表单提交。`sending` 表示提交请求仍在进行中。
- `fork.mutateAsync(boundary)` [分叉当前会话](./http-sessions#fork)。新会话的标识在返回值的 `sessionId` 中。省略 `boundary` 时从日志末尾分叉。
- `rename.mutate({ id, title })` 修改指定会话的标题。`archive`、`unarchive` 和 `remove` 分别用于归档、恢复和删除指定会话。
- `cancel`、`retry` 和 `compact` 分别用于停止回复、重新生成和压缩上下文。`setModel`、`setPreset`、`setReasoning`、`setMachine` 和 `setPermission` 用于修改[会话选项](./http-sessions#options)。

**消息类型**

```ts twoslash
type UserContent = { type: 'text'; text: string } | { type: 'file'; file: File }
type SendOutcome = 'sent' | 'discarded' | 'failed'
```

`send()` 返回 `Promise<SendOutcome>`。`'sent'` 表示提交成功，回复可能仍在生成。服务器返回 `cancelled` 或 `discarded` 时得到 `'discarded'`，请求失败时得到 `'failed'`。

## 交互式回复 {#markup}

网页聊天会将助手回复中的 `ui` 代码块渲染为交互式组件。以[观星活动预算](/manual/usage/chat#interactive-replies)为例，下面这段 Markdown 显示了一个滑块和随人数变化的人均费用。

````md
```ui
<State people={12} />
<Card title="观星活动预算">
  <Metric label="每人应付" value="{{fixed(360 / people, 2)}} 元" />
  <Slider bind="people" label="参加人数" min={4} max={24} />
  <Button prompt="按 {{people}} 人列出器材清单">按当前人数列出器材清单</Button>
</Card>
```
````

`<State>` 为当前代码块声明初始值。拖动滑块时，`bind="people"` 会更新 `people`，`<Metric>` 随即显示新的金额。点击按钮时，客户端才会将 `prompt` 中的表达式替换为当前值，并向会话发送一条消息。

### splitMarkdownAndUi() {#split-markdown-and-ui}

从 [`@chatluna/chat/markup`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/markup/index.ts) 导入。这个函数按出现顺序将回答拆分成 Markdown 和 `ui` 片段。`chatluna-ui` 也是有效的代码块标记。

```ts twoslash
declare const answer: string
// ---cut---
import { parseUiDocument, splitMarkdownAndUi } from '@chatluna/chat/markup'

for (const part of splitMarkdownAndUi(answer)) {
  if (part.kind !== 'ui') continue
  const doc = parseUiDocument(part.content)
  console.log(doc.initialState) // { people: 12 }
}
```

`part.content` 是围栏内的正文。`part.closed` 表示是否已经收到结束标记。`parseUiDocument()` 返回组件树 `nodes`、初始状态 `initialState` 和未被接受的标签名 `blockedTags`。

处理流式输出时，可以为每个文本块创建一个 `UiFenceReader`，每次调用 `reader.read(text)` 时传入**截至目前的完整文本**。读到 `ui` 片段后，可以用 `UiDocumentReader` 以相同方式增量解析片段内容。

### degradeUiBlocksForText() {#degrade-ui-blocks-for-text}

将整段回复中的 `ui` 代码块转换为文字，保留其余 Markdown。只转换单个代码块的正文时，使用 `renderUiText(content)`。两个函数都从 `@chatluna/chat/markup` 导入。

转换时使用代码块中的初始值，省略按钮。例如，即使用户已经把滑块拖到了 15，上例复制出来的人均费用仍是 30.00 元。详见[交互式回复的投递过程](/architecture/delivery#interactive-replies)。

## useSendText() {#send-text}

在当前网页会话中发送纯文本。例如，可以为[交互式回复](/manual/usage/chat#interactive-replies)提供一个追问按钮。

```tsx twoslash
import { useSendText } from '@chatluna/chat-ui/client'

export function FollowUp({ sessionId }: { sessionId: string }) {
  const send = useSendText(sessionId)
  if (!send) return null
  return <button onClick={() => send('列出器材清单')}>列出器材清单</button>
}
```

`useSendText()` 只在会话已加载、来源为 `web` 且尚未归档时返回发送函数。调用时会再次检查会话状态。例如，按钮显示后会话被归档，发送函数会返回 `'discarded'`。

## useEngineCapabilities() {#capabilities}

读取[引擎](./http-models#engines)最终采用的[运行时能力](./agent-runtime#capabilities)。例如，`capabilities.fork === 'unsupported'` 时可以隐藏分叉按钮。引擎 ID 未指定或尚未查到时，返回内置 `loop` 运行时的默认能力。

```ts twoslash
import type { RuntimeCapabilities } from '@chatluna/chat-ui/client'
declare namespace ChatUi {
// ---cut---
function useEngineCapabilities(engineId: string | undefined): RuntimeCapabilities
// ---cut-after---
}
```

- `useEngines()` 读取引擎和可用预设。
- `useModels()` 按提供商列出模型。`useDefaultModel()` 返回同一份查询结果中的默认模型。
- `useMachines()` 返回工作区机器列表和默认机器名。

## useChatPanel() {#panel}

在网页聊天内部取得[详情面板](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/ui/client/panel.ts)的控制对象。在聊天页面之外调用时返回 `undefined`。

```ts twoslash
import type { ChatPanelTabRequest } from '@chatluna/chat-ui/client'
declare namespace ChatUi {
// ---cut---
function useChatPanel(): ChatPanelHandle | undefined

interface ChatPanelHandle {
  readonly open: boolean
  readonly fullView: boolean
  setOpen(open: boolean): void
  setFullView(fullView: boolean): void
  openSlotTab(slotId: string): void
  openTab(tab: ChatPanelTabRequest): void
  closeTab(id: string): void
}
// ---cut-after---
}
```

`openSlotTab('observatory')` 打开注册在 `chat.right.tab` 上的「观测室」。要临时打开一个文件或一份报告，可以调用 `openTab({ id, title, render })`。再次使用同一个 `id` 会更新并选中已有的标签页。切换会话时，临时标签页会关闭。

临时标签页可以提供 `beforeClose(confirmClose)`。返回 `false` 可以暂缓关闭，例如，等用户保存修改后再调用 `confirmClose()`。

## 聊天插槽 {#slots}

使用 [`ctx.slots.register()`](./slots#register) 注册组件。组件能读取的参数取决于插槽的位置。

- `chat.header.actions` 和 `chat.header.utilities` 在对话标题旁和标题栏右侧显示操作按钮。组件接收 `sessionId`。
- `chat.right.tab` 向详情面板添加标签页。`label` 提供标题，`icon` 指定图标。设置 `keepMounted: true` 后，切到其他标签页时会保留已挂载的组件。
- `chat.input.left`、`chat.input.right` 和 `chat.input.dock` 分别位于输入框工具栏的两侧和输入区域上方。组件接收 `ComposerOwner`。在新对话中，第一条消息发送前 `sessionId` 可以为 `undefined`。
- `chat.tool` 按工具名称注册渲染组件，接收 `sessionId` 和 `call`。`chat.node` 按插件名注册，接收 `sessionId` 和 `message`。
- [`chat.markdown.code`](/guide/extend/slots#markdown-code) 按代码块的语言注册渲染组件。组件接收 `CodeRendererProps`，其中 `code` 是源码，`lang` 是代码块标注的语言。
- `chat.assistant.actions` 和 `chat.turn.tail` 分别在回复操作栏和回合末尾插入组件，都可以读取 `sessionId` 和 `turn`。

## 会话缓存 {#cache}

`messagesQuery(sessionId)` 返回当前会话的消息查询选项。聊天记录和输入框的用量指示器通过这个查询共享已加载的消息。最后一个订阅者离开后，查询缓存默认保留 60 秒。

查询结果的 `data.messages` 是当前已经加载的消息。`data.length` 是包含隐藏条目在内的日志长度。例如，长度为 43 时，最后一个条目的序号是 42，可以从 [`events?since=42`](./http-streams#events) 继续订阅。`data.nextCursor` 用于读取更早的一页。`data.usageSummary` 提供会话用量摘要。

:::info 消息缓存
以下函数用于更新[网页聊天的本地缓存](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/ui/client/message-cache.ts)。
:::

- `trimSessionMessagesCache(client, sessionId, maxTurns?, maxMessages?)` 裁剪浏览器中的历史消息，默认最多保留最近 50 轮、150 条消息。离开会话时，`useConversation()` 会自动执行这一步。较早的内容仍可通过 `loadOlder()` 读取。
- `evictSessionCache(client, id)` 清除该会话的消息、待处理输入和旁路提问缓存，并通知已注册的监听器。`client` 是当前的 `QueryClient`。
- `onSessionEvict(listener)` 注册清理回调，监听器接收 `(sessionId, client)`，注册函数返回注销函数。适合回收与会话关联的临时资源。
