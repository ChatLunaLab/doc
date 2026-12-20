# 工具服务 {#tools}

:::info 参考
`ctx.tools` 由 [`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/tool/core/src/service.ts) 提供。

- [工具开发](/guide/extend/tools)
- [工具返回值](/guide/extend/tool-results)
- [工具授权事件](./runtime-events#tool)
:::

工具服务管理模型可以调用的函数。插件使用 `defineTool()` 描述工具，通过 `ctx.tools.define()` 将其注册到当前作用域。

## ctx.tools.define() {#define}

注册工具并返回注销函数。`name` 是模型使用的名称，`description` 说明用途，`args` 校验输入，`run` 只接收通过校验的参数。

**类型**

```ts
define<A>(definition: ToolDefinition<A>): Disposable
```

**示例**

```ts
import { defineTool } from '@chatluna/tool'
import { Schema } from '@chatluna/schema'

const count = defineTool({
  name: 'count_chars',
  description: '统计文本中的 Unicode 码点数。',
  args: Schema.args({ text: Schema.string() }),
  traits: { effect: 'read', parallel: true },
  run({ text }) {
    return { length: Array.from(text).length }
  }
})

ctx.tools.define(count)
```

## ctx.tools.list() {#list}

`list()` 返回工具定义。`catalog()` 同时保留注册来源等元数据。在 Agent 作用域内注册的工具需要在对应的作用域中查询。

**类型**

```ts
list(agent?: object | undefined): ToolDefinition[]
catalog(agent?: object | undefined): readonly ToolCatalogEntry[]
```

## ctx.tools.filter() {#filter}

`filter()` 限定候选工具。`available()` 注册可用性检查。`unavailable()` 返回工具名到不可用原因的映射。

**类型**

```ts
filter(layer: ToolFilter, agent?: object): Disposable
available(rule: ToolAvailabilityRule): Disposable
unavailable(
  agent?: object | undefined,
  caps?: ChatCaps
): ReadonlyMap<string, string>
```

**示例**

```ts
ctx.tools.filter({ include: ['count_chars'] }, agent)
```

## ctx.tools.traitsOf() {#traits-of}

根据工具名和参数计算执行特性。`parallel` 表示是否允许并行执行，`effect` 描述操作的副作用。

**类型**

```ts
traitsOf(
  name: string,
  args?: JsonValue,
  agent?: object | undefined
): Required<Pick<ToolTraits, 'parallel' | 'effect'>> & ToolTraits
```

## ctx.tools.use() {#use}

`use()` 注册执行中间件，`order` 指定顺序。`override()` 覆盖模型读取的工具描述。

**类型**

```ts
use(middleware: ToolMiddleware, options?: { order?: number }): Disposable
override(name: string, description: string): Disposable
```

## ctx.tools.execute() {#execute}

执行工具并返回带有 `name`、`callId` 的结果记录。检查 `ok` 后再读取 `value` 或 `error`。

**类型**

```ts
execute(input: ToolExecutionInput): Promise<ToolResultRecord>
```

`args` 中缺少必填字段时返回 `INVALID_ARGS`。返回值不符合 `result` 构型时返回 `OUTPUT_INVALID`，无法编码为 JSON 时返回 `OUTPUT_NOT_JSON`。

**示例**

```ts
const result = await ctx.tools.execute({
  name: 'count_chars',
  args: { text: '你好' }
})
if (result.ok) console.log(result.value) // { length: 2 }
else console.error(result.error.code)
```

## ctx.tools.admit() {#admit}

在开始流式执行前检查调用。拒绝结果包含 `denial`。准入后可用 `recheck()` 在实际执行前再次确认。

**类型**

```ts
admit(
  input: ToolExecutionInput & { callId: CallId; signal: AbortSignal }
): Promise<StreamAdmission>
```
