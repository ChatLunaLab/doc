# 代理服务 {#agents}

:::info 参考
`ctx.agents` 由 [`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/agent/core/src/service.ts) 提供。

- [步骤控制](/guide/extend/steps)
- [代理事件](./agent-events)
:::

`ctx.agents` 以日志 ID 管理活跃的 [Agent](./agent)。同一 ID 的打开和创建操作串行执行。

## ctx.agents.runtime() {#runtime}

注册一个[代理运行时](./agent-runtime)，返回注销函数。`id` 不能为空或只包含空白字符。注册随调用方的 Cordis 作用域释放。

**类型**

```ts twoslash
import type { AgentRuntime, RuntimeCapabilities } from '@chatluna/agent'
import type { Disposable } from 'cordis'
interface AgentRegistry {
// ---cut---
runtime(id: string, runtime: Omit<AgentRuntime, 'id'>): Disposable
getRuntime(id?: string): AgentRuntime | undefined
capabilitiesOf(runtimeId?: string): RuntimeCapabilities
// ---cut-after---
}
```

省略 ID 时查询 `loop`。找不到对应的运行时时，`getRuntime()` 返回 `undefined`，`capabilitiesOf()` 返回内置循环的默认能力。要判断运行时是否已注册，请使用 `getRuntime()`。

## ctx.agents.open() {#open}

`open()` 优先复用活跃实例。已有持久化记录时恢复日志，否则创建新日志。`create()` 要求使用新的会话，遇到活跃实例或已有历史的日志会抛出错误。

**类型**

```ts twoslash
import type { Agent, AgentOptions, CreateAgentAt, OpenAgentAt } from '@chatluna/agent'
import type { SessionId } from '@chatluna/symbol'
interface AgentRegistry {
// ---cut---
open(
  sessionId: SessionId,
  options: AgentOptions,
  at?: OpenAgentAt
): Promise<Agent>
create(
  sessionId: SessionId,
  options: AgentOptions,
  at?: CreateAgentAt
): Promise<Agent>
// ---cut-after---
}
```

`options.runtime` 指定运行时，默认为 `loop`。新建代理时若找不到对应的运行时，调用会抛出错误。`options.capabilities` 可以进一步[收窄能力](./agent-runtime#capabilities)。运行时自行管理模型时，`options.config` 可以省略。

即使分支没有新增条目，它仍有父日志，属于可恢复的会话。新建 Agent 时传入的 `seed` 只用于初始化新日志。

## ctx.agents.spawn() {#spawn}

创建独立 Agent。`model` 必须是 `provider:model` 形式的地址。省略 ID 时自动生成。显式提供 `tools` 或 `inherit` 时，可见工具限于这两组名称。

**类型**

```ts twoslash
import type { Agent, SpawnAgentInput } from '@chatluna/agent'
interface AgentRegistry {
// ---cut---
spawn(input: SpawnAgentInput): Promise<Agent>
// ---cut-after---
}
```

示例使用 `@chatluna/message` 的 `ChatMessage`，并假设实例已配置对应模型。

**示例**

```ts twoslash
import type {} from '@chatluna/agent'
import { ChatMessage } from '@chatluna/message'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const agent = await ctx.agents.spawn({
  model: 'ollama:qwen3:8b',
  prompt: '将输入译成英文。',
  tools: []
})
try {
  await agent.receive(ChatMessage.user('会议推迟一小时。'))
  await agent.idle()
} finally {
  await agent.close()
}
```

## ctx.agents.forkRuntime() {#fork-runtime}

等待指定运行时的 [`fork()`](./agent-runtime#fork) 完成。没有对应的钩子时直接返回。调用时由代理服务提供 `ctx`。要连同创建日志、检查能力和切换会话一起处理，使用 [`ctx.conversations.fork()`](./conversations#reset)。

```ts twoslash
import type { AgentRuntimeForkContext } from '@chatluna/agent'
interface AgentRegistry {
// ---cut---
forkRuntime(
  runtimeId: string | undefined,
  forkCtx: Omit<AgentRuntimeForkContext, 'ctx'>
): Promise<void>
// ---cut-after---
}
```

## ctx.agents.get() {#get}

按日志 ID 查询、列出全部活跃实例，或按根会话分组。`get()` 不会从存储加载会话。

**类型**

```ts twoslash
import type { Agent } from '@chatluna/agent'
interface AgentRegistry {
// ---cut---
get(sessionId: string): Agent | undefined
list(): readonly Agent[]
groupByRoot(): ReadonlyMap<string, readonly Agent[]>
// ---cut-after---
}
```

## ctx.agents.closeSession() {#close-session}

`closeSession()` 关闭指定实例，`closeRoot()` 关闭属于同一根会话的实例。

**类型**

```ts twoslash
interface AgentRegistry {
// ---cut---
closeSession(sessionId: string): Promise<void>
closeRoot(rootSessionId: string): Promise<void>
// ---cut-after---
}
```

## ctx.agents.prepareStep() {#prepare-step}

在每一步准备模型请求时运行回调。按 `order` 从小到大执行，默认值为 `0`。顺序相同时先注册的回调先执行。

**类型**

```ts twoslash
import type { PrepareStep } from '@chatluna/agent'
import type { Disposable } from 'cordis'
interface AgentRegistry {
// ---cut---
prepareStep(
  fn: PrepareStep,
  options?: { name?: string; order?: number }
): Disposable
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/agent'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.agents.prepareStep(({ stepNumber }) => {
  if (stepNumber > 1) return { activeTools: [] }
}, { name: 'first-step-only' })
```

## ctx.agents.stopWhen() {#stop-when}

注册回合停止条件。注册自定义条件后，需要显式加入希望保留的默认条件。

**类型**

```ts twoslash
import type { StopCondition } from '@chatluna/agent'
import type { Disposable } from 'cordis'
interface AgentRegistry {
// ---cut---
stopWhen(
  conditions: readonly StopCondition[],
  options?: { name?: string }
): Disposable
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
import { defaultStopWhen, hasToolCall } from '@chatluna/agent'

ctx.agents.stopWhen([...defaultStopWhen(4), hasToolCall('finish')])
```

## ctx.agents.view() {#view}

注册历史投影，或将 `prelude` 和存储的历史依次交给各层投影。`history()` 返回冻结后的消息列表。提供缓存键时，投影结果应仅取决于该键和输入数组。

**类型**

```ts twoslash
import type { AgentView, ViewInput, ViewKind } from '@chatluna/agent'
import type { ChatMessage } from '@chatluna/message'
import type { Disposable } from 'cordis'
interface AgentRegistry {
// ---cut---
view(
  kind: ViewKind,
  view: AgentView,
  cacheKey?: (input: ViewInput) => string
): Disposable
history(
  input: ViewInput,
  prelude: readonly ChatMessage[]
): Promise<readonly ChatMessage[]>
// ---cut-after---
}
```
