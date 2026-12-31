# 模型请求重建 {#reconstruction}

`ReadonlySession.request(n)` 根据日志中第 `n` 个位置对应的提示词快照和历史消息，重建 ChatLuna 的 `ChatRequest`。使用此接口可以查看某次生成实际采用的系统指令、模型配置、工具声明和消息列表。整个过程只读取日志及其引用的内容。

## 定位提示词快照 {#prompt}

Agent 在请求即将发出时调用 `recordEpoch()`。系统指令、工具列表、模型或压缩边界变化时，它会记录新的 `prompt` 标记。后续步骤可以沿用这份快照，因此日志里的每一条助手消息未必都紧邻一个 `prompt` 标记。

假设一段会话包含两个回合。第二次请求更换了系统指令，并移除了搜索工具。

```text
n   kind      内容
0   message   user: q1
1   mark      prompt: SYS，提供 search
2   message   assistant: a1
3   message   user: q2
4   mark      prompt: SYS2
5   message   assistant: a2
```

```ts twoslash
import type { Session } from '@chatluna/session'
declare const session: Session
// ---cut---
const first = await session.request(2)
console.log(first.system)          // SYS
console.log(first.messages.length) // 1

const second = await session.request(5)
console.log(second.system)          // SYS2
console.log(second.messages.length) // 3
```

`requestAt()` 先读取目标条目，再向前查找最近的 `prompt`。如果目标不存在，或此前没有可用的快照，就抛出 `SessionError`。直接使用当前预设会把后来修改过的系统指令带入旧请求。

## 消息的截止位置 {#cutoff}

第 5 项是模型对第二次请求的回答。重建这个请求时，要包含 `q1`、`a1` 和 `q2`，同时排除 `a2`。因此读取历史时采用以下右开边界。

```ts twoslash
import type { SessionEntry } from '@chatluna/session'
declare const target: SessionEntry
declare const atN: number
// ---cut---
const cutoff = target.kind === 'message' && target.message.role === 'assistant'
  ? atN
  : atN + 1
```

`messagesAt()` 只查找截止位置之前的 [`cut`](./compaction#cut)。第 6 项发生的压缩不会影响第 5 项的请求重建，即使当前内存窗口已不包含当时的原文。

## 还原请求 {#request}

```mermaid
flowchart TD
  A[目标条目 n] --> B[查找最近的 prompt]
  A --> C[计算历史截止位置]
  B --> D[解析配置和内容引用]
  C --> E[定位当时生效的 cut]
  E --> F[读取摘要及有效消息]
  D --> G[构造 ChatRequest]
  F --> G
```

`requestFromPrompt()` 将前置消息 `prelude` 放在历史之前，复制当时的模型配置，并解析系统指令和工具定义引用。对于包含[预设附件](./prompts#media)的快照，前置消息保留了文字和文件块的顺序。若文件块保存的是引用，重新读取内容时还需要对应的文件。

实际的 HTTP 请求还可能经过提供商 SDK 的格式转换。如果需要核对上游收到的协议字段，应查看[该次请求保存的交换记录](./traces#requests)。

相关源码见[只读视图](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/session/core/src/readonly.ts)、[请求构造](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/session/core/src/entry.ts)、[前缀记录](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/loop/request.ts)和[重建测试](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/tests/unit/session-log.test.ts)。
