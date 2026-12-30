# 执行引擎 {#engine}

执行引擎为 Agent 指定预设约束、提示词、可用工具、步骤钩子和停止条件。`ctx.engines` 管理引擎定义及挂载，`ctx.agents` 根据引擎选择执行一轮对话的实现。

## 运行时选择 {#runtime}

`Engine.runtime` 默认指向 `loop`。它和插件注册的运行时都实现了 [`AgentRuntime`](/api/agent-runtime) 接口。`AgentInstance` 统一处理输入排队、回合编号、取消、日志和生命周期，`execute()` 负责完成一轮对话。

```mermaid
flowchart TD
  E[选中引擎] --> R[按 runtime ID 取得能力声明]
  R --> C[用引擎选项收窄能力]
  C --> A[创建 AgentInstance]
  A --> O[恢复输入并调用 open]
  O --> T[取出一批输入]
  T --> X[执行 execute]
  X --> S[结算输入和步骤]
  S -->|有新输入| T
  S -->|关闭代理| D[释放运行时资源]
```

注册引擎时，服务会校验已知运行时的能力限制。打开 Agent 时，`AgentRegistry` 再按实际选用的运行时检查依赖。所有 Agent 都需要 `agents` 和 `sessions`。使用内置能力时，还需要相应的服务。

- `model: 'builtin'` 依赖 `chatluna:core`、`ai` 和 `trace`。
- `tools: 'builtin'` 依赖 `tools` 和 `chatluna:tool_search`。
- `prompt: 'builtin'` 依赖 `chatluna:prompt` 和 `chatluna:presets`。

缺少必需服务时，打开 Agent 的操作会失败。模型由运行时管理时，平台和网页聊天都可以省略模型绑定。

`GET /api/engines` 返回合并后的[能力声明](/api/agent-runtime#capabilities)。网页聊天据此显示模型、预设、压缩和分叉操作。切换引擎时，配置页也会按相同的能力过滤可用选项。

## 引擎挂载 {#mount}

`defineEngine()` 生成的插件入口向 `ctx.engines` 注册引擎定义。引擎的 `apply` 在 Agent 挂载时执行。以下是[校对引擎](/guide/extend/engines)的最小定义。

```ts twoslash
import { defineEngine } from '@chatluna/engine'
import type {} from '@chatluna/prompt'

export default defineEngine({
  id: 'proofread',
  label: '校对',
  apply(ctx) {
    ctx.chatluna.prompt.block({
      id: 'proofread:instructions',
      zone: 'system',
      content: '只返回校对后的文字。'
    })
  }
})
```

`mountEngineSlot()` 在选用 `proofread` 的 Agent 上下文中调用 `apply`。多个 Agent 使用同一引擎时，各自独立注册 `proofread:instructions`。

这个区别也适用于工具。内置的[编码引擎](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/engine/coding/src/index.ts)在自己的上下文上挂载编码工具和命令工具。这样就算两个引擎都使用相同的模型，它们提供给模型的工具也可以不同。

## 引擎作用域 {#scope}

`mountEngineSlot()` 先解析配置，再应用工具筛选、预设、`prepareStep` 和停止条件。引擎自身的 `apply` 及通过 `ctx.engines.extend()` 注册的扩展放在可单独替换的子插件中。

```mermaid
flowchart TD
  A[Agent 上下文] --> B[引擎挂载点]
  B --> P[预设与步骤钩子]
  B --> E[引擎子插件]
  E --> X[扩展插件]
```

每个扩展在自己的 `inject` 中声明依赖。依赖暂时不可用时，扩展等待服务就绪。即使扩展在引擎启动后才加载，它也可以在 `chatluna/engine-turn` 分发前拦截回合。移除扩展时，等待依赖的子插件也会卸载。

预设发生变化时，运行时可以等到回合边界再更新相关注册，正在执行的工具仍然可以把结果交回原来的步骤。

在 `agent/prepare-turn` 阶段，挂载点会检查待切换的预设，必要时重新扫描预设文件。它会比较预设的 ID、类型、加载器、版本和状态，以及引擎扩展的版本。相关内容发生变化时，才卸载旧的子插件，按当前配置重新应用引擎和扩展。外层 Agent 仍然持有原来的会话日志。

## 预设兼容性 {#presets}

`presets.accept` 描述允许使用的预设类型，`presets.check` 还可以检查一份具体的预设。例如编码引擎接受对话预设，但会检查其中是否带有不支持的世界书内容。发现不兼容的预设时，准备阶段可以接纳本轮输入并直接回复拒绝原因，跳过正常的模型调用。

模板里的 `agent` 是通用对话引擎。启用相应扩展后，`coding` 和 [`character`](./character) 分别提供编码与伪装行为。还有一个隐藏的 `setup` 引擎，初始引导和 `/setup` 可以临时选用它。插件也可以继续注册新的引擎。

阅读源码时可以先看[引擎的定义](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/engine/core/src/types.ts)，再看[挂载与预设切换](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/engine/core/src/mount.ts)和[预设匹配](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/engine/core/src/alignment.ts)。
