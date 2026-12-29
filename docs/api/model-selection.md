# 模型选择 {#model-selection}

:::info 参考
`ctx.model_selection` 由 [`@chatluna/agent-model-selection`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/agent/model-selection/src/index.ts) 提供。

- [模型绑定](/architecture/models)
:::

模型选择服务按用户设置、路由设置和默认模型确定下一步使用的地址。模型切换从下一次准备请求时生效。

## ctx.model_selection.get() {#get}

按用户、路由、创建代理时的默认值依次查找模型。由[运行时自行管理模型](./agent-runtime#capabilities)或尚未配置模型时，返回 `undefined`。`source` 为 `user`、`route` 或 `default`。

**类型**

```ts
get(agent: Agent): ModelSelection | undefined
```

## ctx.model_selection.set() {#set}

为指定来源设置或清除覆盖项。清除用户选择后，路由设置可以重新生效。

**类型**

```ts
set(
  agent: Agent,
  address: string,
  options: ModelSelectionSetOptions
): Promise<ModelAddress>
clear(agent: Agent, source: ModelSelectionSource): Promise<void>
```

**示例**

```ts
await ctx.model_selection.set(agent, 'ollama:qwen3:8b', { source: 'user' })
await ctx.model_selection.clear(agent, 'user')
```

## ctx.model_selection.userModelFor() {#user-model-for}

分别查询日志中记录的用户选择和当前路由选择。恢复会话时，路由值由现行规则决定。

**类型**

```ts
userModelFor(sessionId: string): Promise<ModelAddress | undefined>
routedModelFor(sessionId: string): Promise<string | undefined>
```
