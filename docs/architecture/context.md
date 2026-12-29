# 服务作用域 {#context}

ChatLuna 的服务通过 Cordis 上下文 (`Context`) 协作。`ctx` 既提供插件声明的服务，也标识当前调用属于哪个插件、哪个 Agent 以及哪段执行轨迹。

## 调用方上下文 {#services}

`@chatluna/core` 注册 `ctx.chatluna`，管理数据目录、根指令等实例级功能。模型、会话和工具各有自己的服务。`ctx.chatluna.ask()` 等方法则由 `@chatluna/ai-runtime/ops` 通过 `defineVerb()` 注册。

`defineVerb()` 在注册插件的生命周期内安装访问器。读取 `ctx.chatluna.ask` 时，访问器捕获调用方上下文并将其作为第一个参数传入实现函数。以下代码省略类型声明和清理逻辑。

```js
ctx.reflect.accessor('chatluna.ask', {
  get() {
    const caller = this
    return (...args) => ask(caller, ...args)
  }
})
```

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

```ts
// 节选自 AgentRegistry
impl = new AgentInstance(session, options, runtime, capabilities)
impl.attach(ctx.extend({ [kAgent]: impl }))
await apply?.(impl.ctx, impl)
await impl.start(impl.ctx)
```

`kAgent` 是一个共享的 Symbol。子上下文通过它关联到具体 Agent。挂载引擎时，`apply` 可以在 `start()` 前注册本会话的工具、提示词和钩子。关闭 Agent 时，Cordis 会清理这个作用域拥有的注册项。

### 同名覆盖 {#agent-local}

`AgentLocal` 使用一个全局映射和按 Agent 区分的局部映射。读取时先查局部，再查全局。同一层中重复注册相同名称会报错。

图中全局和 Agent A 分别注册了 `lookup`。A 的查询命中局部实现，B 的查询回退到全局实现。A 的局部注册被释放后，两者都使用全局实现。

对于需要执行多个回调的场景，`AgentList` 保留全局和局部两组注册。具体服务还可以根据 `order` 等字段安排执行顺序。

## 事件的作用范围 {#events}

运行 `agent/before-turn` 等事件时，Agent 的分发函数用 `Context.filter` 检查监听器所属的上下文。全局监听器和当前 Agent 的监听器可以参与，其他 Agent 上注册的监听器会被跳过。`ctx.serial()` 在监听器返回 `undefined`、`null` 或 `false` 时继续分发。钩子可以返回的具体结果由[事件签名](/api/agent-events)决定。

这里的三个标识各有用途。[会话键](./conversations)决定输入归属，日志 ID 标识一次可以重新打开的历史，Agent 对象则标识当前这次运行。空闲回收后重新打开同一份日志，局部注册会随新 Agent 重新建立。

参见[核心服务](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/core/core/src/index.ts)、[AgentRegistry](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/agent/core/src/service.ts)、[局部注册表](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/core/utils/src/agent-local.ts)和[Agent 事件分发](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/agent/core/src/runtime/instance.ts)。
