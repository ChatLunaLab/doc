# 插件测试

使用 Vitest 组装真实 Cordis 服务与假提供商，在不依赖外部网络的前提下验证插件行为与生命周期清理。

## 运行命令

在源码工作区中，修改源码后先构建产物再执行单元测试：

```sh
yarn build
yarn test:unit
```

只运行单个测试文件时直接传入路径：

```sh
yarn vitest run tests/unit/my-plugin.test.ts
```

## 编写单元测试

测试时新建独立的 Cordis `Context`，只挂载被测插件及其真实依赖，并在 `t.onTestFinished` 中销毁根上下文：

```ts
import assert from 'node:assert/strict'
import { test } from 'vitest'
import { Context } from 'cordis'
import AIService from '@chatluna/ai-runtime'
import { createMockProvider } from '@chatluna/provider-mock'
import { ModelId, ProviderId } from '@chatluna/symbol'

test('calls mock model and disposes cleanly', async (t) => {
  const ctx = new Context()
  t.onTestFinished(() => ctx.fiber.dispose())

  await ctx.plugin(AIService)
  const off = ctx.ai.provide(
    ProviderId('mock'),
    createMockProvider({
      id: 'mock',
      script: { parts: [{ type: 'text-delta', text: 'ok' }, { type: 'finish', reason: 'stop' }] }
    })
  )
  t.onTestFinished(off)

  const bound = await ctx.ai.model('chat', 'mock:gpt-test').bind()
  const parts: string[] = []
  for await (const part of bound.call({ messages: [] })) {
    if (part.type === 'text-delta') parts.push(part.text)
  }
  assert.equal(parts.join(''), 'ok')
})
```

## 常见边界覆盖

- **行为与错误分支**：使用 `createMockProvider` 注入 `throwError` 或分段 `parts`，验证重试、降级与错误提示。
- **生命周期清理**：卸载插件或调用 `dispose()` 后，验证监听器、工具定义与路由规则均已移除。
- **定时与超时逻辑**：使用 `vi.useFakeTimers()` 推进时间，不要用真实 `setTimeout` 等待，避免测试变慢或偶发抖动。

## 注意事项

- 不要在多个 `test()` 之间共享同一个 `Context` 实例，否则前一用例的插件与事件监听器会污染后续断言。
- 单元测试中不要连接真实模型 API 或公网服务，网络边界一律使用 `@chatluna/provider-mock` 或本地内存实现替换。
- 提交代码前同步运行工作区检查：`yarn lint && yarn lint:repo && yarn typecheck && yarn test:unit`。

## 下一步

- [模型提供商](./provider)
- [工具开发](./tools)
- [环境搭建](../develop/setup)
