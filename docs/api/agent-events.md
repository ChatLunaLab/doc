# 代理事件 {#agent-events}

:::info 参考
代理事件使用 Cordis 的监听器注册接口。`agent/` 事件还会按当前代理筛选监听器。通用注册方法见以下文档。

- [Cordis 事件分发](https://cordis.dev/reference/cordis/cordis/events)
- [Cordis 上下文](https://cordis.dev/reference/cordis/cordis/context)
- [代理实例](./agent)
- [步骤控制](/guide/extend/steps)
- [代理执行循环](/architecture/agent-loop)
:::

`agent/` 事件按顺序调用全局监听器和当前代理作用域内的监听器，第一个非 `undefined` 结果结束分发。`chatluna/agent-*` 中的执行通知可用于观察整个实例。

```ts
ctx.on('chatluna/agent-turn', ({ agent, reason, steps }) => {
  ctx.logger.debug('%s: %s (%d steps)', agent.id, reason, steps.length)
})
```

## 输入处理 {#input}

### agent/admit-files {#agent-admit-files}

处理文件预览和附件标记。后续监听器可以读取已经合入的标记。

```ts
'agent/admit-files'(batch: AgentIngest): Awaitable<void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

### agent/before-ingest {#agent-before-ingest}

文件处理后、输入正式写入前触发。可以对本批消息补充信息。

```ts
'agent/before-ingest'(batch: AgentIngest): Awaitable<void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

### chatluna/agent-input {#chatluna-agent-input}

输入状态变化。`state` 为 `queued`、`taken` 或 `dropped`。

```ts
'chatluna/agent-input'(payload: AgentInputEvent): void
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/events.ts)

## 回合执行 {#turn}

### agent/prepare-turn {#agent-prepare-turn}

在引擎处理回合前准备状态。返回 `TurnResult` 将跳过后续的 `agent/before-turn` 和常规步骤循环。

```ts
'agent/prepare-turn'(turn: AgentTurn): Awaitable<TurnResult | void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

### agent/before-turn {#agent-before-turn}

开始常规步骤循环前触发。引擎可以直接返回本回合结果。

```ts
'agent/before-turn'(turn: AgentTurn): Awaitable<TurnResult | void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

### agent/turn-context {#agent-turn-context}

组装本回合的上下文快照。监听器可以向 `sections` 添加区块。

```ts
'agent/turn-context'(
  turn: AgentTurn,
  sections: SnapshotSection[]
): Awaitable<void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

### agent/before-step {#agent-before-step}

在执行单个步骤前检查计划。返回 `StepBlocked` 可以阻止该步骤。

```ts
'agent/before-step'(step: AgentStep): Awaitable<StepBlocked | void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

### agent/before-request {#agent-before-request}

模型请求发出前触发。一次回合可以产生多次请求。

```ts
'agent/before-request'(request: AgentRequest): Awaitable<void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

### agent/before-commit {#agent-before-commit}

在提交模型输出前触发，监听器接收本次提交对象。

```ts
'agent/before-commit'(commit: AgentCommit): Awaitable<void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

### chatluna/agent-step {#chatluna-agent-step}

一步执行完成后触发。`step` 包含本步的模型输出和工具调用记录。

```ts
'chatluna/agent-step'(payload: { agent: Agent; step: Step }): void
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/events.ts)

### agent/after-turn {#agent-after-turn}

回合结束时传入结算信息，供引擎处理本轮产生的状态。

```ts
'agent/after-turn'(turn: TurnSettlement): Awaitable<void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

### chatluna/agent-turn {#chatluna-agent-turn}

通知回合结束原因和本轮完成的步骤。

```ts
'chatluna/agent-turn'(payload: {
  agent: Agent
  reason: TurnResult['reason']
  steps: readonly Step[]
}): void
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/events.ts)

## 失败处理 {#failure}

### agent/request-failed {#agent-request-failed}

模型请求失败时触发。返回 `{ retry: true }` 请求重试该请求。

```ts
'agent/request-failed'(
  request: AgentRequest,
  failure: Failure
): Awaitable<{ retry: boolean } | void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

### agent/step-failed {#agent-step-failed}

步骤执行失败时触发。返回 `{ retry: true }` 请求重试该步骤。

```ts
'agent/step-failed'(
  step: AgentStep,
  error: unknown
): Awaitable<{ retry: boolean } | void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

### agent/turn-failed {#agent-turn-failed}

回合失败时触发。`inputPersisted` 表示本次输入是否已持久化，恢复逻辑可据此避免重复写入。

```ts
'agent/turn-failed'(
  turn: AgentTurn,
  error: unknown,
  inputPersisted: boolean
): Awaitable<void>
```

**分发方式**　Agent 串行分发　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/hooks.ts)

## 实例状态 {#status}

### chatluna/agent-open {#chatluna-agent-open}

Agent 打开时通知监听器。

```ts
'chatluna/agent-open'(payload: AgentOpen): void
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/events.ts)

### chatluna/agent-status {#chatluna-agent-status}

Agent 状态变更时触发。`status` 是变更后的状态。

```ts
'chatluna/agent-status'(payload: {
  agent: Agent
  status: AgentStatus
}): void
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/events.ts)

### chatluna/agent-abort {#chatluna-agent-abort}

收到中止请求时触发，`reason` 是中止原因。

```ts
'chatluna/agent-abort'(payload: { agent: Agent; reason: string }): void
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/events.ts)

### chatluna/agent-idle {#chatluna-agent-idle}

Agent 再次进入空闲状态时触发。

```ts
'chatluna/agent-idle'(payload: { agent: Agent }): void
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/events.ts)

### chatluna/agent-close {#chatluna-agent-close}

Agent 关闭时触发。可在此释放按实例缓存的数据。

```ts
'chatluna/agent-close'(payload: { agent: Agent }): void
```

**分发方式**　`emit`　[`@chatluna/agent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/agent/core/src/events.ts)
