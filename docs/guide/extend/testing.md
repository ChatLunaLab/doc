# 插件测试 {#testing-plugins}

测试[词典插件](./tools)时，可以通过 `ctx.tools.execute()` 指定工具名和参数，直接检查参数校验、工具返回值和错误处理。

## 测试一个工具 {#testing-a-tool}

我们使用 [Vitest](https://vitest.dev/) 来运行测试。在词典插件的目录下安装它。

```sh
yarn add -D vitest
```

在 `src` 旁新建一个 `tests` 目录。先来测试一次正常的查词。

```ts [tests/dictionary.test.ts]
import { expect, test } from 'vitest'
import { Context } from 'cordis'
import ToolsService from '@chatluna/tool'
import * as dictionary from '../src/index.js'

test('查询词典中的「朔」', async (t) => {
  const ctx = new Context()
  t.onTestFinished(() => ctx.fiber.dispose())

  await ctx.plugin(ToolsService)
  const plugin = await ctx.plugin(dictionary)

  const result = await ctx.tools.execute({
    name: 'lookup_word',
    args: { word: '朔' }
  })
  expect(result).toMatchObject({
    ok: true,
    value: { word: '朔', meaning: '月球和太阳的地心视黄经相同的时刻。' }
  })

  await plugin.dispose()
  expect(ctx.tools.list().some(tool => tool.name === 'lookup_word')).toBe(false)
})
```

```sh
yarn vitest run tests/dictionary.test.ts
```

测试中两次调用 `dispose()` 的作用范围不同。

- `plugin.dispose()` 卸载词典插件。此时工具服务仍然可用，因而我们可以调用 `list()` 确认 `lookup_word` 已经被移除了。
- `ctx.fiber.dispose()` 销毁整个[上下文](../plugin/lifecycle#cleanup)，包括工具服务。把它放在 `onTestFinished()` 里，即使前面的断言失败了，Vitest 也会调用它。

## 测试参数校验 {#invalid-arguments}

在 `await plugin.dispose()` 之前加入以下断言，检查缺少必填参数时的返回值。

```ts
const missing = await ctx.tools.execute({ name: 'lookup_word', args: {} })
expect(missing).toMatchObject({
  ok: false,
  error: { code: 'INVALID_ARGS' }
})
```

缺少 `word` 时，工具服务在执行 `run()` 之前就返回校验错误。下面再传入一个格式正确、但词典中未收录的词。

```ts
const unknown = await ctx.tools.execute({
  name: 'lookup_word',
  args: { word: '弦月' }
})
expect(unknown).toMatchObject({ ok: true, value: { meaning: null } })
```

这次校验通过，`run()` 返回的对象中 `meaning` 为 `null`。直接调用 `run()` 会跳过工具服务的参数校验，因此只能覆盖后一种情况。

:::details 在 ChatLuna 源码仓库中运行测试
源码仓库的 Vitest 配置会收集 `tests/unit/` 等目录下的测试。在仓库根目录运行以下命令，可以构建各个包并执行单元测试。

```sh
yarn build
yarn test:unit
```

只想运行某个文件时，可以给 Vitest 传入路径，例如 `yarn vitest run tests/unit/ai-core.test.ts`。
:::
