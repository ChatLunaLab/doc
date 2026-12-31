# 流式响应 {#streaming}

对话模型的 `call()` 返回 `AsyncIterable<ChatPart>`。其中 `index` 标识一个内容块，`delta` 表示该块新到达的内容，`finish` 表示本次请求结束。

## 内容块的生命周期 {#blocks}

下面的数组表示一段只包含一个文本块的响应。每个元素对应一次迭代得到的值。

```ts twoslash
import type { ChatPart } from '@chatluna/ai'
// ---cut---
const parts: ChatPart[] = [
  { type: 'start', warnings: [] },
  { type: 'block-start', index: 0, kind: 'text' },
  { type: 'text', index: 0, delta: '早上' },
  { type: 'text', index: 0, delta: '好' },
  { type: 'block-end', index: 0, block: { type: 'text', text: '早上好' } },
  { type: 'finish', reason: { kind: 'stop' } }
]
```

`delta` 用于增量展示，`block-end` 中的 `block.text` 保存整个文本块。两者是同一份正文的不同表示，重复累计会导致结果重复。

推理和工具输入分别有 `reasoning` 和 `tool-input` 增量。对多个交错生成的内容块，消费者按 `index` 分别累计。工具调用还需要 `toolCallId`，供之后的工具结果引用。两种 ID 的作用范围不同。

## 响应校验 {#guard}

```mermaid
sequenceDiagram
  participant P as 提供商
  participant G as guardStream
  participant C as 消费者
  P->>G: block-end
  G->>C: block-end
  P->>G: finish
  G->>G: 暂存结束事件
  P->>G: usage
  G->>C: usage
  P->>G: 迭代结束
  G->>C: finish
```

运行时的 `guardStream()` 跟踪尚未闭合的内容块，并暂存收到的 `finish`。部分上游会在结束事件后才返回用量。暂存结束事件让运行时可以先交出尾部的 `usage`，再交出唯一的结束事件。

完全没有分片的响应会得到 `EMPTY_RESPONSE`。流中已有分片却缺少 `finish`、出现两次 `finish`，或者在 `finish` 后继续输出正文，都属于协议错误。正常结束时还要检查内容块是否闭合。上游在块中途报错或被取消时，运行时保留原始失败原因。

## 流式超时 {#timeouts}

流式请求可以分别限制首个有效分片的等待时间、后续分片间的空闲时间和整个请求的截止时间。`text`、`reasoning`、`tool-input`、`block-end` 和 `finish` 会更新进度。仅有连接建立、元数据或 `start` 信号不能说明正文还在生成。

调用者通过 `AbortSignal` 取消请求后，运行时将结果标为 `aborted`。对消费到一半就结束的异步迭代，清理逻辑还要解除计时器并结束上游迭代，避免请求继续占用资源。

## 响应聚合 {#step}

Agent 的 `readStream()` 同时处理增量、完整步骤和结束原因。增量用于更新草稿和[流式投递](./delivery#updates)，完整步骤用于提取工具调用。即使文本块已经结束，最终原因仍可能是 `max-tokens`。依赖完整文本的插件还应检查结束原因，详见[流式读取文字](/guide/extend/models#streaming)。

源码见[分片类型](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/core/src/part.ts)、[响应校验](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ai/runtime/src/guards.ts)和[Agent 请求处理](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/loop/request.ts)。
