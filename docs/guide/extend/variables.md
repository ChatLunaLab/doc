# 模板变量 {#template-variables}

插件可以将渲染环境中的数据暴露给[预设](/manual/usage/presets#variables)。例如，下面的模板通过 `{club_name}` 引用当前群名。

```md
你正在和「{club_name}」的成员聊天。
```

这里的 `{club_name}` 是一个**模板变量**。渲染这段文字时，ChatLuna 会调用插件提供的函数，用它的返回值替换 `{club_name}`。

## 注册变量 {#registering-a-variable}

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/prompt'

export const inject = ['chatluna:prompt']

export function apply(ctx: Context) {
  ctx.chatluna.prompt.variable({
    name: 'club_name',
    description: '当前群聊的名称',
    mutable: true,
    zones: ['context', 'input']
  }, ({ env }) => env.guildName ?? '未提供群名')
}
```

现在，在对话预设里加上一个 [`@context` 区块](/manual/usage/presets#variables)。

```md
<!-- @context name=club -->

当前群聊：{club_name}
```

如果希望直接在插件中使用这段模板，需要给区块加上 `template: true`。

```ts{5} twoslash
import type {} from '@chatluna/prompt'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.chatluna.prompt.block({
  id: 'club:context',
  zone: 'context',
  order: 1020,
  template: true,
  content: '当前群聊：{club_name}'
})
```

普通 `system` 和 `context` 区块默认把内容当作原文，因此一段含有花括号的 JSON 示例也能原样交给模型。`input` 区块总是按模板解析。

## 可变变量 {#mutable-values}

`zones` 限制了变量可用的分区。这里如果把 `{club_name}` 写进 `system`，渲染时会得到 `VariableZoneError`。

即使把 `system` 加进 `zones`，这个变量仍然声明了 `mutable: true`。在系统分区中使用可变变量会得到 `MutableVariableError`。随时钟、发言者或当前消息变化的内容适合放在 `context` 或 `input` 中。

## 带参数的变量 {#arguments}

上面的变量在私聊中总是显示「未提供群名」。要让预设作者自己指定备用文字，可以为同一个名字再注册一种带参数的写法。

```ts twoslash
import type {} from '@chatluna/prompt'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.chatluna.prompt.variable({
  name: 'club_name',
  args: [{ name: 'fallback' }],
  mutable: true,
  zones: ['context', 'input']
}, ({ env, args }) => env.guildName ?? args[0] ?? '')
```

试着在私聊环境下渲染这两种写法。注意传给 `club_name()` 的字符串需要用引号括起来。

```ts twoslash
import type {} from '@chatluna/prompt'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const env = await ctx.chatluna.prompt.environmentOf({ isDirect: true })
const result = await ctx.chatluna.prompt.render('{club_name} / {club_name("私聊")}', {
  zone: 'context', env
})
console.log(result.text) // 未提供群名 / 私聊
```

变量表会分别记录取值和调用两种形式。你可以用 `ctx.chatluna.prompt.catalog()` 查看已经注册的变量，或者用 `ctx.chatluna.prompt.check(source, 'context')` 检查一段模板。

## 补充渲染环境 {#environment}

几个变量可能都需要读取同一份活动安排。可以在构建环境时准备这份数据，再让每个变量从 `env.extra` 中读取它。

```ts twoslash
import type {} from '@chatluna/prompt'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.chatluna.prompt.environment((env) => ({
  extra: { ...env.extra, clubRoom: '图书馆 302' }
}))
```

各个回调按注册顺序执行，后一个能读到前一个返回的结果。环境按顶层字段合并，因此这里展开了已有的 `extra`，以保留其他插件放进去的值。单个回调出错时，ChatLuna 会记录警告并继续构建环境。
