# 服务作用域 {#context}

ChatLuna 的服务通过 Cordis 上下文 (`Context`) 协作。`ctx` 既提供插件声明的服务，也标识当前调用属于哪个插件、哪个 Agent 以及哪段执行轨迹。

## 调用方上下文 {#services}

`chatluna/namespace` 在[预加载阶段](./boot#manifests)注册 `ctx.chatluna`。`@chatluna/core` 提供 `chatluna:core` 服务，并将数据目录暴露为 `ctx.chatluna.dataDir`。预设、提示词和路由分别通过 `ctx.chatluna.presets`、`ctx.chatluna.prompt` 和 `ctx.chatluna.routing` 访问。

同一个命名空间里还可以注册方法。例如，`@chatluna/ai-runtime/ops` 在加载时注册了 `ask()`。

```ts twoslash
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
import { defineVerb } from '@chatluna/core'
import { ask } from '@chatluna/ai-runtime/ops'

defineVerb(ctx, 'ask', ask)
```

`defineVerb()` 通过 `ctx[Context.services].accessor()` 注册 `chatluna:ask`。读取 `ctx.chatluna.ask` 时，访问器捕获当前调用方的上下文。调用这个方法时，`ask` 的第一个参数就是该上下文。注册方法的插件卸载后，访问器也会移除。

摘要插件和翻译插件可以共用 `ask()` 实现。运行时从各自的调用上下文读取用途和标签，写入相应的[调用轨迹](./traces#parenting)。

## Agent 作用域 {#agent-scope}

```mermaid
flowchart TD
  R[实例上下文] --> G[全局工具注册表]
  R --> A[Agent A]
  R --> B[Agent B]
  A --> L[局部 lookup]
  B -. 局部未命中 .-> G
  G --> F[全局 lookup]
```

`AgentRegistry` 按 `sessionId` 串行处理打开请求。已有可用的 Agent 时，`open()` 会复用它。如果旧 Agent 正在关闭，则先等待关闭完成。新的 Agent 由一个名为 `chatluna-agent:<sessionId>` 的子插件创建。

子插件通过 `ctx.extend({ [kAgent]: impl })` 在上下文中关联 Agent。`kAgent` 是各个包共用的 Symbol。`AgentRegistry` 会先执行调用方提供的 `apply`，再启动 Agent。下面的监听器只在新建的 Agent 作用域中注册。

```ts twoslash
import type { AgentOptions } from '@chatluna/agent'
import type { SessionId } from '@chatluna/symbol'
import type { Context } from 'cordis'
declare const sessionId: SessionId
declare const options: AgentOptions
declare const ctx: Context
// ---cut---
const agent = await ctx.agents.open(sessionId, options, {
  apply(scope) {
    scope.on('agent/before-turn', () => {
      console.log('Starting a turn')
    })
  }
})
```

复用活跃的 Agent 时，`open()` 直接返回已有实例。关闭 Agent 时，Cordis 会清理这个作用域里的工具、提示词和事件监听器。

### 同名覆盖 {#agent-local}

`AgentLocal` 使用一个全局映射和按 Agent 区分的局部映射。读取时先查局部，再查全局。同一层中重复注册相同名称会报错。

图中全局和 Agent A 分别注册了 `lookup`。A 的查询命中局部实现，B 的查询回退到全局实现。A 的局部注册被释放后，两者都使用全局实现。

对于需要执行多个回调的场景，`AgentList` 保留全局和局部两组注册。具体服务还可以根据 `order` 等字段安排执行顺序。

## 事件的作用范围 {#events}

运行 `agent/before-turn` 等事件时，Agent 的分发函数用 `Context.filter` 检查监听器所属的上下文。全局监听器和当前 Agent 的监听器可以参与，其他 Agent 上注册的监听器会被跳过。Agent 自己的分发函数在监听器返回 `undefined` 时继续分发。Cordis 的 [`ctx.serial()`](/api/events#serial) 则会跳过 `undefined` 和 `null`，遇到 `false` 也会停止。各个钩子允许返回的结果见[代理事件](/api/agent-events)。

这里的三个标识各有用途。[会话键](./conversations)决定输入归属，日志 ID 标识一次可以重新打开的历史，Agent 对象则标识当前这次运行。空闲回收后重新打开同一份日志，局部注册会随新 Agent 重新建立。

参见[核心服务](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/core/core/src/index.ts)、[AgentRegistry](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/service.ts)、[局部注册表](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/core/utils/src/agent-local.ts)和[Agent 事件分发](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/agent/core/src/runtime/instance.ts)。
