# 模型提供商

接入新的大语言模型或非对话模态后端，注册控制台配置配方与运行时 `Provider` 实例。

## 分层方式

ChatLuna 把模型接入拆为两层：

1. **控制台配方（`ProviderRecipe`）**：向 `ctx.chatluna_providers` 声明提供商名称、分类、支持模态、表单 Schema 与模型探测规则，供用户在 WebUI 中添加和配置实例。
2. **运行时提供商（`Provider`）**：向 `ctx.ai` 提供具体的模态执行对象（`chat`、`embed`、`rerank`、`draw`、`speak`、`listen`、`decide`）。

如果新后端兼容 OpenAI / Anthropic / Gemini 协议，直接注册一个 `kind: 'aisdk'` 或 `'composite'` 的配方即可复用内置驱动，无需从零编写请求客户端。

## 注册运行时提供商

实现 `Provider` 接口并通过 `ctx.ai.provide(ProviderId(id), provider)` 挂载到模型运行时：

```ts
import type { Context } from 'cordis'
import { type ChatModel, type Provider, SPEC_VERSION } from '@chatluna/ai'
import type {} from '@chatluna/ai-runtime'
import { Schema } from '@chatluna/schema'
import { ModelId, ProviderId } from '@chatluna/symbol'

export const name = 'my-provider'
export const inject = ['ai'] as const

export const Config = Schema.object({
  id: Schema.string().default('my-provider').label('提供商标识'),
  apiKey: Schema.string().role('secret').required().label('API Key')
})

export function apply(ctx: Context, config: { id: string; apiKey: string }) {
  const providerId = ProviderId(config.id)
  const provider: Provider = {
    id: providerId,
    chat: (modelId: ModelId): ChatModel => ({
      spec: SPEC_VERSION,
      modality: 'chat',
      provider: providerId,
      id: modelId,
      caps: () => ({ tools: true, streaming: true, inputModalities: ['text'] }),
      async *stream(_call) {
        yield { type: 'text-delta', text: 'hello from custom provider' }
        yield { type: 'finish', reason: 'stop' }
      }
    })
  }

  ctx.ai.provide(providerId, provider)
}
```

## 注册控制台配方

需要让提供商出现在 WebUI「提供商」添加列表时，注入 `chatluna_providers` 并调用 `ctx.chatluna_providers.register()`：

```ts
import type { Context } from 'cordis'
import '@chatluna/provider-registry'
import { Schema } from '@chatluna/schema'

export const inject = ['chatluna_providers'] as const

export function apply(ctx: Context) {
  ctx.chatluna_providers.register({
    id: 'my-relay',
    displayName: 'My Relay',
    category: 'relay',
    modalities: ['chat', 'embed'],
    packageName: '@ai-sdk/openai-compatible',
    kind: 'aisdk',
    baseURL: 'https://api.example.com/v1',
    discovery: 'openai',
    config: Schema.object({
      baseURL: Schema.string().default('https://api.example.com/v1'),
      apiKey: Schema.string().role('secret').required()
    })
  })
}
```

## 注意事项

- 创建 `Provider` 时应在工厂函数内部捕获当前配置快照，避免模型工厂方法在后续运行时读取被外部修改的可变对象。
- `caps()` 返回的模型能力（如 `tools`、`streaming`、`inputModalities`）用于调度器决定是否启用工具调用或触发协议降级，未知能力请如实返回而非伪造 `true`。
- 禁止把裸字符串直接当成 `ProviderId` 或 `ModelId` 传入，始终使用 `@chatluna/symbol` 提供的构造函数包装。

## 下一步

- [模型运行时架构](/architecture/models)
- [插件测试](./testing)
- [配置文件](../develop/config)
