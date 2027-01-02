# 工具检索 {#tool-search}

:::info 参考
`@chatluna/tool-search` 根据模型能力和当前会话的设置，决定哪些工具常驻，哪些工具在检索时加载。

- [工具检索服务实现](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/tool/tool-search/src/index.ts)
- [工具服务](./tools)
- [延迟加载](/architecture/tools#discovery)
:::

## ctx.chatluna.tool_search.modeOf() {#mode-of}

返回指定路由上的搜索模式。省略 `location` 时读取全局设置。没有注册 `tool-search` 路由命名空间时返回 `'auto'`。

```ts twoslash
import type { RoutingSubject } from '@chatluna/routing'
interface ToolSearchService {
// ---cut---
modeOf(location?: RoutingSubject): 'auto' | 'on' | 'off'
// ---cut-after---
}
```

## ctx.chatluna.tool_search.explainLoading() {#explain-loading}

计算候选工具的声明大小和加载方式。`tools` 是以工具名为键的 `Map`，每一项包含加载方式 `loading` 和选择该方式的原因 `reason`。

**类型**

```ts twoslash
import type { ToolDefinition } from '@chatluna/tool'
import type { LoadingReason, ToolPlanOptions } from '@chatluna/tool-search'
interface ToolSearchService {
// ---cut---
explainLoading(
  definitions: readonly ToolDefinition[],
  options?: Partial<ToolPlanOptions>,
  owner?: object
): {
  tools: Map<string, { loading: 'resident' | 'deferred'; reason: LoadingReason }>
  totalTokens: number
  crowded: boolean
  active: boolean
  deferred: Set<string>
}
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type {} from '@chatluna/tool'
import type {} from '@chatluna/tool-search'
import type { Context } from 'cordis'
declare const agent: Agent
declare const ctx: Context
// ---cut---
const definitions = ctx.tools.list(agent)
const result = ctx.chatluna.tool_search.explainLoading(definitions, { native: false }, agent)
console.log(result.totalTokens, result.tools.get('lookup_word'))
```

**详细信息**

`totalTokens` 不计入 `tool_search` 和 `tool_invoke` 自身的声明。只有至少一个工具被推迟加载时，`active` 才为 `true`。

- `policy: 'crowded'` 下，只有在 `totalTokens > threshold` 时，`crowded` 才为 `true`。假设 `lookup_word` 标记了 `traits.deferred: true`，其他选项均采用[默认设置](./defaults#tool-search)。超过阈值后，它的加载方式就是 `{ loading: 'deferred', reason: 'trait-rare' }`。
- `policy: 'allowlist'` 按常驻名单加载。除必须保留的工具外，未指定加载方式且未命中常驻条件的工具会得到 `'allowlist-default'`，此时 `threshold` 不参与计算。

调用 `explainLoading()` 时要一并传入模型能使用的检索工具。例如，上例传入了 `native: false`，如果缺少 `tool_search` 或 `tool_invoke`，所有工具都会返回 `{ loading: 'resident', reason: 'inactive' }`。通过代码调用时检查的是 `run_code`。

## ctx.chatluna.tool_search.previewPlan() {#preview-plan}

计算加载计划。预览时可以传入候选工具、路由和模型能力，检查哪些声明会被推迟加载。预览不会写入 Agent 的加载记录。

**类型**

```ts twoslash
import type { ToolDefinition } from '@chatluna/tool'
import type { ToolPlanOptions } from '@chatluna/tool-search'
interface ToolSearchService {
// ---cut---
previewPlan(
  definitions: readonly ToolDefinition[],
  options: ToolPlanOptions,
  owner?: object
): ToolPlan

// ---cut-start---
}
// ---cut-end---
interface ToolPlan {
  readonly active: boolean
  readonly native: boolean
  readonly deferred: ReadonlySet<string>
}
```

**选项**

- `native` 表示模型是否支持原生延迟工具。`mode` 可选 `'native'` 或 `'code'`。通过代码调用工具时，计划中的 `native` 为 `false`。
- `location` 指定路由。`search`、`policy` 和 `threshold` 可覆盖本次计算使用的[搜索设置](./defaults#tool-search)。
- `resident` 和 `deferred` 分别提供常驻和按需加载的工具名模式。`conditionalResident` 是根据当前模型能力计算出的常驻工具名集合。

## ctx.chatluna.tool_search.applyPlan() {#apply-plan}

为 `owner` 记录已加载的工具和可按引用获取的工具。`plan()` 相当于依次调用 `previewPlan()` 和 `applyPlan()`。

```ts twoslash
import type { ToolDefinition } from '@chatluna/tool'
import type { ToolPlan, ToolPlanOptions } from '@chatluna/tool-search'
interface ToolSearchService {
// ---cut---
applyPlan(owner: object, definitions: readonly ToolDefinition[], plan: ToolPlan): ToolPlan
plan(owner: object, definitions: readonly ToolDefinition[], options: ToolPlanOptions): ToolPlan
// ---cut-after---
}
```

`loadingRevision` 是由服务实例和路由版本共同决定的字符串。复用上一次的工具声明时，可以通过它判断是否需要重新预览计划。

## ctx.chatluna.tool_search.preferResident() {#prefer-resident}

注册常驻条件。`resolveConditionalResident()` 求值后返回命中条件的工具名。同一工具的多个条件只要有一个成立即可。显式指定的按需加载设置优先于该条件。

```ts twoslash
interface ToolSearchService {
// ---cut---
preferResident(name: string, predicate: ToolResidentPredicate): () => void
resolveConditionalResident(owner: object | undefined, caps: unknown): Promise<ReadonlySet<string>>

// ---cut-start---
}
// ---cut-end---
type ToolResidentPredicate = (owner: object | undefined, caps: unknown) => boolean | Promise<boolean>
```

## ctx.chatluna.tool_search.search() {#search}

在调用者可用的工具中检索。关键词查询只搜索尚未加载的工具，按完整名称查询还可以返回常驻工具。

```ts twoslash
import type { ToolMatch } from '@chatluna/tool-search'
import type { Context } from 'cordis'
interface ToolSearchService {
// ---cut---
search(caller: Context, query: string, limit?: number, offset?: number): ToolMatch[]
unloadedNames(caller: Context): string[]
// ---cut-after---
}
```

结果中的 `loaded` 表示模型调用这个工具的方式。

- `'resident'` 已在当前工具列表中。
- `'reference'` 通过模型原生的延迟工具引用调用。
- `'invoke'` 通过 `tool_invoke` 调用，此时结果会附上参数定义 `parameters`。

在工具内部调用时，传入 `call.caller`，以便服务取得当前 Agent 的加载记录。
