# 提示词分区 {#prompt-zones}

下面两行文字都可以放进提示词中。

```text
回答活动时间时，请注明时区。
当前群聊：天文社
```

第一行适用于所有对话，第二行则要等收到消息后才能确定。我们可以把固定的指令放在 `system` 分区，把随会话变化的群名放在 `context` 分区。这样，当群名改变时，支持前缀缓存的模型提供商仍有机会复用前面的系统指令。

## 添加区块 {#blocks}

每一段可以独立注册的内容称为一个**区块**。在插件中声明对 `chatluna:prompt` 服务的依赖，然后调用 `ctx.chatluna.prompt.block()`。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/prompt'

export const name = 'club-prompt'
export const inject = ['chatluna:prompt']

export function apply(ctx: Context) {
  ctx.chatluna.prompt.block({
    id: 'club:times',
    zone: 'system',
    order: 210,
    content: '回答活动时间时，请注明时区。'
  })

  ctx.chatluna.prompt.block({
    id: 'club:channel',
    zone: 'context',
    order: 1020,
    content: ({ env }) => env.guildName ? '当前群聊：' + env.guildName : ''
  })
}
```

注意这两个区块的 `content`。第一个直接接受一段文字，第二个接受一个函数。每次组装提示词时，ChatLuna 都会调用这个函数，并传入当时的渲染环境 `env`。私聊中没有群名，函数返回空字符串，这个区块就会被略过。

## 区块的顺序 {#ordering}

同一分区中的区块先按 `order` 从小到大排列，数值相同时再按 `id` 排序。`order` 默认为 `0`。普通系统指令的顺序必须在 `-300` 到 `299` 之间。内置插件把 `100` 到 `199` 留给工具说明，`200` 到 `249` 用来描述能力。上例中的 `210` 就落在后一段里。

上下文区块常用 `1000` 到 `1099` 之间的值。这里的数字只决定上下文内部的顺序。把 `order` 改成负数也不会使它变成系统指令。

在一个作用域内，区块的 `id` 应当唯一。要让上面的要求只在某个引擎中生效，可以把 `block()` 调用移到[引擎的 apply](./engines#agent-scope) 中。当前代理的同名区块会覆盖全局区块。

:::details 完全接管系统提示词
给系统区块设置 `complete: true` 后，组装时只会采用这一段系统指令。其他系统区块中的人设和工具说明也会被排除。两个同时生效的完整区块会导致组装失败。给现有提示词补充一句话时，使用普通区块即可。
:::

## 添加前置消息 {#prelude}

假如活动安排都写在同一张海报上，我们可以把海报放在对话历史之前，供模型在回答时参考。将 `zone` 设为 `system`，再指定 `role: 'user'`，就可以添加一条**前置消息**。

```ts twoslash
import type {} from '@chatluna/prompt'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.chatluna.prompt.block({
  id: 'club:poster',
  zone: 'system',
  role: 'user',
  content: [
    { type: 'text', text: '本周的活动安排见海报。' },
    {
      type: 'file',
      mediaType: 'image/png',
      data: { type: 'reference', reference: 'preset-file://poster.png' }
    }
  ]
})
```

这里的 `poster.png` 位于[预设目录](/manual/usage/presets#managing-files)中。`content` 数组里的文字和图片属于同一条消息。调用 `ctx.chatluna.prompt.render()` 后，可以在返回值的 `prelude` 中找到它。

要提供一段示例对话，可以再注册一个 `role: 'assistant'` 的区块，将它排在用户消息之后。只在一份预设里使用的示例，可以直接[写在预设里](/manual/usage/presets#examples)。

## 包装用户输入 {#input}

要在用户发来的每一段原文前加上翻译要求，可以用 `input` 分区。

```ts twoslash
import type {} from '@chatluna/prompt'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.chatluna.prompt.block({
  id: 'translate:input',
  zone: 'input',
  content: '请翻译下列原文，保留段落结构：\n{prompt}'
})
```

`{prompt}` 标出原始消息的位置。ChatLuna 会分别渲染它前后的文字，再把它们放到原消息的两端。即使消息里有图片，图片也会保留下来。

输入模板必须是字符串，并且要在模板顶层写一次 `{prompt}`。放在条件分支中的 `{prompt}` 不能标记原始消息的位置。同一层只能注册一个输入区块。组装时依次查找这次请求附带的区块、代理上的区块和全局区块，找到第一个输入模板就停止查找。

## 查看组装结果 {#preview}

调试时可以在异步函数里传入一份环境，看看两个区块分别出现在哪里。

```ts twoslash
import type {} from '@chatluna/prompt'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const prompt = await ctx.chatluna.prompt.render({
  env: { now: Date.now(), guildName: '天文社' }
})

console.log(prompt.sectionNames)
console.log(prompt.contexts.find(item => item.name === 'club:channel'))
// { name: 'club:channel', order: 1020, text: '当前群聊：天文社' }
```

在[轨迹](/manual/usage/observability#system-prompt)里可以查看实际发给模型的系统提示词。要在预设中引用群名，可以将它[注册为模板变量](./variables)。
