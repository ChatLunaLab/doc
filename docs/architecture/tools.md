# 工具执行 {#tools}

`ctx.tools` 管理工具定义、可用性和实际执行。Agent 在每一步生成要交给模型的工具声明，收到 `tool-call` 后再校验参数、确认调用权限并调度执行。

```mermaid
flowchart TD
  T[已注册工具] --> S[按作用域和模式筛选]
  S --> A[检查可用性]
  A --> P[生成常驻声明或延迟引用]
  P --> M[模型生成 tool-call]
  M --> V[核对可见性和参数]
  V --> D{执行授权}
  D -->|通过| E[调用工具]
  D -->|拒绝| X[生成拒绝记录]
  E --> R[写回工具结果]
  X --> R
```

## 工具声明 {#selection}

`ctx.tools.define()` 在调用它的上下文中注册工具。普通插件的注册可以被多个 Agent 使用。[引擎](./engine)挂载时注册的工具只在相应 Agent 的作用域内生效。读取工具目录时还要考虑引擎过滤器、场景设置和模型能力。

`refreshToolHeader()` 区分注册目录、步骤计划和提供给模型的声明。

- `ctx.tools.catalog()` 用于查看工具定义及其注册来源。
- 步骤计划中的 `tools` 表示当前允许使用的工具。`prepareStep` 可以通过 `activeTools` 进一步筛选它们。
- 提供给模型的声明由 `live` 和 `unavailable` 共同确定。`live` 包含当前作用域和调用模式可见的定义，排除暂不可用的条目后得到 `offered`，供加载策略进一步筛选。

为复用请求前缀，运行时可以暂时保留已移除工具的旧声明。默认允许最多 8 个失效名称 (`staleLimit`)。超出阈值或出现需要加入的新声明时会重建工具列表。调用阶段仍以当前注册状态为准。

## 延迟加载 {#discovery}

启用 `tool-search` 后，默认的 `crowded` 策略根据工具声明占用的 token 数决定是否需要推迟加载。其核心计算可以简化为以下形式。

```ts
const totalTokens = definitions
  .filter(definition => !isSearchTool(definition.name))
  .reduce((sum, definition) => {
    return sum + estimateTokens(JSON.stringify(resolveToolSpec(definition, owner)))
  }, 0)

const crowded = totalTokens > threshold
```

默认阈值为 **12000 个 token**。参数构型较复杂的工具在这里会占用更多空间。超过阈值后，插件还要根据常驻列表、延迟列表和工具的 `traits.deferred` 等选项逐项决定加载方式。

延迟加载的前提是模型仍有途径找到并调用该工具。一般的工具调用模式下，需要提供 `tool_search`。支持原生延迟工具的模型可以取得工具引用，其他模型还需要 `tool_invoke` 代为调用。代码模式则检查 `run_code` 是否可用。缺少相应入口时，搜索插件会放弃这项优化。

## 执行前的检查 {#admission}

`runCall()` 根据工具名找到定义并检查当前可见性，随后用 `args` 构型解析输入。缺少必填字段时，调用会得到 `INVALID_ARGS`，工具的 `run()` 尚未执行。

校验后的参数还决定这次调用的权限目标。比如同一个写文件工具，目标路径不同，适用的规则也可能不同。`chatluna/tool-before` 允许插件拦截调用、追加审查要求或请求确认。之后由[权限系统](./permissions)决定是否继续。

某些工具可以在参数还在流式到达时提前进行部分检查。检查需要完整参数时返回 `NEEDS_COMPLETE_ARGS`，等完整调用到达后再判断。已经通过提前检查的调用仍需要核对取消状态、当前可见性和授权是否变化。

## 并发调度 {#parallel}

调度器把连续允许并行执行的调用放入一批，默认并发上限为 10。遇到需要串行执行的调用，就先等待前一批结束。例如，下列四次调用中只有写入操作要求串行。

```text
读取 A ─┐
        ├─ 写入 C ─ 读取 C
读取 B ─┘
```

`Promise.all()` 按原始调用顺序返回一批结果，但每个调用完成时，`onSettled` 就能把它的工具消息和附带通知写进[会话日志](./session)。因此历史里的写入顺序可以与请求顺序不同。配对时使用 `toolCallId`。

相关源码见[步骤的工具列表](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/agent/core/src/loop/tools.ts)、[延迟加载](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/tool/tool-search/src/index.ts)、[工具运行时](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/tool/core/src/run.ts)和[调度器](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/tool/core/src/schedule.ts)。
