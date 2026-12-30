# 工具开发 {#writing-tools}

**工具** (Tool) 是模型可以调用的函数。插件声明工具的用途和参数，并提供执行函数。模型根据描述选择工具、生成参数，ChatLuna 负责校验参数并执行调用。

例如，下面的插件将一个查词函数注册为 `lookup_word`。用户可以直接询问词义，无需输入特定的[指令](../develop/commands)。

## 一个查词工具 {#a-dictionary-tool}

在[插件](../develop/first-plugin#creating-a-plugin)中添加 `@chatluna/schema` 和 `@chatluna/tool` 作为运行时依赖。为了便于演示，我们先把两个词条直接写在代码里。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import { Schema, type InferOutput } from '@chatluna/schema'
import { defineTool } from '@chatluna/tool'

const dictionary = new Map([
  ['朔', '月球和太阳的地心视黄经相同的时刻。'],
  ['望', '月球和太阳的地心视黄经相差 180° 的时刻。']
])

const LookupArgs = Schema.args({
  word: Schema.string().min(1).description('One term, e.g. 朔')
})

export const lookup = defineTool<InferOutput<typeof LookupArgs>>({
  name: 'lookup_word',
  description: 'Look up a Chinese astronomy term in the club dictionary.',
  args: LookupArgs,
  traits: { effect: 'read', parallel: true },
  run({ word }) {
//      ^?
    return { word, meaning: dictionary.get(word) ?? null }
  }
})

export const inject = ['tools']

export function apply(ctx: Context) {
  ctx.tools.define(lookup)
}
```

`defineTool()` 返回工具的定义。插件加载时，`ctx.tools.define(lookup)` 将这个定义注册到工具服务。其他插件也可以通过 [`ctx.tools.execute()`](/api/tools#execute) 直接调用它。

加载插件后，打开「能力 → [工具](/manual/usage/tools)」，搜索 `lookup_word`。选一个支持工具调用的模型，试着问它「请用社团词典查一下『朔』」。在聊天窗口中展开工具调用，你应该能看到类似下面的参数。

```json
{ "word": "朔" }
```

`InferOutput<typeof LookupArgs>` 从构型推导出 `run()` 的参数类型。这里的 `word` 是已经通过校验的字符串。它的返回值会成为模型下一步回答的依据。这里用 `null` 表示词典没有收录这个词，调用本身仍然成功。

## 描述参数 {#arguments}

工具名需要在同一作用域内唯一，可以包含英文字母、数字、下划线和短横线，长度为 1 到 64 个字符。模型通过 `description` 了解何时使用它，通过 `args` 了解要提供什么。

`Schema.args()` 默认要求提供每一个字段，并拒绝未声明的键。比如，模型传来 `{ "term": "朔" }` 时，工具服务会在调用 `run()` 之前返回 `INVALID_ARGS`，因为这里需要的字段名是 `word`。要添加可选参数，可以使用 [`optional()` 或 `default()`](../plugin/schema#tool-arguments)。

### 给控制台添加中文说明 {#locales}

如果想在中文控制台里显示「查询天文术语」，可以给定义加上 `locales`。下面只列出了新增的部分。

```ts twoslash
import type { ToolDefinition } from '@chatluna/tool'
const options: Pick<ToolDefinition<{ word: string }>, 'locales'> = {
// ---cut---
locales: {
  zh: {
    description: '查询天文术语',
    args: { word: '要查询的词语' }
  }
}
// ---cut-after---
}
```

模型仍然会读到原来的工具描述和参数说明。对于嵌套参数，可以用 `items.content` 这样的字段路径提供翻译。

## 按需加载 {#deferred-loading}

假设只有在讨论天文术语时才会用到这本词典。我们可以在上例的 `traits` 中加上 `deferred: true`，将 `lookup_word` 标记为低频工具。

在默认的[加载策略](/manual/usage/tools#deferred-loading)下，工具较少时，模型仍然可以直接调用 `lookup_word`。当所有工具的声明超过设定的阈值时，模型才需要先检索它。要查看某个工具实际采用的加载方式，可以调用 [`ctx.chatluna.tool_search.explainLoading()`](/api/tool-search#explain-loading)。

尽量在 `description` 的第一行写清楚工具的用途。例如，上例中的 `Chinese astronomy term` 能让模型区分天文词典和普通词典。[按需加载的工具列表](/architecture/tools#deferred-catalog)会优先显示工具名和这行简短的说明。列表太长时，模型只能看到工具名。

## 注册作用域 {#scope}

在普通插件的 `apply` 里注册时，各个会话都可以按自己的设置使用它。如果词典只供[校对引擎](./engines)使用，请把 `ctx.tools.define(lookup)` 移到引擎的 `apply` 中，使用引擎传入的上下文。引擎卸载时，会一并移除这个工具。

模型可以使用哪些工具，以及调用时是否需要确认，取决于[工具权限](./tool-permissions)和当前会话的设置。
