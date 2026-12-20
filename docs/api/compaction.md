# 上下文压缩 {#compaction}

:::info 参考
`ctx.compaction` 由 [`@chatluna/compaction`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/compaction/core/src/types.ts) 提供。

- [上下文压缩](/architecture/compaction)
:::

压缩接口由 `@chatluna/compaction` 声明。实例加载压缩实现后，插件才能通过 `ctx.compaction` 发起压缩。

## ctx.compaction.measure() {#measure}

估算 Agent 或会话当前的上下文用量。

**类型**

```ts
measure(agentOrSession: Agent | Session): MeasureResult
```

## ctx.compaction.run() {#run}

执行一次压缩。`reason` 指定触发来源，`keep` 指定保留量。成功写入压缩边界时返回 `CutEntry`，未产生新边界时返回 `undefined`。

**类型**

```ts
run(agent: Agent, options: CompactOptions): Promise<CutEntry | undefined>
```

默认使用 `agent.exclusive()`。只有调用点已经位于该 Agent 的回合执行链中时，才应关闭独占调度。

**示例**

```ts
const cut = await ctx.compaction.run(agent, { reason: 'manual' })
if (cut) ctx.logger.debug('cut at %d', cut.n)
```

## ctx.compaction.summarize() {#summarize}

为指定消息生成摘要文本并返回可用的用量统计。需要将摘要提交到会话时使用 `run()`。

**类型**

```ts
summarize(
  agent: Agent,
  messages: readonly ChatMessage[],
  options?: SummarizeOptions
): Promise<{ text: string; usage?: Usage }>
```

## ctx.compaction.use() {#use}

注册压缩步骤。回调接收压缩计划、`next` 和上下文。调用并等待 `next()` 可以在后续步骤前后处理同一份计划。

**类型**

```ts
use(
  step: CompactionStep,
  options?: { name?: string; order?: number }
): Disposable
```
