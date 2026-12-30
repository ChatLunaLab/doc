# 调用追踪 {#trace}

:::info 参考
`ctx.trace` 由 [`@chatluna/trace`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/trace/core/src/index.ts) 提供。

- [调用追踪](/architecture/traces)
- [追踪事件](./runtime-events#trace)
- [回放事件](./plugin-events#replay)
:::

一次追踪由多个 `Span` 组成。相同的 `traceId` 标识同一次追踪，`parentId` 指向直接上级。

## ctx.trace.current() {#current}

读取给定上下文关联的 Span。缺少关联时返回 `undefined`。

**类型**

```ts twoslash
import type { Span } from '@chatluna/trace'
import type { Context } from 'cordis'
interface TraceService {
// ---cut---
current(ctx: Context): Span | undefined
// ---cut-after---
}
```

## ctx.trace.span() {#span}

创建一个计时区间。`name` 必填，`kind` 默认是 `span`。`span.bind(ctx)` 返回绑定该区间的上下文，通过它创建的区间会继承父子关系。

**类型**

```ts twoslash
import type { Span, SpanInput } from '@chatluna/trace'
import type { Context } from 'cordis'
interface TraceService {
// ---cut---
span(ctx: Context, input: SpanInput): Span
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/prompt'
import type {} from '@chatluna/trace'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const span = ctx.trace.span(ctx, { name: 'render' })
try {
  const prompt = await ctx.chatluna.prompt.render()
  span.set('sections', prompt.sectionNames.length)
} finally {
  span.end()
}
```

## ctx.trace.savePayload() {#save-payload}

写入或读取提供商请求尝试记录。`savePayload()` 返回是否保存成功，`getPayload()` 在没有记录时返回 `undefined`。

**类型**

```ts twoslash
import type { ProviderExchangeAttempt } from '@chatluna/ai'
interface TraceService {
// ---cut---
savePayload(
  spanId: string,
  traceId: string,
  payload: readonly ProviderExchangeAttempt[]
): Promise<boolean>
getPayload(
  spanId: string
): Promise<readonly ProviderExchangeAttempt[] | undefined>
// ---cut-after---
}
```

## spansOfTrace() {#spans-of-trace}

从 `@chatluna/trace` 导入此函数，按追踪 ID 读取已保存的 Span。一次可以传入一个 ID 或一组 ID。没有可用的数据库时返回空数组。

```ts twoslash
import type { TraceSpanRow } from '@chatluna/trace'
import type { Context } from 'cordis'
declare namespace Trace {
// ---cut---
function spansOfTrace(
  ctx: Context,
  traceId: string | string[],
  limit?: number
): Promise<TraceSpanRow[]>
// ---cut-after---
}
```

[查询上限](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/trace/core/src/database.ts#L236)由第三个参数 `limit` 指定，默认值为 `2000`。多个 ID 共用这一次查询的条数上限。
