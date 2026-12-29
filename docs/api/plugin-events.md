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

**分发方式**　`serial`　[`@chatluna/schedule`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/schedule/schedule/src/types.ts)

### chatluna/schedule-change {#chatluna-schedule-change}

任务列表变化时触发。

```ts
'chatluna/schedule-change'(payload: ScheduleChange): void
```

**分发方式**　`emit`　[`@chatluna/schedule`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/schedule/schedule/src/types.ts)

### chatluna/schedule-categories {#chatluna-schedule-categories}

任务分类变化时触发。

```ts
'chatluna/schedule-categories'(): void
```

**分发方式**　`emit`　[`@chatluna/schedule`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/schedule/schedule/src/types.ts)

## 后台任务 {#background}

### chatluna/background-update {#chatluna-background-update}

后台任务状态或进度发生变化，按 ID 重新读取任务。

```ts
'chatluna/background-update'(payload: { id: string }): void
```

**分发方式**　`emit`　[`@chatluna/background`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/background/background/src/service.ts)

### chatluna/background-settle {#chatluna-background-settle}

后台任务结束，`status` 标识完成、失败或取消。

```ts
'chatluna/background-settle'(payload: {
  id: string
  status: BackgroundStatus
}): void
```

**分发方式**　`emit`　[`@chatluna/background`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/background/background/src/service.ts)

## 长期记忆 {#memory}

### memory/resolve-scope {#memory-resolve-scope}

[解析记忆作用域](./memory#resolve-scope)时触发。监听器可以返回调整后的作用域，或调用 `next()` 采用后续监听器的解析结果。

```ts
'memory/resolve-scope'(scope: MemoryScope, next: () => MemoryScope): MemoryScope
```

**分发方式**　`waterfall`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/memory/memory/src/service.ts)

### chatluna/before-memory-write {#chatluna-before-memory-write}

在写入前处理条目和目标作用域。调用 `next()` 继续传递，返回 `undefined` 拒绝本次写入。

```ts
'chatluna/before-memory-write'(
  payload: MemoryWriteEvent,
  next: () => Promise<MemoryWriteEvent | undefined> | MemoryWriteEvent | undefined
): Promise<MemoryWriteEvent | undefined> | MemoryWriteEvent | undefined
```

**分发方式**　`waterfall`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/memory/memory/src/service.ts)

### chatluna/memory-change {#chatluna-memory-change}

记忆条目发生变化时触发。

```ts
'chatluna/memory-change'(change: MemoryChange): void
```

**分发方式**　`emit`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/memory/memory/src/service.ts)

### chatluna/memory-job {#chatluna-memory-job}

记忆维护任务状态更新时触发。

```ts
'chatluna/memory-job'(job: MemoryJob): void
```

**分发方式**　`emit`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/memory/memory/src/service.ts)

### chatluna/memory-backend {#chatluna-memory-backend}

记忆后端注册或移除时触发，`added` 表明变更方向。

```ts
'chatluna/memory-backend'(payload: { id: string; added: boolean }): void
```

**分发方式**　`emit`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/memory/memory/src/service.ts)

### chatluna/memory-feedback {#chatluna-memory-feedback}

记忆反馈或记忆规则发生变化后触发，例如用户要求忽略某类信息。读取记忆条目的变更时，请监听 [`chatluna/memory-change`](#chatluna-memory-change)。

```ts
'chatluna/memory-feedback'(): void
```

**分发方式**　`emit`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/memory/memory/src/feedback.ts)

## 技能和工具 {#skills}

### chatluna/skill-change {#chatluna-skill-change}

技能目录或技能状态变更。事件参数可以省略。

```ts
'chatluna/skill-change'(payload?: SkillChangePayload): void
```

**分发方式**　`emit`　[`@chatluna/skill`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/skill/skill/src/service.ts)

### chatluna/skill-check {#chatluna-skill-check}

从市场[安装或更新技能](./skills#install)并写入文件后触发。`payload.name` 为技能名，`by` 记录操作者。检查器可以返回含 `errors` 和可选 `warnings` 的报告。

```ts
'chatluna/skill-check'(
  payload: SkillCheckPayload
): SkillCheckReport | undefined | Promise<SkillCheckReport | undefined>
```

**分发方式**　`bail`　[`@chatluna/skill`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/skill/skill/src/service.ts)

### chatluna/skill-proposal {#chatluna-skill-proposal}

自动提议插件根据步骤记录生成一份技能提议后触发。`proposal` 包含建议的名称、原因和出现次数，`at` 是提议时间。是否生成草稿由 `autoDraft` 控制。

```ts
'chatluna/skill-proposal'(payload: SkillProposalEvent): void
```

**分发方式**　`parallel`　[`@chatluna/skill-forge-auto`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/skill/skill-forge-auto/src/index.ts)

### search/change {#search-change}

[搜索服务](./search)的提供商或全局设置变化时触发。此时可以重新查询可用的搜索来源。

```ts
'search/change'(): void
```

**分发方式**　`emit`　[`@chatluna/search`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/search/search/src/service.ts)

### mcp/servers-change {#mcp-servers-change}

MCP 服务器的注册、连接状态或工具列表发生变化时触发。可调用 [`ctx.mcp.listServers()`](./mcp#list-servers) 读取连接状态，或用 [`ctx.mcp.listTools()`](./mcp#list-tools) 更新工具目录。

```ts
'mcp/servers-change'(): void
```

**分发方式**　`emit`　[`@chatluna/mcp`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/mcp/mcp/src/index.ts)

### chatluna/subagent-start {#chatluna-subagent-start}

子代理任务启动时触发。

```ts
'chatluna/subagent-start'(hook: SubagentStartHook): void | Promise<void>
```

**分发方式**　`serial`　[`@chatluna/subagent`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/subagent/subagent/src/index.ts)

### chatluna/subagent-stop {#chatluna-subagent-stop}

子代理任务停止时触发。

```ts
'chatluna/subagent-stop'(hook: SubagentStopHook): void | Promise<void>
```

**分发方式**　`serial`　[`@chatluna/subagent`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/subagent/subagent/src/index.ts)

## 平台消息 {#platform}

### chatluna/adapter-login {#chatluna-adapter-login}

扫码登录流程识别出扫码人后，平台服务会提供机器人账号 `selfId` 和扫码人 `owner`。引导插件只在 `grantOwner === true` 时将该用户添加为实例所有者。

```ts
'chatluna/adapter-login'(event: {
  entryId: string
  platform: string
  selfId: string
  owner: { user: string; name?: string }
  grantOwner?: boolean
}): void
```

**分发方式**　`parallel`　[`@chatluna/platform`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/platform/core/src/login.ts)

### chatluna/identity-change {#chatluna-identity-change}

账号关联发生变化或绑定码被取消时触发。控制台可据此更新同一用户关联的各个平台账号。

```ts
'chatluna/identity-change'(): void
```

**分发方式**　`emit`　[`@chatluna/identity`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/platform/identity/src/service.ts)

### chat/assignee-changed {#chat-assignee-changed}

负责回复某个频道的机器人发生变化时触发。`platform` 和 `channelId` 标识频道，`previous` 和 `current` 分别是变更前后的机器人账号。

```ts
'chat/assignee-changed'(change: ChatAssigneeChange): void
```

**分发方式**　`emit`　[`@chatluna/assignee`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/chat/assignee/src/index.ts)

## 媒体生成 {#generation}

调用 `ctx.draw.generate()` 或 `ctx.speak.generate()` 时，对应的插件会依次派发生成前后的事件。在任一阶段返回 `{ block: '原因' }` 都会中止这次调用。直接调用模型运行时的绘图或语音接口会跳过这组插件事件。

### chat/before-draw {#chat-before-draw}

向绘图模型发送请求前触发。可以调整 `prompt`、`size`、`n` 和输入图片 `images`。

```ts
'chat/before-draw'(event: DrawEvent): GenerationVerdict | Promise<GenerationVerdict>
```

**分发方式**　`serial`　[`@chatluna/draw`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/chat/draw/src/service.ts)

### chat/after-draw {#chat-after-draw}

绘图结果返回后触发。`event.result` 包含生成的图片和文字。启用临时文件服务时，此时内联图片已转为存储引用。

```ts
'chat/after-draw'(event: DrawResultEvent): GenerationVerdict | Promise<GenerationVerdict>
```

**分发方式**　`serial`　[`@chatluna/draw`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/chat/draw/src/service.ts)

### chat/before-speak {#chat-before-speak}

语音合成前触发。可以读取或修改 `text`、`voice` 和 `speed`。

```ts
'chat/before-speak'(event: SpeakEvent): GenerationVerdict | Promise<GenerationVerdict>
```

**分发方式**　`serial`　[`@chatluna/tts`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/chat/tts/src/service.ts)

### chat/after-speak {#chat-after-speak}

语音合成后触发。`event.result` 包含本次合成结果。

```ts
'chat/after-speak'(event: SpeakResultEvent): GenerationVerdict | Promise<GenerationVerdict>
```

**分发方式**　`serial`　[`@chatluna/tts`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/chat/tts/src/service.ts)

## 工作区 {#workspace}

### chatluna/computer-machines-change {#chatluna-computer-machines-change}

运行环境注册或移除时触发。可以重新读取[环境列表](./computer)。

```ts
'chatluna/computer-machines-change'(): void
```

**分发方式**　`emit`　[`@chatluna/computer`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/computer/computer/src/index.ts)

### chatluna/fs-change {#chatluna-fs-change}

通过运行环境的文件接口写入或删除文件时触发。`machine` 和 `path` 标识目标，写入事件还包含 `data`。

```ts
'chatluna/fs-change'(
  payload: { path: string; machine: Machine; agent?: object | undefined } & (
    | { kind: 'write'; data: Uint8Array | string }
    | { kind: 'remove' }
  )
): void | Promise<void>
```

**分发方式**　`parallel`　[`@chatluna/computer`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/computer/computer/src/types.ts)

### chatluna/fs-file-change {#chatluna-fs-file-change}

文件历史插件把变更写入会话日志后触发。`op` 为 `write` 或 `remove`。界面可以根据 `sessionId` 和 `path` 只更新受影响的文件。

```ts
'chatluna/fs-file-change'(payload: {
  sessionId: string
  path: string
  op: FileChangeData['op']
}): void
```

**分发方式**　`emit`　[`@chatluna/computer-history`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/computer/computer-history/src/service.ts)

## 轨迹回放 {#replay}

### traces/replay-lifecycle {#traces-replay-lifecycle}

回放实验创建、状态改变或移除时触发。只关心实验列表的插件可以监听这个事件。

```ts
'traces/replay-lifecycle'(): void
```

**分发方式**　`emit`　[`@chatluna/trace-webui`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/trace/trace-webui/src/replay-routes.ts)

### traces/replay-progress {#traces-replay-progress}

回放中的输出更新时触发。需要实时展示结果的组件可以同时监听这两个事件。

```ts
'traces/replay-progress'(): void
```

**分发方式**　`emit`　[`@chatluna/trace-webui`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/trace/trace-webui/src/replay-routes.ts)

### usage/recorded {#usage-recorded}

写入或更新用量记录时触发。同一条记录可能收到多次通知，按记录 ID 更新统计即可。

```ts
'usage/recorded'(row: UsageRow): void
```

**分发方式**　`emit`　[`@chatluna/trace-billing`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/trace/trace-billing/src/index.ts)

## 伪装引擎 {#character}

### character/before-turn {#character-before-turn}

在伪装引擎处理回合前触发。返回 `CharacterSkip` 可跳过本轮。

```ts
'character/before-turn'(
  turn: CharacterTurn
): Awaitable<CharacterSkip | void>
```

**分发方式**　`serial`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/engine/character/src/engine.ts)

### character/prepare {#character-prepare}

准备伪装回合时并行通知各扩展。

```ts
'character/prepare'(turn: CharacterTurn): Awaitable<void>
```

**分发方式**　`parallel`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/engine/character/src/engine.ts)

### character/settle {#character-settle}

回合投递结算时触发，可据此更新角色状态。

```ts
'character/settle'(payload: CharacterSettle): Awaitable<void>
```

**分发方式**　`parallel`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/engine/character/src/engine.ts)

### character/resolve-chat-memory {#character-resolve-chat-memory}

解析会话记忆所用的 `conversationKey` 和 `presetId`。可以在这里将多条路由映射到同一份角色记忆。

```ts
'character/resolve-chat-memory'(
  target: CharacterChatMemoryTarget,
  next: () => CharacterChatMemoryTarget
): CharacterChatMemoryTarget
```

**分发方式**　`waterfall`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/engine/character/src/service.ts)

### character/resolve-person {#character-resolve-person}

解析人物标识。印象、昵称和好感度使用解析后的 `preset`、`platform` 和 `userId` 查找对应记录。

```ts
'character/resolve-person'(person: PersonKey, next: () => PersonKey): PersonKey
```

**分发方式**　`waterfall`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/engine/character/src/service.ts)

### chatluna-character/status-change {#chatluna-character-status-change}

角色变量写入后触发。`scope` 和 `subject` 指出变量属于谁。`previous` 和 `value` 分别是之前的值和实际写入的值。

```ts
'chatluna-character/status-change'(payload: {
  conversationKey: string
  key: string
  scope: VariableScope
  subject: string
  value: unknown
  previous: unknown
}): void
```

**分发方式**　`emit`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/engine/character/src/service.ts)

### chatluna-character/mute {#chatluna-character-mute}

为指定会话设置静默时间后触发。`until` 是生效的截止时间。已有静默期限更晚时，保留原期限。

```ts
'chatluna-character/mute'(payload: {
  conversationKey: string
  until: number
  reason: string
}): void
```

**分发方式**　`emit`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/engine/character/src/service.ts)
