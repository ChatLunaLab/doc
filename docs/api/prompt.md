# 提示词渲染 {#prompt}

:::info 参考
`ctx.chatluna.prompt` 由 [`@chatluna/prompt`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/prompt/core/src/index.ts) 提供。

- [模板变量](/guide/extend/variables)
- [提示词组装](/architecture/prompts)
:::

提示词服务将区块放入 `system`、`context` 和 `input` 三个分区。变量提供者在模板渲染时读取环境。

## ctx.chatluna.prompt.block() {#block}

注册提示词区块。`id` 标识区块，`zone` 指定分区，`order` 控制顺序。`content` 接受 `ChatContent`，也可以是按渲染环境返回该值的同步或异步函数。

**类型**

```ts twoslash
import type { PromptBlock } from '@chatluna/prompt'
import type { Disposable } from 'cordis'
interface PromptService {
// ---cut---
block(block: PromptBlock): Disposable
// ---cut-after---
}
```

`ChatContent` 可以是字符串，也可以是只读的 `ChatBlock` 数组。`system` 分区中角色为 `user` 或 `assistant` 的区块会保留文件等内容块。系统指令和 `context` 最终渲染为文本。

`system` 和 `context` 默认按原文处理。使用模板变量时指定 `template: true`。对于前置消息，模板只作用于文本块。`input` 必须是字符串，在注册时按模板解析。请在模板顶层保留一个 `{prompt}`。缺少该位置会抛出错误，写了多个时会记录警告并采用第一个。

**示例**

```ts twoslash
import type {} from '@chatluna/prompt'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.chatluna.prompt.block({
  id: 'translation:format',
  zone: 'system',
  order: 10,
  content: '保留原文中的代码块。'
})
```

**参考**　[添加前置消息](/guide/extend/prompts#prelude) · [预设中的附件](/architecture/prompts#media)

## ctx.chatluna.prompt.variable() {#variable}

注册变量或带参数的函数。`zones` 限定变量可以出现的分区。系统分区禁止使用声明为 `mutable: true` 的变量。`catalog()` 返回已注册变量的元数据。

**类型**

```ts twoslash
import type { VariableDeclaration, VariableInfo, VariableProvider } from '@chatluna/prompt'
import type { Disposable } from 'cordis'
interface PromptService {
// ---cut---
variable(
  declaration: VariableDeclaration,
  provider: VariableProvider
): Disposable
catalog(): VariableInfo[]
// ---cut-after---
}
```

## ctx.chatluna.prompt.environment() {#environment}

注册环境构建回调。`environmentOf()` 从基础字段开始按顺序合并各回调的结果。合并发生在顶层，修改 `extra` 时要保留已有字段。

**类型**

```ts twoslash
import type { EnvironmentContributor, PromptEnvironment, PromptEnvironmentPatch } from '@chatluna/prompt'
import type { Disposable } from 'cordis'
interface PromptService {
// ---cut---
environment(contributor: EnvironmentContributor): Disposable
environmentOf(base: PromptEnvironmentPatch): Promise<PromptEnvironment>
// ---cut-after---
}
```

## ctx.chatluna.prompt.parse() {#parse}

`parse()` 将源字符串编译成可复用的模板。`check()` 检查某个分区中变量的可用性，返回诊断列表。

**类型**

```ts twoslash
import type { PromptEnvironment, PromptZone } from '@chatluna/prompt'
import type { Template, TemplateDiagnostic } from '@chatluna/prompt-template'
interface PromptService {
// ---cut---
parse(source: string): Template
check(
  source: string | Template,
  zone: PromptZone,
  env?: PromptEnvironment
): TemplateDiagnostic[]
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/prompt'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const template = ctx.chatluna.prompt.parse('当前群聊：{club_name}')
const diagnostics = ctx.chatluna.prompt.check(template, 'context')
```

## ctx.chatluna.prompt.render() {#render}

传入模板和渲染选项时，返回单个模板的文本结果。传入组装请求或省略参数时，返回整份提示词。

**类型**

```ts twoslash
import type { PromptRenderRequest, RenderOptions, RenderResult, RenderedPrompt } from '@chatluna/prompt'
import type { Template } from '@chatluna/prompt-template'
interface PromptService {
// ---cut---
render(
  source: string | Template,
  options: RenderOptions
): Promise<RenderResult>
render(request?: PromptRenderRequest): Promise<RenderedPrompt>
// ---cut-after---
}
```

`system` 是系统指令，`prelude` 是前置消息。`contexts` 保留各个上下文区块。`input(message)` 在实际输入到达后执行输入模板。

**示例**

```ts twoslash
import type {} from '@chatluna/prompt'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const prompt = await ctx.chatluna.prompt.render()
console.log(prompt.system, prompt.sectionNames)
```

## ctx.chatluna.prompt.sourceOf() {#source-of}

按区块 ID 查询注册来源。省略 `owner` 时，先查调用方所在的 Agent，再查全局区块。传入另一个 Agent 时，优先查它的局部区块。都找不到时返回 `undefined`。

**类型**

```ts twoslash
import type { Registrant } from '@chatluna/utils'
interface PromptService {
// ---cut---
sourceOf(id: string, owner?: object): Registrant | undefined
// ---cut-after---
}
```
