# 执行引擎 {#engines}

一个**执行引擎** (Engine) 决定了会话使用哪类[预设](/manual/usage/presets)、模型可以调用哪些工具，以及什么时候结束一轮对话。

我们来写一个校对引擎。默认情况下，它只返回校对后的文字。用户也可以打开「解释修改原因」，让模型逐条说明改了什么。

## 定义引擎 {#defining-an-engine}

`@chatluna/engine` 提供的 `defineEngine()` 会返回一个可以直接加载的 Cordis 插件。

```ts twoslash [src/index.ts]
import { defineEngine } from '@chatluna/engine'
import { Schema } from '@chatluna/schema'
import type {} from '@chatluna/prompt'

const Config = Schema.object({
  explain: Schema.boolean().default(false).label('解释修改原因')
})

export default defineEngine<typeof Config>({
  id: 'proofread',
  label: { zh: '校对', en: 'Proofreading' },
  presets: { accept: ['chat'] },
  config: Config,
  apply(ctx, config) {
    ctx.chatluna.prompt.block({
      id: 'proofread:instructions',
      zone: 'system',
      order: 210,
      content: config.explain
        ? '先给出校对结果，再逐条解释改动。'
        : '只返回校对后的文字，保留原文语气。'
    })
  }
})
```

加载后，打开「配置 → 对话设置」，为一个测试会话选择「校对」引擎和对话预设。先保留默认值，再打开「解释修改原因」，分别新建对话，发送同一句有错别字的话。可以在[轨迹](/manual/usage/observability#system-prompt)中比较两次请求使用的系统提示词。

`id` 是场景规则引用的引擎标识，`label` 是界面中的显示名。`presets.accept` 中的 `chat` 是允许使用的预设类型。需要检查预设里的具体内容时，还可以提供 `presets.check(record)`，返回一段说明来拒绝不兼容的预设。

## 选择运行时 {#runtime}

上面的引擎使用默认的 `loop` 运行时。它会为每个步骤准备提示词、选择模型并执行工具。要调整这些环节，可以在引擎中声明 [`prepareStep` 和 `stopWhen`](./steps)。

如果插件已经注册了自己的运行时，可以通过 `runtime` 选用它。例如，下面的引擎使用[排版运行时](./agent-runtime#first-reply)，同时关闭了会话分叉。

```ts twoslash
import { defineEngine } from '@chatluna/engine'

export default defineEngine({
  id: 'typeset-once',
  label: '单次排版',
  runtime: 'punctuation',
  capabilities: { fork: 'unsupported' }
})
```

运行时定义它支持的功能，引擎可以在这个范围内关闭一部分。比如，`punctuation` 不调用模型，选中它时，聊天窗口就会隐藏模型选择器。完整的选项见[运行时能力](/api/agent-runtime#capabilities)。

## 引擎作用域 {#agent-scope}

这里的 `apply` 和[第一个插件](../develop/first-plugin)中的 `apply` 有一点不同。插件加载时，`defineEngine()` 生成的入口向 `ctx.engines` 注册了引擎。直到某个会话选用校对引擎，示例中的 `apply` 才会在相应的代理 (Agent) 上下文中执行。

在这里调用 `ctx.chatluna.prompt.block()`、`ctx.tools.define()` 或 `ctx.agents.prepareStep()`，注册的内容就只属于这个代理。你可以在另一个群里继续使用原来的对话引擎。卸载引擎时，这些注册也会随作用域一起清理。

要观察这个过程，可以在另一个插件中监听[引擎事件](/api/engine-events#mount)中的 `chatluna/engine-mount` 和 `chatluna/engine-unmount`。同一个代理可能连续处理多个回合。想在每个回合开始时执行一段逻辑，可以监听 `chatluna/engine-turn`。

## 扩展已有引擎 {#extending-an-engine}

有时我们只想给已有的引擎加一个选项。例如，给默认的对话引擎 `agent` 加一个「回答尽量简短」的开关。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/engine'
import type {} from '@chatluna/prompt'
import { Schema, type InferOutput } from '@chatluna/schema'

const Brief = Schema.object({
  enabled: Schema.boolean().default(false).label('回答尽量简短')
})

export const inject = ['engines']

export function apply(ctx: Context) {
  ctx.engines.extend<InferOutput<typeof Brief>>('agent', {
    id: 'brief',
    inject: ['chatluna:prompt'],
    config: Brief,
    apply(scope, section) {
      if (!section.enabled) return
      scope.chatluna.prompt.block({
        id: 'brief:instruction',
        zone: 'system',
        order: 211,
        content: '通常用一两句话回答。'
      })
    }
  })
}
```

扩展挂载时，Cordis 会为它创建一个子插件。这里的 `inject` 声明了这个子插件需要的提示词服务，外层插件只依赖 `engines`。

`brief` 是这个扩展在引擎配置中的键。`section` 只包含 `brief` 下面的值。如果还需要读取整个引擎的配置，可以使用回调的第三个参数。同一引擎下的扩展不能重名。

要让校对引擎查过词典就直接给出答案，可以[限制每一步可用的工具](./steps)。
