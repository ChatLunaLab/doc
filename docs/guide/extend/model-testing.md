# 模型调用测试 {#testing-model-calls}

[调用模型](./models)一节中的 `titleOf()` 会把模型生成的文字拼成一个标题。我们想检查生成到一半时，已经收到的文字会不会被当作完整的标题返回。

`@chatluna/provider-mock` 提供了一个可以自行指定返回内容的[模型提供商](./provider)。我们可以让它两次都返回完全相同的文字，只改变请求结束的原因。

## 指定返回内容 {#scripted-parts}

沿用[插件测试](./testing#testing-a-tool)中的 Vitest 设置，在包含 `src/title.ts` 的插件中添加 `@chatluna/provider-mock`、`@chatluna/ai-runtime` 和 `@chatluna/symbol` 作为开发依赖。

```ts [tests/title.test.ts]
import { expect, test } from 'vitest'
import { Context } from 'cordis'
import AIService from '@chatluna/ai-runtime'
import { createMockProvider } from '@chatluna/provider-mock'
import { ProviderId } from '@chatluna/symbol'
import { titleOf } from '../src/title.js'

function provider(kind: 'stop' | 'max-tokens') {
  return createMockProvider({
    id: 'mock',
    script: {
      parts: [
        { type: 'start', warnings: [] },
        { type: 'block-start', index: 0, kind: 'text' },
        { type: 'text', index: 0, delta: '观星' },
        { type: 'text', index: 0, delta: '通知' },
        { type: 'block-end', index: 0, block: { type: 'text', text: '观星通知' } },
        { type: 'finish', reason: { kind } }
      ]
    }
  })
}

test('标题中只出现一次正文', async (t) => {
  const ctx = new Context()
  t.onTestFinished(() => ctx.fiber.dispose())
  await ctx.plugin(AIService, {})
  ctx.ai.provide(ProviderId('mock'), provider('stop'))

  const title = await titleOf(ctx, 'mock:title', '周六晚七点在天文馆集合。')
  expect(title).toBe('观星通知')
})
```

注意 `parts` 中的「观星通知」出现了两次。前两段 `text` 分别给出了「观星」和「通知」，`block-end` 又给出了完整的标题。如果把[增量和完整文本](./models#streaming)都拼起来，这个测试就会收到「观星通知观星通知」。

## 模拟输出中断 {#truncated-output}

在同一个文件中再加一个测试。这一次，模型刚好在生成「通知」两个字之后达到了输出上限。

```ts{5,8} [tests/title.test.ts]
test('标题被截断时报告错误', async (t) => {
  const ctx = new Context()
  t.onTestFinished(() => ctx.fiber.dispose())
  await ctx.plugin(AIService, {})
  ctx.ai.provide(ProviderId('mock'), provider('max-tokens'))

  const title = titleOf(ctx, 'mock:title', '周六晚七点在天文馆集合。')
  await expect(title).rejects.toThrow('生成标题中断：max-tokens')
})
```

```sh
yarn vitest run tests/title.test.ts
```

即使最后一个文本块已经结束，整个回答也可能还没写完。这就是 `titleOf()` 等到 `finish` 才决定是否返回标题的原因。
