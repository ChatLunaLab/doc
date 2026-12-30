# 调用模型 {#calling-models}

在[查词的例子](./tools)中，模型调用了我们提供的函数。反过来，插件也可以直接调用模型。比如，我们可以写一条 `/title` 指令，为用户发来的通知拟一个标题。

## 发出一次请求 {#a-request}

先在 `src/title.ts` 中定义一个 `titleOf()` 函数。它接收插件上下文、模型地址和通知原文，返回生成的标题。

```ts twoslash [src/title.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/ai-runtime'

export async function titleOf(ctx: Context, address: string, text: string) {
  const bound = await ctx.ai.chat(address).bind()
//      ^?
  const parts = bound.call({
    messages: [{
      role: 'user',
      content: [{ type: 'text', text: '给下面的通知拟一个标题，只返回标题。\n' + text }]
    }]
  })

  const words: string[] = []
  for await (const part of parts) {
    if (part.type === 'block-end' && part.block.type === 'text') {
      words.push(part.block.text)
    }
    if (part.type === 'finish' && part.reason.kind !== 'stop') {
      throw new Error('生成标题中断：' + part.reason.kind)
    }
  }
  const title = words.join('').trim()
  if (!title) throw new Error('模型没有返回标题')
  return title
}
```

调用 `ctx.ai.chat(address)` 得到的是一个对话模型对象。直到调用 `bind()` 时，运行时才会解析地址，找到这次请求实际使用的提供商和模型。

每个绑定只能调用一次 `call()`。如果要为十篇文章分别拟标题，可以复用模型对象，在每次请求前重新绑定。

## 在指令中使用 {#in-a-command}

```ts twoslash [src/index.ts]
// @filename: title.ts
import type { Context } from 'cordis'
import type {} from '@chatluna/ai-runtime'

export async function titleOf(ctx: Context, address: string, text: string) {
  const bound = await ctx.ai.chat(address).bind()
  const parts = bound.call({
    messages: [{
      role: 'user',
      content: [{ type: 'text', text: '给下面的通知拟一个标题，只返回标题。\n' + text }]
    }]
  })

  const words: string[] = []
  for await (const part of parts) {
    if (part.type === 'block-end' && part.block.type === 'text') {
      words.push(part.block.text)
    }
    if (part.type === 'finish' && part.reason.kind !== 'stop') {
      throw new Error('生成标题中断：' + part.reason.kind)
    }
  }
  const title = words.join('').trim()
  if (!title) throw new Error('模型没有返回标题')
  return title
}
// @filename: index.ts
// ---cut---
import type { Context } from 'cordis'
import type {} from 'koishi'
import { titleOf } from './title.js'

export const inject = ['ai', 'koishi']

export function apply(ctx: Context) {
  ctx.command('title <text:text>', '为通知拟标题').action(async (_, text) => {
    if (!text) return '请附上通知原文。'
    return titleOf(ctx, '@small', text)
  })
}
```

在控制台中为 [`@small` 模型角色](/manual/usage/models#model-roles)选择一个对话模型，然后发送 `/title 本周六晚七点，请在天文馆东门集合。`。用户日后更换 `@small` 对应的模型，指令也会跟着使用新模型。

你也可以传入明确的地址，例如 `'ollama:qwen3:8b'`。排查路由结果时，可以在 `bind()` 之后查看 `bound.resolved.provider` 和 `bound.resolved.id`。

## 指定密钥 {#choosing-a-key}

假设我们为同一家[自定义提供商](/manual/usage/models#multiple-api-keys)添加了两个密钥。其中一个标记为 `work`，专门用于处理通知。要让 `/title` 使用这个密钥，只需改动调用 `titleOf()` 的那一行。

```ts twoslash
import type { Context } from 'cordis'
declare function titleOf(ctx: Context, address: string, text: string): Promise<string>
function title(ctx: Context, text: string) {
// ---cut---
return titleOf(ctx, '@small#key=work', text)
// ---cut-after---
}
```

这样，`@small` 仍然决定使用哪个模型，`#key=work` 则指定了向提供商发出请求时使用的密钥。如果这个密钥的额度用完了，生成标题就会失败。

如果希望在这种情况下改用另一个密钥，可以写成 `@small#key~=work`。这两种写法都要求提供商中有一个名为 `work` 的密钥。也可以在 [`bind()`](/api/ai#key-target) 时直接传入选择条件。

## 流式读取文字 {#streaming}

如果想在文字到达时立即显示，可以在循环中处理 `text` 事件。

```ts twoslash
import type { ChatPart } from '@chatluna/ai'
declare const parts: AsyncIterable<ChatPart>
// ---cut---
for await (const part of parts) {
  if (part.type === 'text') process.stdout.write(part.delta)
}
```

假设模型先后发出了两段 `text`，内容分别是「观星」和「通知」。接下来的 `block-end` 会包含整个文本块「观星通知」。如果把三段文字都拼起来，就会得到「观星通知观星通知」。因此，实时显示时可以逐段追加 `text`，上面的标题指令则只读取 `block-end` 中的完整文本。

`finish` 会说明这次请求如何结束。例如 `max-tokens` 表示输出达到了上限，已经收到的标题可能只有一半。上例要求得到完整标题，因此只接受 `stop`。有关工具调用和其他结束原因，可以继续阅读[模型提供商](./provider#stream-events)。

:::tip 在工具内部调用模型
如果请求属于一次工具调用，可以使用 `ctx.ai.chat(address).bind({ signal: call.signal })`，让[取消操作](./tool-results#cancellation)也能传到模型请求。
:::
