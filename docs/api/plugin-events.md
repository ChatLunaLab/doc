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

```ts twoslash
import type { ScheduleFire } from '@chatluna/schedule'
interface Events {
// ---cut---
'chatluna/schedule-fire'(
  payload: ScheduleFire
): true | void | Promise<true | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/schedule`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/schedule/schedule/src/types.ts)

### chatluna/schedule-change {#chatluna-schedule-change}

任务列表变化时触发。

```ts twoslash
import type { ScheduleChange } from '@chatluna/schedule'
interface Events {
// ---cut---
'chatluna/schedule-change'(payload: ScheduleChange): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/schedule`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/schedule/schedule/src/types.ts)

### chatluna/schedule-categories {#chatluna-schedule-categories}

任务分类变化时触发。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/schedule'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('chatluna/schedule-categories', listener)
```

**分发方式**　`emit`　[`@chatluna/schedule`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/schedule/schedule/src/types.ts)

## 后台任务 {#background}

### chatluna/background-update {#chatluna-background-update}

后台任务状态或进度发生变化，按 ID 重新读取任务。

```ts twoslash
interface Events {
// ---cut---
'chatluna/background-update'(payload: { id: string }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/background`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/background/background/src/service.ts)

### chatluna/background-settle {#chatluna-background-settle}

后台任务结束，`status` 标识完成、失败或取消。

```ts twoslash
import type { BackgroundStatus } from '@chatluna/background'
interface Events {
// ---cut---
'chatluna/background-settle'(payload: {
  id: string
  status: BackgroundStatus
}): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/background`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/background/background/src/service.ts)

## 长期记忆 {#memory}

### memory/resolve-scope {#memory-resolve-scope}

[解析记忆作用域](./memory#resolve-scope)时触发。监听器可以返回调整后的作用域，或调用 `next()` 采用后续监听器的解析结果。

```ts twoslash
import type { MemoryScope } from '@chatluna/memory'
interface Events {
// ---cut---
'memory/resolve-scope'(scope: MemoryScope, next: () => MemoryScope): MemoryScope
// ---cut-after---
}
```

**分发方式**　`waterfall`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/service.ts)

### chatluna/before-memory-write {#chatluna-before-memory-write}

在写入前处理条目和目标作用域。调用 `next()` 继续传递，返回 `undefined` 拒绝本次写入。

```ts twoslash
import type { MemoryWriteEvent } from '@chatluna/memory'
interface Events {
// ---cut---
'chatluna/before-memory-write'(
  payload: MemoryWriteEvent,
  next: () => Promise<MemoryWriteEvent | undefined> | MemoryWriteEvent | undefined
): Promise<MemoryWriteEvent | undefined> | MemoryWriteEvent | undefined
// ---cut-after---
}
```

**分发方式**　`waterfall`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/service.ts)

### chatluna/memory-change {#chatluna-memory-change}

记忆条目发生变化时触发。

```ts twoslash
import type { MemoryChange } from '@chatluna/memory'
interface Events {
// ---cut---
'chatluna/memory-change'(change: MemoryChange): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/service.ts)

### chatluna/memory-job {#chatluna-memory-job}

记忆维护任务状态更新时触发。

```ts twoslash
import type { MemoryJob } from '@chatluna/memory'
interface Events {
// ---cut---
'chatluna/memory-job'(job: MemoryJob): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/service.ts)

### chatluna/memory-backend {#chatluna-memory-backend}

记忆后端注册或移除时触发，`added` 表明变更方向。

```ts twoslash
interface Events {
// ---cut---
'chatluna/memory-backend'(payload: { id: string; added: boolean }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/service.ts)

### chatluna/memory-feedback {#chatluna-memory-feedback}

记忆反馈或记忆规则发生变化后触发，例如用户要求忽略某类信息。读取记忆条目的变更时，请监听 [`chatluna/memory-change`](#chatluna-memory-change)。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/memory'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('chatluna/memory-feedback', listener)
```

**分发方式**　`emit`　[`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/feedback/service.ts)

## 技能和工具 {#skills}

### chatluna/skill-change {#chatluna-skill-change}

技能目录或技能状态变更。事件参数可以省略。

```ts twoslash
import type { SkillChangePayload } from '@chatluna/skill'
interface Events {
// ---cut---
'chatluna/skill-change'(payload?: SkillChangePayload): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/skill`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/skill/skill/src/service.ts)

### chatluna/skill-check {#chatluna-skill-check}

从市场[安装或更新技能](./skills#install)并写入文件后触发。`payload.name` 为技能名，`by` 记录操作者。检查器可以返回含 `errors` 和可选 `warnings` 的报告。

```ts twoslash
import type { SkillCheckPayload, SkillCheckReport } from '@chatluna/skill'
interface Events {
// ---cut---
'chatluna/skill-check'(
  payload: SkillCheckPayload
): SkillCheckReport | undefined | Promise<SkillCheckReport | undefined>
// ---cut-after---
}
```

**分发方式**　`bail`　[`@chatluna/skill`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/skill/skill/src/service.ts)

### chatluna/skill-proposal {#chatluna-skill-proposal}

自动提议插件根据步骤记录生成一份技能提议后触发。`proposal` 包含建议的名称、原因和出现次数，`at` 是提议时间。是否生成草稿由 `autoDraft` 控制。

```ts twoslash
import type { SkillProposalEvent } from '@chatluna/skill-forge-auto'
interface Events {
// ---cut---
'chatluna/skill-proposal'(payload: SkillProposalEvent): void
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/skill-forge-auto`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/skill/skill-forge-auto/src/index.ts)

### search/change {#search-change}

[搜索服务](./search)的提供商或全局设置变化时触发。此时可以重新查询可用的搜索来源。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/search'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('search/change', listener)
```

**分发方式**　`emit`　[`@chatluna/search`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/search/search/src/service.ts)

### mcp/servers-change {#mcp-servers-change}

MCP 服务器的注册、连接状态或工具列表发生变化时触发。收到 `change.id` 时，可直接用 [`ctx.mcp.toolsOf(change.id)`](./mcp#tools-of) 读取该服务器的最新工具列表。没有传入 `change` 时，重新读取[所有服务器](./mcp#list-servers)。

```ts twoslash
interface Events {
// ---cut---
'mcp/servers-change'(change?: { id: string }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/mcp`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/mcp/mcp/src/service.ts)

### chatluna/subagent-start {#chatluna-subagent-start}

子代理任务启动时触发。

```ts twoslash
import type { SubagentStartHook } from '@chatluna/subagent'
interface Events {
// ---cut---
'chatluna/subagent-start'(hook: SubagentStartHook): void | Promise<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/subagent`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/subagent/subagent/src/index.ts)

### chatluna/subagent-stop {#chatluna-subagent-stop}

子代理任务停止时触发。

```ts twoslash
import type { SubagentStopHook } from '@chatluna/subagent'
interface Events {
// ---cut---
'chatluna/subagent-stop'(hook: SubagentStopHook): void | Promise<void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/subagent`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/subagent/subagent/src/index.ts)

## 平台消息 {#platform}

### adapters/change {#adapters-change}

适配器注册表的内容发生变化时触发。需要更新平台列表时，重新读取 [`catalog()`](./adapters#catalog)。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/platform'
declare const ctx: Context
declare function listener(): void
// ---cut---
ctx.on('adapters/change', listener)
```

**分发方式**　`emit`　[`@chatluna/platform`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/platform/core/src/service.ts)

### adapters/login-change {#adapters-login-change}

扫码进度发生变化时触发。传入 `attemptId` 时，只需刷新[这一次登录](./adapters#login)的状态。

```ts twoslash
interface Events {
// ---cut---
'adapters/login-change'(attemptId?: string): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/platform`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/platform/core/src/login/attempt.ts)

### adapters/before-grant-owner {#adapters-before-grant-owner}

平台支持识别扫码人，并且用户在登录时明确选择授予所有者权限后，机器人连接成功时会触发此事件。内置引导插件将扫码人设为所有者后返回 `true`。返回 `undefined` 让其他监听器继续处理，`false` 会停止分发。

```ts twoslash
interface Events {
// ---cut---
'adapters/before-grant-owner'(event: {
  entryId: string
  platform: string
  selfId: string
  owner: { user: string; name?: string }
  grantOwner: boolean
}): Promise<boolean | undefined>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/platform`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/platform/core/src/login/attempt.ts#L223)

:::info 类型声明
`@chatluna/platform` 的 `alpha.3` 到 `alpha.5` 版本中都保留了旧的 `lib/login.d.ts`。TypeScript 会优先读取这个文件，因此编辑器可能提示找不到 `adapters/before-grant-owner`。这些版本的运行时都支持该事件，签名见包内的 `lib/login/attempt.d.ts`。
:::

### chatluna/adapter-login {#chatluna-adapter-login}

上述授权处理结束后，平台服务会用同一份事件数据通知监听器。`selfId` 表示机器人账号，`owner` 表示扫码人。`grantOwner` 记录登录时的授权选择，实际授权结果由登录会话中的 `ownerGranted` 表示。

```ts twoslash
interface Events {
// ---cut---
'chatluna/adapter-login'(event: {
  entryId: string
  platform: string
  selfId: string
  owner: { user: string; name?: string }
  grantOwner: boolean
}): void
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/platform`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/platform/core/src/login/attempt.ts#L225)

### chatluna/identity-change {#chatluna-identity-change}

账号关联发生变化或绑定码被取消时触发。控制台可据此更新同一用户关联的各个平台账号。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/identity'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('chatluna/identity-change', listener)
```

**分发方式**　`emit`　[`@chatluna/identity`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/platform/identity/src/service.ts)

### chat/assignee-changed {#chat-assignee-changed}

负责回复某个频道的机器人发生变化时触发。`platform` 和 `channelId` 标识频道，`previous` 和 `current` 分别是变更前后的机器人账号。

```ts twoslash
import type { ChatAssigneeChange } from '@chatluna/assignee'
interface Events {
// ---cut---
'chat/assignee-changed'(change: ChatAssigneeChange): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/assignee`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/chat/assignee/src/index.ts)

## 媒体生成 {#generation}

调用 `ctx.chatluna.image.generate()` 或 `ctx.chatluna.tts.generate()` 时，对应的插件会依次派发生成前后的事件。在任一阶段返回 `{ block: '原因' }` 都会中止这次调用。直接调用模型运行时的绘图或语音接口会跳过这组插件事件。

### chat/before-draw {#chat-before-draw}

向绘图模型发送请求前触发。可以调整 `prompt`、`size`、`n` 和输入图片 `images`。

```ts twoslash
import type { DrawEvent, GenerationVerdict } from '@chatluna/draw'
interface Events {
// ---cut---
'chat/before-draw'(event: DrawEvent): GenerationVerdict | Promise<GenerationVerdict>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/draw`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/chat/draw/src/service.ts)

在 `chat/before-draw` 中可以修改 `negativePrompt`、`seed` 和 `providerOptions`。例如，为没有指定随机种子的调用设置默认值。

```ts twoslash
import type {} from '@chatluna/draw'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('chat/before-draw', event => {
  event.seed ??= 42
})
```

`seed: 0` 是有效值。各提供商支持的参数见 [`ctx.chatluna.draw()`](./chatluna#draw)。

### chat/after-draw {#chat-after-draw}

绘图结果返回后触发。`event.result` 包含生成的图片和文字。启用临时文件服务时，此时内联图片已转为存储引用。

```ts twoslash
import type { DrawResultEvent, GenerationVerdict } from '@chatluna/draw'
interface Events {
// ---cut---
'chat/after-draw'(event: DrawResultEvent): GenerationVerdict | Promise<GenerationVerdict>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/draw`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/chat/draw/src/service.ts)

### chat/before-speak {#chat-before-speak}

语音合成前触发。可以读取或修改 `text`、`voice` 和 `speed`。

```ts twoslash
import type { GenerationVerdict, SpeakEvent } from '@chatluna/tts'
interface Events {
// ---cut---
'chat/before-speak'(event: SpeakEvent): GenerationVerdict | Promise<GenerationVerdict>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/tts`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/chat/tts/src/service.ts)

### chat/after-speak {#chat-after-speak}

语音合成后触发。`event.result` 包含本次合成结果。

```ts twoslash
import type { GenerationVerdict, SpeakResultEvent } from '@chatluna/tts'
interface Events {
// ---cut---
'chat/after-speak'(event: SpeakResultEvent): GenerationVerdict | Promise<GenerationVerdict>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/tts`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/chat/tts/src/service.ts)

## 工作区 {#workspace}

### chatluna/computer-machines-change {#chatluna-computer-machines-change}

运行环境注册或移除时触发。可以重新读取[环境列表](./computer)。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/computer'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('chatluna/computer-machines-change', listener)
```

**分发方式**　`emit`　[`@chatluna/computer`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/computer/computer/src/service.ts)

### chatluna/fs-change {#chatluna-fs-change}

通过运行环境的文件接口写入或删除文件时触发。`machine` 和 `path` 标识目标。普通写入通过 `data` 携带文件内容。流式写入会传入 `streamed: true`，此时可以从同一台机器读取已保存的文件。`origin` 为 `user` 时表示用户操作，为 `undo` 时表示撤销操作。

```ts twoslash
import type { Machine } from '@chatluna/computer'
interface Events {
// ---cut---
'chatluna/fs-change'(
  payload: {
    path: string
    machine: Machine
    agent?: object | undefined
    origin?: 'user' | 'undo' | undefined
  } & (
    | { kind: 'write'; data: Uint8Array | string; streamed?: false }
    | { kind: 'write'; streamed: true; data?: undefined }
    | { kind: 'remove' }
  )
): void | Promise<void>
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/computer`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/computer/computer/src/types.ts)

### chatluna/fs-file-change {#chatluna-fs-file-change}

文件历史插件把变更写入会话日志后触发。`op` 为 `write` 或 `remove`。界面可以根据 `sessionId` 和 `path` 只更新受影响的文件。

```ts twoslash
import type { FileChangeData } from '@chatluna/computer-history'
interface Events {
// ---cut---
'chatluna/fs-file-change'(payload: {
  sessionId: string
  path: string
  op: FileChangeData['op']
}): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/computer-history`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/computer/computer-history/src/service.ts)

## 轨迹回放 {#replay}

这两个事件都由 `@chatluna/trace-webui` 分发，监听器不接收参数。在 alpha.5 中，事件声明位于 `lib/replay-routes.d.ts`。如果 TypeScript 没有加载这个文件，可以在插件中[扩展 Cordis 的 `Events` 接口](/guide/plugin/events#custom-events)。

```ts twoslash
import 'cordis'

declare module 'cordis' {
  interface Events {
    'traces/replay-lifecycle'(): void
    'traces/replay-progress'(): void
  }
}
```

### traces/replay-lifecycle {#traces-replay-lifecycle}

创建回放实验、保存备注、结束或移除实验时触发。实验列表 `replay.experiments` 监听这个事件。

```ts twoslash
import type { Context } from 'cordis'
declare module 'cordis' {
  interface Events {
    'traces/replay-lifecycle'(): void
  }
}
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('traces/replay-lifecycle', listener)
```

**分发方式**　`emit`　[`@chatluna/trace-webui`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/trace/trace-webui/src/replay-routes.ts)

### traces/replay-progress {#traces-replay-progress}

正在回放的实验产生新输出时触发。单个实验的详情 `replay.experiment` 同时监听这个事件和 `traces/replay-lifecycle`，因此可以在回放结束前显示部分结果。

```ts twoslash
import type { Context } from 'cordis'
declare module 'cordis' {
  interface Events {
    'traces/replay-progress'(): void
  }
}
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('traces/replay-progress', listener)
```

**分发方式**　`emit`　[`@chatluna/trace-webui`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/trace/trace-webui/src/replay-routes.ts)

### usage/recorded {#usage-recorded}

写入或更新用量记录时触发。同一条记录可能收到多次通知，按记录 ID 更新统计即可。

```ts twoslash
import type { UsageRow } from '@chatluna/trace-billing'
interface Events {
// ---cut---
'usage/recorded'(row: UsageRow): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/trace-billing`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/trace/trace-billing/src/index.ts)

## 伪装引擎 {#character}

### character/before-turn {#character-before-turn}

在伪装引擎处理回合前触发。返回 `CharacterSkip` 可跳过本轮。

```ts twoslash
import type { CharacterSkip, CharacterTurn } from '@chatluna/character'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'character/before-turn'(
  this: CharacterTurn,
  turn: CharacterTurn
): Awaitable<CharacterSkip | void>
// ---cut-after---
}
```

**分发方式**　`serial`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/engine.ts)

伪装引擎分别在回合准备和投递结算时并行调用扩展。监听器抛出的异常会写入日志，其他监听器已经写入的结果仍然有效。详见[投递结算](/architecture/character#settlement)。

### character/prepare {#character-prepare}

准备伪装回合时并行通知各扩展。

```ts twoslash
import type { CharacterTurn } from '@chatluna/character'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'character/prepare'(this: CharacterTurn, turn: CharacterTurn): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/engine.ts)

### character/settle {#character-settle}

[投递结算](/architecture/character#settlement)时触发。`payload.delivery` 包含实际发送的消息数、动作和失败状态。以上三个角色事件都按当前 Agent 筛选监听器，普通函数中的 `this` 指向本轮的 `CharacterTurn`。

```ts twoslash
import type { CharacterSettle, CharacterTurn } from '@chatluna/character'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'character/settle'(this: CharacterTurn, payload: CharacterSettle): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/engine.ts)

### character/resolve-chat-memory {#character-resolve-chat-memory}

解析会话记忆所用的 `conversationKey` 和 `presetId`。可以在这里将多条路由映射到同一份角色记忆。

```ts twoslash
import type { CharacterChatMemoryTarget } from '@chatluna/character'
interface Events {
// ---cut---
'character/resolve-chat-memory'(
  target: CharacterChatMemoryTarget,
  next: () => CharacterChatMemoryTarget
): CharacterChatMemoryTarget
// ---cut-after---
}
```

**分发方式**　`waterfall`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/service.ts)

### character/resolve-person {#character-resolve-person}

解析人物标识。印象、昵称和好感度使用解析后的 `preset`、`platform` 和 `userId` 查找对应记录。

```ts twoslash
import type { PersonKey } from '@chatluna/character'
interface Events {
// ---cut---
'character/resolve-person'(person: PersonKey, next: () => PersonKey): PersonKey
// ---cut-after---
}
```

**分发方式**　`waterfall`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/service.ts)

### chatluna-character/status-change {#chatluna-character-status-change}

角色变量写入后触发。`scope` 和 `subject` 指出变量属于谁。`previous` 和 `value` 分别是之前的值和实际写入的值。

```ts twoslash
import type { VariableScope } from '@chatluna/character'
interface Events {
// ---cut---
'chatluna-character/status-change'(payload: {
  conversationKey: string
  key: string
  scope: VariableScope
  subject: string
  value: unknown
  previous: unknown
}): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/service.ts)

### chatluna-character/mute {#chatluna-character-mute}

为指定会话设置静默时间后触发。`until` 是生效的截止时间。已有静默期限更晚时，保留原期限。

```ts twoslash
interface Events {
// ---cut---
'chatluna-character/mute'(payload: {
  conversationKey: string
  until: number
  reason: string
}): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/character`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/service.ts)
