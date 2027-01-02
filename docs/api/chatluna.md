# ChatLuna 服务 {#chatluna}

:::info 参考
`ctx.chatluna` 是 ChatLuna 的服务命名空间。核心服务由 `@chatluna/core` 提供，调用模型的方法由 `@chatluna/ai-runtime/ops` 注册。

- [调用模型](/guide/extend/models)
- [模型运行时](./ai)
- [提供商配方](./providers)
:::

[启动器](/architecture/boot#manifests)在加载插件之前注册 `chatluna` 命名空间。`ctx.chatluna.core` 对应 `chatluna:core`，`ctx.chatluna.presets` 对应 `chatluna:presets`。其他成员见[服务索引](./core-services)。

下面的依赖声明适用于默认模板中已启用模型调用入口的实例。

```ts twoslash
import type {} from '@chatluna/core'
import type {} from '@chatluna/ai-runtime'

export const inject = ['chatluna:core', 'ai']
```

**方法来源**　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/ai/runtime/src/ops/index.ts)

## ctx.chatluna.core {#core}

管理实例的数据目录和调用方设置。通过 `ctx.intercept('chatluna:core', options)` 可以为一组调用设置用途、标签或密钥选择策略。详见[模型运行时](./ai)。

## ctx.chatluna.dataDir {#data-dir}

实例业务数据目录的绝对路径。优先使用 `@chatluna/core` 的 `dataDir` 选项，其次读取 `CHATLUNA_DATA`，默认相对于实例根目录解析 `data/chatluna`。

## ctx.chatluna.ask() {#ask}

发送一条文本请求。字符串参数等价于 `{ prompt }`。默认模型地址为 `@chat`。等待结果可以得到 `text`、`finish`、`warnings` 和可选的 `usage`。

**类型**

```ts twoslash
import type { AskOptions, AskResult, Run } from '@chatluna/ai-runtime'
interface Verbs {
// ---cut---
ask(prompt: string | AskOptions): Run<AskResult>
// ---cut-after---
}
```

**参数**

字符串直接作为用户输入。传入对象时，`prompt` 必填，其他字段可选。

- `model` 指定模型地址或角色，`system` 提供系统指令。
- `temperature` 和 `maxOutputTokens` 分别控制采样温度和输出上限。
- `reasoningEffort` 指定推理强度。可用值取决于所选模型。
- `providerOptions` 传递提供商选项，`timeout` 覆盖本次请求的超时设置。

如需读取发送给提供商的请求参数，可监听 [`ai/before-dispatch`](./runtime-events#ai-before-dispatch)。

**返回值**

`Run<T>` 同时实现 `PromiseLike<T>` 和 `AsyncIterable<RunEvent>`。`await run` 读取最终值，`for await` 遍历事件，`run.stream()` 只产生文本增量。调用 `run.abort()` 取消执行。长流只保留近期事件，需要全部增量时应从开始就订阅。

**示例**

```ts twoslash
import type {} from '@chatluna/ai-runtime/ops'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const run = ctx.chatluna.ask({ prompt: '把「明天见」译成英文。', model: '@small' })
//    ^?
for await (const delta of run.stream()) {
  process.stdout.write(delta)
}
const result = await run
//    ^?
console.log(result.finish)
```

## ctx.chatluna.chat() {#chat}

直接提交消息列表和可选的工具声明，执行一次对话模型调用。结果包含内容块、工具调用、文本、推理内容和结束原因。

**类型**

```ts twoslash
import type { ChatOptions, Run, RunFold } from '@chatluna/ai-runtime'
interface Verbs {
// ---cut---
chat(options: ChatOptions): Run<RunFold>
// ---cut-after---
}
```

`callId` 标识本次调用，可用来关联 [`ai/before-dispatch`](./runtime-events#ai-before-dispatch) 和 [`ai/exchange`](./runtime-events#ai-exchange) 事件。`purpose` 标明调用的用途，例如 `translation`。

`cache: false` 跳过本地结果缓存。`promptCache` 单独控制提供商侧的提示词缓存。需要自动执行工具并继续请求模型时，使用 [Agent](./agent)。

**示例**

```ts twoslash
import type {} from '@chatluna/ai-runtime/ops'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const result = await ctx.chatluna.chat({
  purpose: 'translation',
  system: '将输入译成英文。',
  messages: [{ role: 'user', content: [{ type: 'text', text: '明天见。' }] }]
})
console.log(result.text)
```

## ctx.chatluna.extract() {#extract}

按给定构型提取结构化数据。返回类型由构型推导，等待 `Run` 时可捕获结果解析错误。

**类型**

```ts twoslash
import type { ExtractOptions, Run } from '@chatluna/ai-runtime'
import type { Schema } from '@chatluna/schema'
interface Verbs {
// ---cut---
extract<T>(schema: Schema<T>, prompt: string | ExtractOptions): Run<T>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/ai-runtime/ops'
import { Schema } from '@chatluna/schema'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const data = await ctx.chatluna.extract(
  Schema.object({ city: Schema.string().required() }),
  '目的地是杭州。'
)
console.log(data.city)
//               ^?
```

## ctx.chatluna.embed() {#embed}

`embed()` 为一段或多段文本生成向量。`rerank()` 按查询文本对候选文档重新排序。两者依赖相应模态的模型。

**类型**

```ts twoslash
import type { EmbedResult, RerankResult } from '@chatluna/ai'
import type { Doc, EmbedOptions, RerankOptions } from '@chatluna/ai-runtime'
interface Verbs {
// ---cut---
embed(
  values: string | readonly string[],
  options?: EmbedOptions
): Promise<EmbedResult>
rerank(
  query: string,
  docs: readonly Doc[],
  options?: RerankOptions
): Promise<RerankResult>
// ---cut-after---
}
```

## ctx.chatluna.draw() {#draw}

`draw()`、`speak()` 和 `listen()` 分别调用图像生成、语音合成和语音识别模型。`listen()` 接受音频数据。

安装 `@chatluna/draw` 或 `@chatluna/tts` 后，还可以通过 `ctx.chatluna.image.generate()` 或 `ctx.chatluna.tts.generate()` 使用插件提供的生成流程。它们会触发[媒体生成事件](./plugin-events#generation)。

**类型**

```ts twoslash
import type { DrawResult, ListenResult, SpeakResult } from '@chatluna/ai'
import type { DrawOptions, ListenOptions, SpeakOptions } from '@chatluna/ai-runtime'
import type { BinaryLike } from 'node:crypto'
interface Verbs {
// ---cut---
draw(prompt: string, options?: DrawOptions): Promise<DrawResult>
speak(text: string, options?: SpeakOptions): Promise<SpeakResult>
listen(audio: BinaryLike, options?: ListenOptions): Promise<ListenResult>
// ---cut-after---
}
```

**绘图参数**

`model` 默认为 `@draw`。`negativePrompt` 描述希望避免的内容，`seed` 指定随机种子。`providerOptions` 按厂商名称传递扩展参数。实际支持的字段取决于模型和端点。例如，AI SDK 的通用绘图接口支持 `seed`，但没有通用的 `negativePrompt` 参数。

```ts twoslash
import type {} from '@chatluna/ai-runtime/ops'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const result = await ctx.chatluna.draw('一棵松树，黑白木刻风格', { seed: 42 })
const image = result.images[0]
```

对于支持 GIF 的 OpenAI 绘图端点，顶层的 `outputFormat`、`frameCount` 和 `frameDurationMs` 会分别覆盖 `providerOptions.openai` 中的同名设置。适配器合并参数后再检查帧数、时长和端点能力。

## ctx.chatluna.decide() {#decide}

`decide()` 批量处理判断问题，`decideOne()` 只提交一个问题。`judge()` 接受额外的准入选项，提供 `admit` 时应处理 `undefined`。

**类型**

```ts twoslash
import type { DecideParams, DecideQuestion, DecideResult, DecideStatePart } from '@chatluna/ai'
import type { DecideOptions, JudgeOptions, JudgeResult } from '@chatluna/ai-runtime'
interface Verbs {
// ---cut---
decide(
  params: DecideParams,
  options?: DecideOptions
): Promise<DecideResult>
decideOne(
  state: readonly DecideStatePart[],
  question: DecideQuestion,
  options?: DecideOptions
): Promise<DecideResult>
judge(
  params: DecideParams,
  options?: JudgeOptions & { admit?: never }
): Promise<JudgeResult>
judge(
  params: DecideParams,
  options?: JudgeOptions
): Promise<JudgeResult | undefined>
// ---cut-after---
}
```
