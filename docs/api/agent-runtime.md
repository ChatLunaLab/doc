# 代理运行时 {#agent-runtime}

:::info 参考
`@chatluna/agent` 定义了 [AgentRuntime](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/runtime/types.ts)。插件通过代理服务注册运行时，引擎按 ID 选择实现。

- [自定义 Agent 运行时](/guide/extend/agent-runtime)
- [代理服务](./agents#runtime)
- [执行引擎](./engines#runtime-of)
:::

## AgentRuntime {#runtime}

定义代理启动时的初始化逻辑、每一轮的执行过程和分叉时的处理方式。注册时由 `ctx.agents.runtime()` 的第一个参数提供 `id`。

**类型**

```ts twoslash
import type { Agent, AgentRuntimeForkContext, AgentRuntimeTurn, RuntimeCapabilities, TurnResult } from '@chatluna/agent'
import type { Awaitable } from '@chatluna/utils'
import type { Context } from 'cordis'
// ---cut---
interface AgentRuntime {
  readonly id: string
  readonly capabilities: RuntimeCapabilities
  open?(ctx: Context, agent: Agent): Awaitable<RuntimeDisposable | void>
  execute(turn: AgentRuntimeTurn): Promise<TurnResult>
  fork?(ctx: AgentRuntimeForkContext): Promise<void>
}

type RuntimeDisposable = () => Awaitable<void>
```

`open()` 在代理恢复待处理输入后调用一次。可在这里建立连接，返回的清理函数随代理的 Cordis 作用域释放。同一个运行时可以同时服务多个代理，应按代理保存连接。

`execute()` 在 [`agent/before-turn`](./agent-events#agent-before-turn) 放行后执行。正常完成时返回 `{ reason: 'completed' }`。如果省略 `steps`，代理会用本轮已提交的步骤填充它。抛出的异常交给 [`agent/turn-failed`](./agent-events#agent-turn-failed) 处理。

## RuntimeCapabilities {#capabilities}

在浏览器端，可以从 `@chatluna/agent/capabilities` 导入 `RuntimeCapabilities` 类型和 `LOOP_RUNTIME_CAPABILITIES` 常量。下面的值是内置运行时 `loop` 的默认能力。自定义运行时需要完整声明这七项。引擎可以通过 `capabilities` 覆盖其中一部分。

```ts twoslash
import type { RuntimeCapabilities } from '@chatluna/agent/capabilities'
// ---cut---
const capabilities: RuntimeCapabilities = {
  model: 'builtin',
  tools: 'builtin',
  prompt: 'builtin',
  context: 'local',
  steer: true,
  fork: 'native',
  compaction: true
}
```

[`narrowRuntimeCapabilities()`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/runtime/capabilities.ts) 按下列顺序校验覆盖项。每个字段只能取原值或排在它后面的值。布尔项只能从 `true` 收窄到 `false`。尝试扩大能力时会抛出错误。

- `model`　`builtin`、`self-managed`。后者由运行时选择模型，`agent.options.config` 可以省略。
- `tools`　`builtin`、`hybrid`、`external`、`none`。`hybrid` 允许外部循环通过 [`forAgent()`](./tools#for-agent) 使用 ChatLuna 工具。`external` 由外部服务提供工具，`none` 表示禁用工具。
- `prompt`　`builtin`、`optional`、`none`。`optional` 允许按需读取[上下文快照](#snapshot)。
- `context`　`local`、`remote-stateful`。后者由远端服务维护推理上下文，ChatLuna 仍记录本地会话。
- `steer`　能否在回合进行中追加输入。关闭时，忙碌期间的新呼叫按新回合处理。
- `fork`　`native`、`head-only`、`reset-remote`、`unsupported`。各模式对远端状态的处理见[会话分叉](#fork)。
- `compaction`　是否支持 ChatLuna 的上下文压缩。

## AgentRuntimeTurn {#turn}

`execute()` 接收的回合对象。`ctx` 带有本次回合的追踪上下文。`input` 是回合开始时的输入批次，`principal` 记录发起人信息。

```ts twoslash
import type { Agent, RuntimeReplyOptions, RuntimeStepChannel, RuntimeStepOptions, Step, TurnPrincipal } from '@chatluna/agent'
import type { ChatPart } from '@chatluna/ai'
import type { ChatMessage } from '@chatluna/message'
import type { Session } from '@chatluna/session'
import type { Awaitable } from '@chatluna/utils'
import type { Context, Disposable } from 'cordis'
// ---cut---
interface AgentRuntimeTurn {
  readonly ctx: Context
  readonly agent: Agent
  readonly session: Session
  readonly turn: number
  readonly input: readonly ChatMessage[]
  readonly signal: AbortSignal
  readonly principal: TurnPrincipal | undefined
  admit(): Promise<void>
  onSteer(listener: (messages: readonly ChatMessage[]) => Awaitable<void>): Disposable
  step(options?: RuntimeStepOptions): RuntimeStepChannel
  reply(stream: AsyncIterable<ChatPart>, options?: string | RuntimeReplyOptions): Promise<Step>
}
```

- `admit()` 将本轮尚未接纳的输入写入会话。提交步骤时会自动执行。
- `onSteer()` 监听本轮新增的输入，返回取消监听的函数。回合结束后自动移除。`steer: false` 时注册无效。
- `step()` 开始一个步骤，编号从 1 递增。选项 `provider`、`model` 和 `engineId` 用于标记输出来源。`interim: true` 表示过渡内容，网页聊天会显示它，聊天平台的文本回复会略过它。
- `reply()` 消费一个模型事件流并提交一个步骤。传入字符串时按引擎 ID 处理。对象形式还允许用 `step` 指定步骤号。

## RuntimeStepChannel {#step}

通过 `turn.step()` 取得。`stepNumber` 从 1 开始，提交结果中的 `Step.index` 从 0 开始。`attemptId` 用于关联同一次输出的实时事件。

```ts twoslash
import type { Step } from '@chatluna/agent'
import type { ChatPart, FinishReason, Usage, Warning } from '@chatluna/ai'
import type { ChatFileBlock } from '@chatluna/message'
interface RuntimeStepChannel {
// ---cut---
text(delta: string, options?: { interim?: boolean }): void
reasoning(delta: string, options?: { signature?: string; interim?: boolean }): void
file(block: ChatFileBlock, options?: { interim?: boolean }): void
part(part: ChatPart, options?: { interim?: boolean }): void
usage(usage: Usage): void
commit(options?: { finish?: FinishReason; warnings?: readonly Warning[] }): Promise<Step>
fail(outcome?: 'failed' | 'aborted'): void
// ---cut-after---
}
```

`commit()` 默认以 `{ kind: 'stop' }` 结束。它会触发 `agent/before-commit`，写入助手消息和工具结果，随后发送 `chatluna/agent-step`。`fail()` 结束实时输出，省略参数时标记为 `failed`。已失败的步骤不会由它写入历史。

### 工具进度 {#tool-updates}

`toolCall()` 和 `toolResult()` 分别记录调用及结果。`toolUpdate()` 只更新实时状态。三者通过相同的 `toolCallId` 关联。实际调用工具请使用工具服务。

```ts twoslash
import type { RuntimeStepChannel } from '@chatluna/agent'
declare const step: RuntimeStepChannel
// ---cut---
step.toolCall({ toolCallId: 'lookup-1', toolName: 'lookup_word', input: { word: '朔' } })
step.toolUpdate({ toolCallId: 'lookup-1', status: 'running', title: '查询词典' })
step.toolResult({
  toolCallId: 'lookup-1',
  toolName: 'lookup_word',
  output: { type: 'text', value: '农历每月的第一天。' }
})
await step.commit()
```

`status` 可以是 `pending`、`running`、`done` 或 `error`。监听 [`chatluna/agent-output`](./agent-events#chatluna-agent-output) 可以取得增量更新。

## snapshotAgentContext() {#snapshot}

按需渲染系统提示词、前置消息和上下文分区。返回值还可包含 `systemSegments`、`preset` 和 `environment`。

```ts twoslash
import type { AgentRuntimeTurn } from '@chatluna/agent'
declare const turn: AgentRuntimeTurn
// ---cut---
import { snapshotAgentContext } from '@chatluna/agent'

const snapshot = await snapshotAgentContext(turn.ctx, turn.agent, {
  input: turn.input,
  signal: turn.signal,
  turn: turn.turn
})
```

调用时会派发 `agent/turn-context`。没有加载提示词服务时，`system` 为空字符串，`prelude` 为空数组，`contexts` 仍包含事件监听器贡献的分区。

## 会话分叉 {#fork}

`ctx.conversations.fork()` 和网页聊天按引擎的实际能力处理分叉。

- `native` 支持从指定位置分叉。若注册了 `fork()`，创建子日志后会等待它完成。
- `head-only` 只允许在父日志末尾分叉，也会调用已注册的 `fork()`。
- `reset-remote` 创建本地分支，跳过远端复制。新分支可以在首次执行时建立独立连接。
- `unsupported` 拒绝分叉请求。

```ts twoslash
import type { Session } from '@chatluna/session'
import type { SessionId } from '@chatluna/symbol'
import type { Context } from 'cordis'
// ---cut---
interface AgentRuntimeForkContext {
  readonly ctx: Context
  readonly parentSessionId: SessionId
  readonly childSession: Session
  readonly at: number
  readonly parentLength: number
  readonly isHead: boolean
  readonly engineId?: string
  readonly signal?: AbortSignal
}
```

父代理可能已被回收。此时可通过 [`ctx.sessions.getLocal()`](./sessions#get-local) 取得父日志上的远端 ID，并用 [`childSession.setLocal()`](./session#local) 保存新的 ID。远端分叉失败时，会话服务会尝试删除刚创建的子日志并将错误抛给调用方。
