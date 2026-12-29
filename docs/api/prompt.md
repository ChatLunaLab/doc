# 提示词渲染 {#prompt}

:::info 参考
`ctx.prompt` 由 [`@chatluna/prompt`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/prompt/core/src/index.ts) 提供。

- [模板变量](/guide/extend/variables)
- [提示词组装](/architecture/prompts)
:::

提示词服务将区块放入 `system`、`context` 和 `input` 三个分区。变量提供者在模板渲染时读取环境。

## ctx.prompt.block() {#block}

注册提示词区块。`id` 标识区块，`zone` 指定分区，`order` 控制顺序。`content` 接受 `ChatContent`，也可以是按渲染环境返回该值的同步或异步函数。

**类型**

```ts
block(block: PromptBlock): Disposable
```

`ChatContent` 可以是字符串，也可以是只读的 `ChatBlock` 数组。`system` 分区中角色为 `user` 或 `assistant` 的区块会保留文件等内容块。系统指令和 `context` 最终渲染为文本。

`system` 和 `context` 默认按原文处理。使用模板变量时指定 `template: true`。对于前置消息，模板只作用于文本块。`input` 必须是字符串，始终按模板解析。

**示例**

```ts
ctx.prompt.block({
  id: 'translation:format',
  zone: 'system',
  order: 10,
  content: '保留原文中的代码块。'
})
```

**参考**　[添加前置消息](/guide/extend/prompts#prelude) · [预设中的附件](/architecture/prompts#media)

## ctx.prompt.variable() {#variable}

注册变量或带参数的函数。`zones` 限定变量可以出现的分区。系统分区禁止使用声明为 `mutable: true` 的变量。`catalog()` 返回已注册变量的元数据。

**类型**

```ts
variable(
  declaration: VariableDeclaration,
  provider: VariableProvider
): Disposable
catalog(): VariableInfo[]
```

## ctx.prompt.environment() {#environment}

注册环境构建回调。`environmentOf()` 从基础字段开始按顺序合并各回调的结果。合并发生在顶层，修改 `extra` 时要保留已有字段。

**类型**

```ts
environment(contributor: EnvironmentContributor): Disposable
environmentOf(base: PromptEnvironmentPatch): Promise<PromptEnvironment>
```

## ctx.prompt.parse() {#parse}

`parse()` 将源字符串编译成可复用的模板。`check()` 检查某个分区中变量的可用性，返回诊断列表。

**类型**

```ts
parse(source: string): Template
check(
  source: string | Template,
  zone: PromptZone,
  env?: PromptEnvironment
): TemplateDiagnostic[]
```

**示例**

```ts
const template = ctx.prompt.parse('当前群聊：{club_name}')
const diagnostics = ctx.prompt.check(template, 'context')
```

## ctx.prompt.render() {#render}

传入模板和渲染选项时，返回单个模板的文本结果。传入组装请求或省略参数时，返回整份提示词。

**类型**

```ts
render(
  source: string | Template,
  options: RenderOptions
): Promise<RenderResult>
render(request?: PromptRenderRequest): Promise<RenderedPrompt>
```

`system` 是系统指令，`prelude` 是前置消息。`contexts` 保留各个上下文区块。`input(message)` 在实际输入到达后执行输入模板。

**示例**

```ts
const prompt = await ctx.prompt.render()
console.log(prompt.system, prompt.sectionNames)
```

## ctx.prompt.sourceOf() {#source-of}

按区块 ID 查询注册来源。找不到注册记录时返回 `undefined`。

**类型**

```ts
sourceOf(id: string): Registrant | undefined
```
