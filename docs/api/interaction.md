# 交互服务 {#interaction}

:::info 参考
`ctx.chatluna.interaction` 由 [`@chatluna/interaction`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/interaction/core/src/index.ts) 提供。

- [插件接口](./http-plugins)
- [控制台交互事件](./runtime-events#interaction)
:::

交互服务将问题发往目标路由，通过请求 ID 关联回答和组件操作。

## ctx.chatluna.interaction.ask() {#ask}

发起交互并等待回答。`route` 可使用路由对象或字符串标识，`spec` 描述问题。

**类型**

```ts twoslash
import type { AskAnswer, AskOptions, AskSpec } from '@chatluna/interaction'
import type { ConversationRoute } from '@chatluna/protocol'
interface ChatlunaInteraction {
// ---cut---
ask(
  route: ConversationRoute | string,
  spec: AskSpec,
  options?: AskOptions
): Promise<AskAnswer>
// ---cut-after---
}
```

## ctx.chatluna.interaction.askForAgent() {#ask-for-agent}

向当前代理所在的会话提问。依次从当前执行主体、`agent.options.location`、`agent.options.actor` 取得路由。提问会随代理或调用方的 `AbortSignal` 一起取消。

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { AskAnswer, AskOptions, AskSpec } from '@chatluna/interaction'
interface ChatlunaInteraction {
// ---cut---
askForAgent(agent: Agent, spec: AskSpec, options?: AskOptions): Promise<AskAnswer>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type {} from '@chatluna/interaction'
import type { Context } from 'cordis'
declare const agent: Agent
declare const ctx: Context
// ---cut---
const answer = await ctx.chatluna.interaction.askForAgent(agent, {
  title: '选择导出格式',
  options: [
    { id: 'text', label: '纯文本' },
    { id: 'markdown', label: 'Markdown' }
  ]
})
if (answer.kind === 'option') console.log(answer.id)
```

## AskAnswer {#answer}

单选结果为 `option` 和 `id`，多选结果为 `options` 和 `ids`。自由输入返回 `text`，组件交互返回 `widget` 和相应的 `action`。

当 `kind` 为 `cancelled` 时，可以读取可选的 `reason` 判断原因。

- `aborted`　代理或调用方中止了请求。
- `timeout`　等待回答超时。`ask()` 默认等待 60 秒，可以通过 `timeoutMs` 调整。工具 `ask_user` 默认传入 300 秒。权限审批使用单独的 [`askTimeout`](./permissions#delivered)。
- `skipped`　用户主动跳过了问题。
- `unavailable`　缺少可用路由或渲染器等，无法发起交互。

## ctx.chatluna.interaction.pendingList() {#pending-list}

列出待处理的交互请求。可以按路由键、请求 ID 或主体筛选。

**类型**

```ts twoslash
import type { PendingInteractionView } from '@chatluna/interaction'
interface ChatlunaInteraction {
// ---cut---
pendingList(filter?: {
  routeKey?: string
  id?: string
  principal?: string
}): PendingInteractionView[]
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/interaction'
import type { Context } from 'cordis'
declare const routeKey: string
declare const ctx: Context
// ---cut---
const pending = ctx.chatluna.interaction.pendingList({ routeKey })
```

## ctx.chatluna.interaction.respond() {#respond}

提交回答。可用 `filter` 验证回答与待处理请求的对应关系。布尔返回值表示是否接受该回答。

**类型**

```ts twoslash
import type { AnswerFilter, AskAnswer } from '@chatluna/interaction'
interface ChatlunaInteraction {
// ---cut---
respond(answer: AskAnswer, filter?: AnswerFilter): Promise<boolean>
// ---cut-after---
}
```

## ctx.chatluna.interaction.register() {#register}

`register()` 注册渲染器。`act()` 将指定组件的动作及其负载交给相应的处理器。

**类型**

```ts twoslash
import type { AnswerFilter, InteractionRenderer, WidgetActionResult } from '@chatluna/interaction'
import type { Disposable } from 'cordis'
interface ChatlunaInteraction {
// ---cut---
register(key: string, renderer: InteractionRenderer): Disposable
act(
  id: string,
  action: string,
  payload?: Record<string, unknown>,
  filter?: AnswerFilter
): Promise<WidgetActionResult>
// ---cut-after---
}
```
