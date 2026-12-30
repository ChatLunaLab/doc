# 模型消息 {#message}

:::info 参考
`ChatMessage` 是 ChatLuna 保存模型输入和输出的消息类型。平台侧使用 Satori 消息元素。两种表示之间的转换见以下文档。

- [Satori 标准元素](https://satori.chat/zh-CN/protocol/elements.html)
- [消息转换器](./transform)
- [消息转换](./transform)
- [会话日志](./session)
:::

`@chatluna/message` 导出的 `ChatMessage` 同时提供消息类型和构造方法。`content` 按顺序保存内容块。构造方法可以将普通字符串转换为文本块。

## ChatMessage.user() {#user}

构造用户消息。默认来源为 `{ kind: 'user' }`。省略 `id` 时自动分配消息 ID。

```ts twoslash
import { ChatMessage } from '@chatluna/message'

const message = ChatMessage.user('请翻译这句话。')
console.log(message.role) // 'user'
console.log(message.content[0].type) // 'text'
```

## ChatMessage.assistant() {#assistant}

构造助手消息。模型生成的消息使用 `provider` 和 `model` 记录提供商及模型。由插件生成时，传入插件来源 `source`。

## ChatMessage.tool() {#tool}

构造工具结果消息。`toolCallId` 应与模型请求中的调用 ID 一致，`toolName` 是被调用的工具名。

```ts twoslash
import type { ToolOutput } from '@chatluna/ai'
import type { ChatMessage, ChatMessageMeta } from '@chatluna/message'
import type { CallId, MessageId } from '@chatluna/symbol'
interface ChatMessageFactory {
// ---cut---
tool(toolCallId: CallId, toolName: string, output: ToolOutput, options?: {
  ends?: true
  meta?: ChatMessageMeta
  id?: MessageId
}): ChatMessage
// ---cut-after---
}
```

## 消息字段 {#fields}

- `id` 标识该消息，`role` 为 `user`、`assistant`、`system` 或 `tool`。
- `content` 是只读的 `ChatBlock` 数组，支持文本、文件、工具调用和工具结果等内容。
- `source` 记录来源。`meta` 提供可选的附加信息，`sections` 保留提示词区块信息。
