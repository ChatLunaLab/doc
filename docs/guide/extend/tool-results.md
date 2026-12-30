# 工具返回值 {#tool-results}

工具的 `run()` 返回执行结果，`result` 声明返回值的构型。插件还可以通过 `render` 自定义聊天窗口中显示的调用信息。

## 校验返回值 {#validating-results}

给[查词工具](./tools#a-dictionary-tool)加上 `result`，就能检查插件返回的对象是否符合约定。

```ts twoslash
import { Schema } from '@chatluna/schema'
import type { ToolDefinition } from '@chatluna/tool'
const options: Pick<ToolDefinition<{ word: string }>, 'result'> = {
// ---cut---
result: Schema.object({
  word: Schema.string().required(),
  meaning: Schema.union([Schema.string(), Schema.const(null)])
})
// ---cut-after---
}
```

一个常见的错误是直接返回 `Map`。即使里面有很多词条，执行 `JSON.stringify()` 后得到的也只是 `{}`。工具运行时会检查 `result`，再把结果序列化为 JSON。结果不符合构型时会返回 `OUTPUT_INVALID`，无法序列化时会返回 `OUTPUT_NOT_JSON`。在 `run()` 里把需要的字段整理成普通对象，就能避免依赖某个类的内部表示。

## 渲染调用结果 {#rendering}

把[词典和 `lookup` 的定义](./tools#a-dictionary-tool)放到 `src/lookup.ts`，在插件入口注册时给它加上 `render`。

```ts twoslash [src/index.ts]
// @filename: lookup.ts
import type { ToolDefinition } from '@chatluna/tool'
export declare const lookup: ToolDefinition<{ word: string }>
// @filename: index.ts
// ---cut---
import type { Context } from 'cordis'
import { lookup } from './lookup.js'

export const inject = ['tools']

export function apply(ctx: Context) {
  ctx.tools.define({
    ...lookup,
    render: {
      call: ({ word }) => ({ kind: 'generic', title: '查询「' + word + '」' }),
      result: ({ word }) => ({
        kind: 'read',
        title: '天文词典',
        meta: { source: 'club', word }
      })
    }
  })
}
```

`render.call` 可以根据参数生成标题。`render.result` 还可以接收第二个参数，也就是序列化后的返回值。`meta` 会随工具消息保存，供轨迹页使用。模型看不到这个字段。要改变模型读到的内容，可以返回 `content` 消息块。省略时，运行时会把 JSON 结果转成文本。

如果工具返回一张图片，启用 `@chatluna/tool-image-compress` 后，插件会在工具执行成功时检查图片的尺寸和大小。需要压缩时，模型会收到缩放后的 JPEG。具体的限制见[媒体处理](/api/media#tool-image-compressor)。

## 取消异步调用 {#cancellation}

词典改用远程服务后，用户可能会在请求完成前发送 [`/stop`](/manual/usage/command-reference#stopping-a-reply)。`run` 的第二个参数提供了一个 `AbortSignal`。把它交给 `fetch`，请求就能响应取消操作。

```ts twoslash
import type { ToolDefinition } from '@chatluna/tool'
declare const endpoint: string
const options: Pick<ToolDefinition<{ word: string }>, 'run'> = {
// ---cut---
async run({ word }, call) {
  const url = new URL('/lookup', endpoint)
  url.searchParams.set('word', word)
  const response = await fetch(url, { signal: call.signal })
  if (!response.ok) throw new Error('词典服务返回 ' + response.status)
  return { word, meaning: await response.text() }
}
// ---cut-after---
}
```

`endpoint` 是插件配置中的词典服务地址。假设查词最多只需几秒钟，我们可以在工具定义中加上下面的选项。

```ts twoslash
import type { ToolDefinition } from '@chatluna/tool'
const options: Pick<ToolDefinition<{ word: string }>, 'traits'> = {
// ---cut---
traits: { effect: 'read', parallel: true, timeout: 5000, background: false }
// ---cut-after---
}
```

`timeout` 的单位是毫秒。由于这里指定了 `background: false`，5 秒后仍未收到结果时，运行时会中止 `call.signal`，并向模型返回 `TIMEOUT`。等待用户批准这次调用的时间不计入这 5 秒。

## 转入后台 {#background}

如果查询较慢，又希望用户能继续和机器人对话，可以允许工具转入[后台](/manual/usage/background#handoff)。例如，将工具定义改成下面这样。

```ts twoslash
import type { ToolDefinition } from '@chatluna/tool'
const options: Pick<ToolDefinition<{ word: string }>, 'traits'> = {
// ---cut---
traits: { effect: 'read', parallel: true, timeout: 30000 }
// ---cut-after---
}
```

假设当前会话启用了 5 秒后自动转入后台。查询在第 3 秒完成时，模型会直接收到释义。如果到了第 5 秒仍未完成，模型会先收到任务编号，原来的 `fetch()` 会继续执行。结果返回后，后台服务会通知发起调用的 Agent。

这里的 30 秒从工具开始执行时算起。到第 30 秒仍未完成时，`call.signal` 会收到中止信号。当前台等待上限大于或等于 `traits.timeout` 时，允许转入后台的工具会在 `traits.timeout` 到期时移交。具体的计时规则见[任务移交](/architecture/background#handoff)。

## 提前结束回合 {#ending-a-turn}

查询词典之后，通常还需要模型解释查到的内容。如果另一个工具已经把最终回答发送给了用户，可以在确认发送成功后调用 `call.end()`，再返回工具结果。结果会带上 `ends` 标记，[默认停止条件](./steps#stop-conditions)会据此结束回合。`call.end()` 本身不会发送消息。
