# 网页聊天客户端 {#chat-ui}

:::info 参考
网页聊天的 React Hook、插槽类型和消息处理函数从 [`@chatluna/chat-ui/client`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/chat/ui/client/exports.ts) 导出。会话列表和消息记录使用 TanStack Query 管理。

- [指南 · 聊天详情面板](/guide/extend/slots#chat-panel)
- [会话接口](./http-sessions)
- [聊天插槽声明](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/chat/ui/client/slots.ts)
- [会话组件的实现](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/chat/ui/client/conversation.ts)
:::

## useSessions() {#sessions}

分页查询未归档的网页会话。要读取已归档的会话，使用 `useArchivedSessions()`。两个函数返回的 `data` 都是已加载各页的会话列表。

```tsx twoslash
import { useSessions } from '@chatluna/chat-ui/client'
// ---cut---
const { data: sessions, hasNextPage, isFetchingNextPage, fetchNextPage } = useSessions()
```

`hasNextPage` 为 `true` 时可以调用 `fetchNextPage()`。在滚动列表中使用时，先检查 `isFetchingNextPage`，以免同一页被反复请求。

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

- `messages` 是已加载的历史消息。指定 `aroundMessageId` 时，如果本地列表中没有这条消息，客户端会[按消息 ID 查询](./http-messages#list)。
- `loadOlder` 用于加载更早的一页。没有上一页时为 `undefined`。`loadingOlder` 表示是否正在加载上一页。
- `pending` 包含已提交、仍在等待写入历史的输入。`draft` 包含正在生成的回复和工具进度。
- `loading` 和 `error` 描述历史查询的状态。`turnError` 表示最近一轮在生成回复前出错。
- `runningSince` 是当前回合开始的时间，空闲时为 `undefined`。

### projectTurns() {#project-turns}

按回合整理消息。一次回复中可能包含多次模型请求和工具调用，因此消息数通常多于回合数。

```tsx twoslash
import { projectTurns, useConversation } from '@chatluna/chat-ui/client'

export function useTurns(sessionId: string) {
  const { messages, pending, draft, runningSince } = useConversation(sessionId)
  return projectTurns(messages, { pending, draft, running: runningSince !== undefined })
}
```

长对话中，历史消息的变化频率通常低于流式输出。可以先用 `projectHistoryTurns(messages, pending)` 整理历史，缓存结果，再用 `overlayLiveDraft(history, { draft, running })` 合并实时内容。这样每次收到新的文字时，就可以复用已整理的历史。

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

在网页聊天内部取得[详情面板](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/chat/ui/client/panel.ts)的控制对象。在聊天页面之外调用时返回 `undefined`。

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
- `chat.assistant.actions` 和 `chat.turn.tail` 分别在回复操作栏和回合末尾插入组件，都可以读取 `sessionId` 和 `turn`。

## 会话缓存 {#cache}

`messagesQuery(sessionId)` 返回当前会话的消息查询选项。聊天记录和输入框的用量指示器通过这个查询共享已加载的消息。

:::info 消息缓存
以下函数用于更新[网页聊天的本地缓存](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/chat/ui/client/message-cache.ts)。
:::

- `trimSessionMessagesCache(client, sessionId, maxTurns?, maxMessages?)` 裁剪浏览器中的历史消息，默认最多保留最近 50 轮、150 条消息。离开会话时，`useConversation()` 会自动执行这一步。较早的内容仍可通过 `loadOlder()` 读取。
- `evictSessionCache(client, id)` 清除该会话的消息、待处理输入和旁路提问缓存，并通知已注册的监听器。`client` 是当前的 `QueryClient`。
- `onSessionEvict(listener)` 注册清理回调，参数为会话 ID，返回注销函数。适合回收与会话关联的临时资源。
