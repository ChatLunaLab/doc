# 调用追踪 {#trace}

:::info 参考
`ctx.trace` 由 [`@chatluna/trace`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/trace/core/src/index.ts) 提供。

- [调用追踪](/architecture/traces)
:::

一次追踪由多个 `Span` 组成。相同的 `traceId` 标识同一次追踪，`parentId` 指向直接上级。

## ctx.trace.current() {#current}

读取给定上下文关联的 Span。缺少关联时返回 `undefined`。

**类型**

```ts
current(ctx: Context): Span | undefined
```

## ctx.trace.span() {#span}

创建一个计时区间。`name` 必填，`kind` 默认是 `span`。`span.bind(ctx)` 返回绑定该区间的上下文，通过它创建的区间会继承父子关系。

**类型**

```ts
span(ctx: Context, input: SpanInput): Span
```

**示例**

```ts
const span = ctx.trace.span(ctx, { name: 'render' })
try {
  const prompt = await ctx.prompt.render()
  span.set('sections', prompt.sectionNames.length)
} finally {
  span.end()
}
```

## ctx.trace.savePayload() {#save-payload}

写入或读取提供商请求尝试记录。`savePayload()` 返回是否保存成功，`getPayload()` 在没有记录时返回 `undefined`。

**类型**

```ts
savePayload(
  spanId: string,
  traceId: string,
  payload: readonly ProviderExchangeAttempt[]
): Promise<boolean>
getPayload(
  spanId: string
): Promise<readonly ProviderExchangeAttempt[] | undefined>
```
