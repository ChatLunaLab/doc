# 模型提供商 {#model-providers}

在 [`titleOf()`](./models#a-request) 中传入 `'demo:title'` 时，ChatLuna 会查找名为 `demo` 的**提供商** (Provider)，再由它创建一个 ID 为 `title` 的对话模型。

下面我们来实现这个提供商。如果你要接入的服务已经兼容 OpenAI 等现有协议，可以直接使用[提供商配方](./recipes)。

## 实现一个对话模型 {#implementing-chat}

为了看清一次请求里有哪些事件，先让模型始终返回同一个标题。这个例子可以在本地运行，无需访问外部接口。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import { SPEC_VERSION, type Provider } from '@chatluna/ai'
import type {} from '@chatluna/ai-runtime'
import { ProviderId } from '@chatluna/symbol'

const id = ProviderId('demo')
//    ^?

export const provider: Provider = {
  id,
  chat(modelId) {
    return {
      spec: SPEC_VERSION,
      modality: 'chat',
      provider: id,
      id: modelId,
      caps: () => ({ streaming: true, tools: false }),
      async *stream() {
        const text = '周六观星活动'
        yield { type: 'start', warnings: [] }
        yield { type: 'block-start', index: 0, kind: 'text' }
        yield { type: 'text', index: 0, delta: text }
        yield { type: 'block-end', index: 0, block: { type: 'text', text } }
        yield { type: 'finish', reason: { kind: 'stop' } }
      }
    }
  }
}

export const inject = ['ai']

export function apply(ctx: Context) {
  ctx.ai.provide(id, provider)
}
```

在[标题指令](./models#in-a-command)中，把 `@small` 临时换成 `demo:title`。无论输入哪一段通知，结果都是「周六观星活动」。这里的 `title` 经由 `chat(modelId)` 传入，运行时已经把它解析成了 `ModelId`。

`ctx.ai.provide()` 会占用这个提供商 ID。两个插件不能同时用同一个 ID 注册提供商。插件卸载后，相应的注册会一起移除。

## 在控制台中添加提供商 {#declaration}

如果想让用户从「配置 → 提供商」中添加刚才的模型，可以在插件的 `package.json` 中声明 `chatluna.provider`。这里沿用 `demo` 这个 ID。

```json [package.json]
{
  "chatluna": {
    "provider": {
      "id": "demo",
      "displayName": "标题生成器",
      "category": "compatible",
      "modalities": ["chat"],
      "editableModels": true
    }
  }
}
```

安装后，ChatLuna 会把「标题生成器」列为一个可用的**模板**。在这个模板下添加模型 `title` 并保存，才会生成对应的插件条目。之后就可以用 `demo:title` 调用它了。已经在插件树中手动启用了上面的示例时，请先停用那个条目，避免重复注册同一个 ID。

如果模型列表是固定的，可以在刚才的 `src/index.ts` 中导出 `discover()`，让用户直接从列表中选择模型。

```ts twoslash [src/index.ts]
export function discover() {
  return [{ id: 'title' }]
}
```

此处省略了 `kind`，默认使用 `native` 驱动，直接加载提供声明的包。需要 API 密钥等选项时，可从入口导出 `Config`，或通过 `configExport` 指定[独立的配置入口](./recipes#config-export)。

## 流事件 {#stream-events}

`stream()` 是一个异步生成器。这里我们只发出了一次 `text`，也可以把它换成两次。

```ts twoslash
import type { ChatPart } from '@chatluna/ai'
async function* parts(): AsyncIterable<ChatPart> {
// ---cut---
yield { type: 'text', index: 0, delta: '周六' }
yield { type: 'text', index: 0, delta: '观星活动' }
// ---cut-after---
}
```

注意两次事件的 `index` 都是 `0`。它标识的是内容块，和这一块分几次到达无关。`block-end` 中仍要给出完整的「周六观星活动」。如果接下来还有另一个内容块，给它分配新的索引。

模型请求调用工具时，使用 `tool-call` 内容块，参数逐段到达时可以发出 `tool-input`，并用同一个 `toolCallId` 关联。以工具请求结束的输出使用 `{ kind: 'tool-calls' }`。上游提供用量时，还可以通过 `usage` 事件报告输入、输出和缓存用量。

## 接入实际的服务 {#connecting-a-service}

将示例中的 `stream()` 换成 `stream(call)`，根据上游协议转换请求和响应。你可以先只支持文本消息，在 `caps()` 中明确写出已知的限制。比如 `tools: false` 告诉运行时该模型不能调用工具，而省略 `tools` 表示能力未知。

如果服务只提供一次性响应，设置 `streaming: false`，取得完整文字后仍然可以按上面的顺序产生内容块。接入其他模态时，按需要提供 `embed`、`rerank`、`draw`、`speak`、`listen` 或 `decide` 工厂。每一个工厂都使用对应模态的输入和输出类型。

如果要为同一个模型服务配置多个实例，可以让用户在[提供商配方](./recipes#names)中指定实例名，用它来区分各个实例的模型地址。
