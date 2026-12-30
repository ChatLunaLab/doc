# 步骤控制 {#agent-steps}

在内置的 `loop` 运行时中，一次模型调用及其触发的工具调用构成**一个步骤** (Step)。一个回合可以包含多个步骤。例如，模型在第一步请求查词，工具返回释义后，模型在第二步使用释义完成校对。

```mermaid
flowchart TD
  A[收到待校对的文字] --> B[第一步：模型请求查词]
  B --> C[执行词典工具]
  C --> D[第二步：模型读到释义]
  D --> E[返回校对结果]
```

一个步骤可以包含多次工具调用。步数上限限制的是推理步骤的数量，同一步重试时可能会再次请求模型。[自定义运行时](./agent-runtime#commit)可以自行决定何时开始和提交一个步骤。

## 为下一步准备工具 {#prepare-step}

要让[校对引擎](./engines#defining-an-engine)只在第一步使用[词典工具](./tools)，可以在引擎定义中加上 `prepareStep`。

```ts twoslash [src/index.ts]
import { defineEngine } from '@chatluna/engine'
import { defaultStopWhen } from '@chatluna/agent'

export default defineEngine({
  id: 'proofread',
  label: '校对',
  tools: { include: ['lookup_word'] },
  prepareStep({ stepNumber }) {
    if (stepNumber === 1) return undefined
    return { activeTools: [] }
  },
  stopWhen: defaultStopWhen(3)
})
```

上例只保留了和步骤有关的设置。`include` 从已有工具中筛选词典，`activeTools` 进一步缩小当前步骤的选择范围。即使写进了 `include`，插件也仍然需要[注册这个工具](./tools)，并通过相应的[权限检查](./tool-permissions)。

`stepNumber` 从 `1` 开始。回调里的 `steps` 则包含之前已经完成的步骤。如果第一步直接给出了答案，默认的停止条件就会结束回合，第二步也就不会发生。

### 按调用记录筛选工具 {#previous-step}

如果希望查过词典后，下一步还能使用其他工具，可以先移除上例中的 `tools.include` 和 `prepareStep`，再在引擎的 `apply` 中注册下面的回调。

```ts twoslash
import type {} from '@chatluna/agent'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.agents.prepareStep(({ steps, tools }) => {
  const last = steps.at(-1)
  if (!last?.toolCalls.some(call => call.toolName === 'lookup_word')) {
    return undefined
  }
  return { activeTools: tools.filter(name => name !== 'lookup_word') }
})
```

这里检查的是上一步是否请求过查词。要进一步区分成功和失败，可以查看同一步的 `toolResults`，按 `toolCallId` 找到相应的结果。`messages` 和 `steps` 都是只读的。要追加上下文，返回含有 `contribute` 的补丁即可。

## 停止条件 {#stop-conditions}

`defaultStopWhen(3)` 将步数限制为 3。只要最近一步没有请求工具，或者某个工具已经结束了这一回合，代理也会提前停止。

传入 `defaultStopWhen(0)` 会取消步数限制，保留另外两个停止条件。[编码引擎](/manual/usage/coding)默认使用这一设置。

如果在代理上下文中注册了自己的停止条件，运行时就会采用注册的条件。要保留默认行为，可以把默认条件一起传入。

```ts twoslash
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
import { defaultStopWhen, hasToolCall } from '@chatluna/agent'

ctx.agents.stopWhen([
  ...defaultStopWhen(4),
  hasToolCall('send_confirmation')
])
```

`hasToolCall()` 判断是否请求过指定工具。如果需要等到操作成功后才停止，可以在工具完成操作后调用 [`call.end()`](./tool-results#ending-a-turn)。
