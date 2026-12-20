# 扩展插件事件 {#plugin-events}

:::info 参考
扩展插件使用 Cordis 注册和分发事件。关于分发方式对监听器返回值的影响，请参阅以下文档。

- [Cordis 事件分发](https://cordis.dev/reference/cordis/cordis/events)
- [事件分发](./events)
- [插件依赖](./cordis#inject)
- [长期记忆](./memory)
- [后台任务](./background)
:::

相应插件加载并运行后，以下事件才会触发。

## 定时任务 {#schedule}

### chatluna/schedule-fire {#chatluna-schedule-fire}

任务触发时传入 `job` 和 `cause`，供任务处理器识别任务及触发原因。

```ts
'chatluna/schedule-fire'(
  payload: ScheduleFire
): boolean | void | Promise<boolean | void>
```

**分发方式**　`serial`　[`@chatluna/schedule`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/schedule/schedule/src/types.ts)

### chatluna/schedule-change {#chatluna-schedule-change}

任务列表变化时触发。

```ts
'chatluna/schedule-change'(payload: ScheduleChange): void
```

**分发方式**　`emit`　[`@chatluna/schedule`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/schedule/schedule/src/types.ts)

### chatluna/schedule-categories {#chatluna-schedule-categories}

任务分类变化时触发。

```ts
'chatluna/schedule-categories'(): void
```

**分发方式**　`emit`　[`@chatluna/schedule`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/schedule/schedule/src/types.ts)

## 后台任务 {#background}

### chatluna/background-update {#chatluna-background-update}

后台任务状态或进度发生变化，按 ID 重新读取任务。

```ts
'chatluna/background-update'(payload: { id: string }): void
```

**分发方式**　`emit`　[`@chatluna/background`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/background/background/src/service.ts)

### chatluna/background-settle {#chatluna-background-settle}

后台任务结束，`status` 标识完成、失败或取消。

```ts
'chatluna/background-settle'(payload: {
  id: string
  status: BackgroundStatus
}): void
```

**分发方式**　`emit`　[`@chatluna/background`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/background/background/src/service.ts)

## 长期记忆 {#memory}

### chatluna/before-memory-write {#chatluna-before-memory-write}

在写入前处理条目和目标作用域。调用 `next()` 继续传递，返回 `undefined` 拒绝本次写入。

```ts
'chatluna/before-memory-write'(
  payload: MemoryWriteEvent,
  next: () =>
    | Promise<MemoryWriteEvent | undefined>
    | MemoryWriteEvent
    | undefined
): Promise<MemoryWriteEvent | undefined> | MemoryWriteEvent | undefined
```

**分发方式**　`waterfall`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/memory/memory/src/service.ts)

### chatluna/memory-change {#chatluna-memory-change}

记忆条目发生变化时触发。

```ts
'chatluna/memory-change'(change: MemoryChange): void
```

**分发方式**　`emit`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/memory/memory/src/service.ts)

### chatluna/memory-job {#chatluna-memory-job}

记忆维护任务状态更新时触发。

```ts
'chatluna/memory-job'(job: MemoryJob): void
```

**分发方式**　`emit`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/memory/memory/src/service.ts)

### chatluna/memory-backend {#chatluna-memory-backend}

记忆后端注册或移除时触发，`added` 表明变更方向。

```ts
'chatluna/memory-backend'(payload: { id: string; added: boolean }): void
```

**分发方式**　`emit`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/memory/memory/src/service.ts)

## 技能和工具 {#skills}

### chatluna/skill-change {#chatluna-skill-change}

技能目录或技能状态变更。事件参数可以省略。

```ts
'chatluna/skill-change'(payload?: SkillChangePayload): void
```

**分发方式**　`emit`　[`@chatluna/skill`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/skill/skill/src/service.ts)

### mcp/servers-change {#mcp-servers-change}

MCP 服务器列表变化。可重新调用 `ctx.mcp.listServers()` 读取状态。

```ts
'mcp/servers-change'(): void
```

**分发方式**　`emit`　[`@chatluna/mcp`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/mcp/mcp/src/index.ts)

### chatluna/subagent-start {#chatluna-subagent-start}

子代理任务启动时触发。

```ts
'chatluna/subagent-start'(hook: SubagentStartHook): void | Promise<void>
```

**分发方式**　`serial`　[`@chatluna/subagent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/subagent/subagent/src/index.ts)

### chatluna/subagent-stop {#chatluna-subagent-stop}

子代理任务停止时触发。

```ts
'chatluna/subagent-stop'(hook: SubagentStopHook): void | Promise<void>
```

**分发方式**　`serial`　[`@chatluna/subagent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/subagent/subagent/src/index.ts)

## 伪装引擎 {#character}

### character/before-turn {#character-before-turn}

在伪装引擎处理回合前触发。返回 `CharacterSkip` 可跳过本轮。

```ts
'character/before-turn'(
  turn: CharacterTurn
): Awaitable<CharacterSkip | void>
```

**分发方式**　`serial`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/engine/character/src/engine.ts)

### character/prepare {#character-prepare}

准备伪装回合时并行通知各扩展。

```ts
'character/prepare'(turn: CharacterTurn): Awaitable<void>
```

**分发方式**　`parallel`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/engine/character/src/engine.ts)

### character/settle {#character-settle}

回合投递结算时触发，可据此更新角色状态。

```ts
'character/settle'(payload: CharacterSettle): Awaitable<void>
```

**分发方式**　`parallel`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/engine/character/src/engine.ts)
