# 工具服务 {#tools}

:::info 参考
`ctx.tools` 由 [`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/tool/core/src/service.ts) 提供。

- [工具开发](/guide/extend/tools)
- [工具返回值](/guide/extend/tool-results)
- [工具授权事件](./runtime-events#tool)
:::

工具服务管理模型可以调用的函数。插件使用 `defineTool()` 描述工具，通过 `ctx.tools.define()` 将其注册到当前作用域。

## ctx.tools.define() {#define}

注册工具并返回注销函数。`name` 是模型使用的名称，`description` 说明用途，`args` 校验输入，`run` 只接收通过校验的参数。

**类型**

```ts twoslash
import type { ToolDefinition } from '@chatluna/tool'
import type { Disposable } from 'cordis'
interface ToolsService {
// ---cut---
define<A>(definition: ToolDefinition<A>): Disposable
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
import { defineTool } from '@chatluna/tool'
import { Schema } from '@chatluna/schema'

const count = defineTool<{ text: string }>({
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

### 执行身份 {#authority}

`traits.authority` 控制授权时如何确定执行人。`permission` 回调返回的 `authority` 可以为某次调用单独指定这个选项。

- `'public'`　按当前路由执行，无需选出一名执行人。权限服务检查当前位置和唤醒者适用的规则。任一检查拒绝就会拒绝本次调用。
- `'user'`　需要绑定用户身份，适用于读取个人数据等操作。无法确定执行人时，可能需要[身份认领](/manual/usage/permission-system#identity-claim)。
- `'privileged'`　按常规工具权限检查。省略 `authority` 时也采用这种方式。是否允许复用同一会话中其他成员的权限，取决于[校验模式](/architecture/permissions#modes)和操作风险。

## ctx.tools.list() {#list}

`list()` 返回工具定义。`catalog()` 同时保留注册来源等元数据。在 Agent 作用域内注册的工具需要在对应的作用域中查询。

**类型**

```ts twoslash
import type { ToolCatalogEntry, ToolDefinition } from '@chatluna/tool'
interface ToolsService {
// ---cut---
list(agent?: object | undefined): ToolDefinition[]
catalog(agent?: object | undefined): readonly ToolCatalogEntry[]
// ---cut-after---
}
```

## ctx.tools.has() {#has}

检查指定作用域中是否注册了工具。要查询当前有无可用性限制，用 `unavailableFor()` 读取原因。实际执行时仍会检查[工具权限](./permissions#authorize)。

```ts twoslash
import type { ChatCaps } from '@chatluna/ai'
interface ToolsService {
// ---cut---
has(name: string, agent?: object): boolean
unavailableFor(name: string, agent?: object, caps?: ChatCaps): string | undefined
// ---cut-after---
}
```

## ctx.tools.batch() {#batch}

把同步回调中多次注册或移除工具引起的 `chatluna/tool-change` 通知按所属作用域合并。返回值为回调的返回值。

```ts twoslash
interface ToolsService {
// ---cut---
batch<T>(fn: () => T): T
// ---cut-after---
}
```

## ctx.tools.filter() {#filter}

`filter()` 限定候选工具。`available()` 注册可用性检查。`unavailable()` 返回工具名到不可用原因的映射。

**类型**

```ts twoslash
import type { ChatCaps } from '@chatluna/ai'
import type { ToolAvailabilityRule, ToolFilter } from '@chatluna/tool'
import type { Disposable } from 'cordis'
interface ToolsService {
// ---cut---
filter(layer: ToolFilter, agent?: object): Disposable
available(rule: ToolAvailabilityRule): Disposable
unavailable(
  agent?: object | undefined,
  caps?: ChatCaps
): ReadonlyMap<string, string>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type {} from '@chatluna/tool'
import type { Context } from 'cordis'
declare const agent: Agent
declare const ctx: Context
// ---cut---
ctx.tools.filter({ include: ['count_chars'] }, agent)
```

## ctx.tools.traitsOf() {#traits-of}

根据工具名和参数计算执行特性。`parallel` 表示是否允许并行执行，`effect` 描述操作的副作用。`authority` 可选 `public`、`user` 或 `privileged`，用于声明[执行身份](/guide/extend/tool-permissions#authority)。

**类型**

```ts twoslash
import type { JsonValue } from '@chatluna/message'
import type { ToolTraits } from '@chatluna/tool'
interface ToolsService {
// ---cut---
traitsOf(
  name: string,
  args?: JsonValue,
  agent?: object | undefined
): Required<Pick<ToolTraits, 'parallel' | 'effect'>> & ToolTraits
// ---cut-after---
}
```

### 调用时限 {#timeouts}

`traits.timeout` 的单位是毫秒。工具通过授权并开始执行后才开始计时。

- `background: false` 或缺少后台服务时，到达 `timeout` 后中止 `call.signal`，调用返回 `TIMEOUT`。省略 `timeout` 时不额外设置计时器。
- 允许转入后台时，`call.timeout` 表示本次前台等待时间。若[移交时间](./background#handoff-after)早于 `traits.timeout`，移交后仍按原定的 `traits.timeout` 中止执行。若 `traits.timeout` 更短或两者相等，则以它作为移交时间。

已移交的调用返回包含 `background` 和 `status: 'running'` 的占位结果。用 `background` 中的任务 ID 查询 [`ctx.chatluna.background.get()`](./background#get)。

## ctx.tools.use() {#use}

`use()` 注册执行中间件，`order` 指定顺序。`override()` 覆盖模型读取的工具描述。

**类型**

```ts twoslash
import type { ToolMiddleware } from '@chatluna/tool'
import type { Disposable } from 'cordis'
interface ToolsService {
// ---cut---
use(middleware: ToolMiddleware, options?: { order?: number }): Disposable
override(name: string, description: string): Disposable
// ---cut-after---
}
```

## ctx.tools.execute() {#execute}

执行工具并返回带有 `name`、`callId` 的结果记录。检查 `ok` 后再读取 `value` 或 `error`。

**类型**

```ts twoslash
import type { ToolExecutionInput, ToolResultRecord } from '@chatluna/tool'
interface ToolsService {
// ---cut---
execute(input: ToolExecutionInput): Promise<ToolResultRecord>
// ---cut-after---
}
```

`args` 中缺少必填字段时返回 `INVALID_ARGS`。返回值不符合 `result` 构型时返回 `OUTPUT_INVALID`，无法编码为 JSON 时返回 `OUTPUT_NOT_JSON`。

**示例**

```ts twoslash
import type {} from '@chatluna/tool'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const result = await ctx.tools.execute({
  name: 'count_chars',
  args: { text: '你好' }
})
if (result.ok) console.log(result.value) // { length: 2 }
else console.error(result.error.code)
```

## ctx.tools.forAgent() {#for-agent}

为一个正在运行的代理取得可用工具。适用于[自行处理工具调用的运行时](/guide/extend/agent-runtime#capabilities)。

```ts twoslash
import type { AgentToolExecuteInput, ToolAgent, ToolDefinition, ToolResultRecord } from '@chatluna/tool'
interface ToolsService {
// ---cut---
forAgent(agent: ToolAgent, turnSignal?: AbortSignal): AgentToolFacade

// ---cut-start---
}
// ---cut-end---
interface AgentToolFacade {
  list(): readonly ToolDefinition[]
  execute(input: AgentToolExecuteInput): Promise<ToolResultRecord>
}
```

`list()` 应用工具过滤器，排除当前不可用的工具。`execute()` 接收 `name`、`args` 以及可选的 `callId` 和 `signal`。执行时从代理取得发起人、路由和权限来源，并合并本次调用和当前回合的取消信号。

```ts twoslash
import type { AgentRuntimeTurn } from '@chatluna/agent'
import type {} from '@chatluna/tool'
declare const turn: AgentRuntimeTurn
// ---cut---
const tools = turn.ctx.tools.forAgent(turn.agent, turn.signal)
const result = await tools.execute({
  name: 'count_chars',
  args: { text: '望远镜' },
  callId: 'count-1'
})
if (result.ok) console.log(result.value)
```

## ctx.tools.admit() {#admit}

在开始流式执行前检查调用。拒绝结果包含 `denial`。准入后可用 `recheck()` 在实际执行前再次确认。

**类型**

```ts twoslash
import type { CallId } from '@chatluna/symbol'
import type { StreamAdmission, ToolExecutionInput } from '@chatluna/tool'
interface ToolsService {
// ---cut---
admit(
  input: ToolExecutionInput & { callId: CallId; signal: AbortSignal }
): Promise<StreamAdmission>
// ---cut-after---
}
```
