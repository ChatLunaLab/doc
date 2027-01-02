# Agent 循环 {#agent-loop}

`AgentInstance` 从收件箱取出一批输入，启动一个回合 (Turn)。默认的 `loop` 运行时把回合分成一个或多个步骤 (Step)。每一步负责准备模型请求、读取响应并处理工具调用。

## 回合调度 {#turn}

`AgentInstance.drive()` 重复调用 `runTurn()`，直到[收件箱](./queue#busy)中没有可唤醒的输入。Agent 随后进入空闲状态。

```mermaid
flowchart TD
  A[取出一批输入] --> B[准备回合]
  B --> C[准备步骤]
  C --> D[写入输入]
  D --> E[调用模型]
  E -->|请求工具| F[执行工具]
  E -->|直接回复| G{停止条件}
  F --> G
  G -->|未满足| C
  G -->|已满足| H[结束回合]
```

同一 Agent 串行执行回合。网络请求期间到达的输入先写入收件箱，再按输入意图分配到后续步骤或下一回合。

## 准备步骤 {#planning}

`executeTurn()` 先派发 `agent/prepare-turn`，再派发 `agent/before-turn`。例如，引擎可以在前一个钩子里检查预设，在后一个钩子里决定这次是否需要回复。钩子已经给出处理结果时，就可以跳过常规的步骤循环。

通过检查后，代理调用所选运行时的 `execute()`。内置循环在 `runSteps()` 中按顺序执行步骤。进入 `runStep()` 后，`planStep()` 会把[提示词](./prompts)、模型和工具整理成当前步骤的计划。各个 `prepareStep` 回调按顺序收到计划和之前已完成的 `steps`。后面的回调能看到前面回调所做的修改。

下例根据最近一步的工具调用限制下一步的可用工具。若上一步调用了 `lookup_word`，下一步将其排除。

```ts twoslash
import type {} from '@chatluna/agent'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.agents.prepareStep(({ steps, tools }) => {
  const previous = steps.at(-1)
  if (!previous?.toolCalls.some(call => call.toolName === 'lookup_word')) return undefined
  return { activeTools: tools.filter(name => name !== 'lookup_word') }
})
```

`activeTools` 对已有工具列表做过滤。工具注册和[权限判定](./permissions)分别由工具服务和权限服务处理。

## 步骤执行 {#execution}

准备好工具声明后，Agent 包装输入并将它写入日志，然后调用 `callModel()`。模型返回的 `tool-call` 块中，标记了 `providerExecuted: true` 的调用已经在提供商一侧执行。只有其余调用才交给本地的 `runToolCalls()`。

步骤结束时，`makeStep()` 把请求、响应和工具结果放在一起。下一步可以从历史读取工具结果，也可以通过 `steps` 查看上一步的调用。`agent/step-failed` 还能要求重试当前步骤，因此[轨迹](./traces)中同一个步骤号下面可能出现多次请求尝试。

## 回合终止条件 {#stopping}

默认条件由 `defaultStopWhen()` 提供。最近一步没有请求工具、工具已经结束回合，或者步数达到了上限，满足其中一项即可停止。一般的停止条件命中后，`chatluna/agent-stop` 还可以补充消息要求继续，一轮最多接受 3 次这样的继续请求。

步数限制还会影响发给模型的**最后一次请求**。默认上限是 60 步。对大于 1 的预算，进入最后一步时，运行时只保留声明了 `traits.final` 的结束工具。如果没有这样的工具，就要求模型根据已有信息作答。这样最后一步就不至于再次请求一份已经来不及使用的资料。

规划器按工具名和序列化后的输入统计本轮重复调用次数。相同调用出现 5 次后，下一步会收到重复提示。超过 5 次则进入收尾步骤，结束原因为 `stalled`。达到步数上限时，结束原因为 `max-steps`。

[AgentInstance](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/agent/core/src/runtime/instance.ts) 负责回合调度，[内置运行时](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/agent/core/src/loop/index.ts) 调用 [`runSteps()`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/agent/core/src/loop/runner.ts) 执行步骤。步骤预算由[规划器](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/agent/core/src/loop/planner.ts)处理。
