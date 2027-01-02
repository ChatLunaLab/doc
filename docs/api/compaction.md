# 上下文压缩 {#compaction}

:::info 参考
`ctx.chatluna.compaction` 由 [`@chatluna/compaction`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/compaction/core/src/types.ts) 提供。

- [上下文压缩](/architecture/compaction)
:::

压缩接口由 `@chatluna/compaction` 声明。实例加载压缩实现后，插件才能通过 `ctx.chatluna.compaction` 发起压缩。

## ctx.chatluna.compaction.measure() {#measure}

测量 Agent 或会话当前的上下文用量。`pending` 接受尚未写入历史的消息，只计入本次测量。

**类型**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { ChatMessage } from '@chatluna/message'
import type { Session } from '@chatluna/session'
interface Compaction {
// ---cut---
measure(agentOrSession: Agent | Session, pending?: readonly ChatMessage[]): MeasureResult

// ---cut-start---
}
// ---cut-end---
interface MeasureResult {
  tokens: number
  authority: 'reported' | 'estimated'
}
```

`reported` 表示使用模型上次报告的实际输入量作为基数，再估算新增消息的用量。没有可用的基数时，`estimated` 表示整份请求的用量来自估算。

## ctx.chatluna.compaction.run() {#run}

执行一次压缩。`reason` 指定触发来源，`keep` 指定保留量。成功写入压缩边界时返回 `CutEntry`，未产生新边界时返回 `undefined`。

**类型**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { CompactOptions } from '@chatluna/compaction'
import type { CutEntry } from '@chatluna/session'
interface Compaction {
// ---cut---
run(agent: Agent, options: CompactOptions): Promise<CutEntry | undefined>
// ---cut-after---
}
```

默认使用 `agent.exclusive()`。从当前 Agent 自己的回合中调用时应传入 `exclusive: false`，并在 `signal` 中传入本轮的取消信号，避免等待自身完成。

传入 `background: true` 时，默认实现读取快照、异步生成摘要，在 Agent 空闲时提交压缩边界。此时使用独立的取消信号，忽略 `exclusive` 和 `signal`。同一个 Agent 同时发起的后台压缩共用一次执行。可以用 `ctx.chatluna.compaction.hasActiveJob?.(agent)` 查询后台任务是否正在运行。

**示例**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type {} from '@chatluna/compaction'
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
declare const agent: Agent
declare const ctx: Context
// ---cut---
const cut = await ctx.chatluna.compaction.run(agent, { reason: 'manual' })
//    ^?
if (cut) ctx.std.logger.debug('cut at %d', cut.n)
```

## ctx.chatluna.compaction.summarize() {#summarize}

为指定消息生成摘要文本并返回可用的用量统计。需要将摘要提交到会话时使用 `run()`。

**类型**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { Usage } from '@chatluna/ai'
import type { SummarizeOptions } from '@chatluna/compaction'
import type { ChatMessage } from '@chatluna/message'
interface Compaction {
// ---cut---
summarize(
  agent: Agent,
  messages: readonly ChatMessage[],
  options?: SummarizeOptions
): Promise<{ text: string; usage?: Usage; truncated?: boolean }>
// ---cut-after---
}
```

`truncated` 为 `true` 时，传给摘要模型的内容经过了截断。

## triggerAt() {#trigger-at}

从 `@chatluna/compaction` 导入。`compactionOf()` 读取当前会话的压缩设置，`triggerAt()` 根据上下文窗口计算实际触发长度。两者都以 token 为单位描述长度。

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { CompactionConfig } from '@chatluna/compaction'
import type { Context } from 'cordis'
declare namespace Compaction {
// ---cut---
function compactionOf(ctx: Context, agent?: Agent): CompactionConfig
function triggerAt(config: CompactionConfig, window: number): number
// ---cut-after---
}
```

**示例**

```ts twoslash
import { compactionSchema, triggerAt } from '@chatluna/compaction'

const config = compactionSchema().parse({})
triggerAt(config, 128_000) // 112000
triggerAt(config, 8_000)   // 7600
```

**参考**　[触发条件](/architecture/compaction#triggers)

## ctx.chatluna.compaction.use() {#use}

注册压缩步骤。回调接收压缩计划、`next` 和上下文。调用并等待 `next()` 可以在后续步骤前后处理同一份计划。

**类型**

```ts twoslash
import type { CompactionStep } from '@chatluna/compaction'
import type { Disposable } from 'cordis'
interface Compaction {
// ---cut---
use(
  step: CompactionStep,
  options?: { name?: string; order?: number }
): Disposable
// ---cut-after---
}
```
