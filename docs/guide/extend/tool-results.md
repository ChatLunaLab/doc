# 工具返回值 {#tool-results}

工具的 `run()` 返回执行结果，`result` 声明返回值的构型。插件还可以通过 `render` 自定义聊天窗口中显示的调用信息。

## 校验返回值 {#validating-results}

给[查词工具](./tools#a-dictionary-tool)加上 `result`，就能检查插件返回的对象是否符合约定。

```ts
result: Schema.object({
  word: Schema.string().required(),
  meaning: Schema.union([Schema.string(), Schema.const(null)])
})
```

一个常见的错误是直接返回 `Map`。即使里面有很多词条，执行 `JSON.stringify()` 后得到的也只是 `{}`。工具运行时会检查 `result`，再把结果序列化为 JSON。结果不符合构型时会返回 `OUTPUT_INVALID`，无法序列化时会返回 `OUTPUT_NOT_JSON`。在 `run()` 里把需要的字段整理成普通对象，就能避免依赖某个类的内部表示。

## 渲染调用结果 {#rendering}

把[词典和 `lookup` 的定义](./tools#a-dictionary-tool)放到 `src/lookup.ts`，在插件入口注册时给它加上 `render`。

```ts [src/index.ts]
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

## 取消异步调用 {#cancellation}

词典改用远程服务后，用户可能会在请求完成前发送 `/stop`。`run` 的第二个参数提供了一个 `AbortSignal`。把它交给 `fetch`，请求就能响应取消操作。

```ts
async run({ word }, call) {
  const url = new URL('/lookup', endpoint)
  url.searchParams.set('word', word)
  const response = await fetch(url, { signal: call.signal })
  if (!response.ok) throw new Error('词典服务返回 ' + response.status)
  return { word, meaning: await response.text() }
}
```

`endpoint` 是插件配置中的词典服务地址。如果希望请求在 5 秒后超时并直接中止，可以在 `traits` 中设置 `timeout: 5000` 和 `background: false`。

启用[后台任务](/manual/usage/background)且允许转入后台时，`timeout` 决定同步等待多久。未设置它时，使用后台服务的阈值，默认是 180 秒。没有后台服务且工具也没有设置超时时间时，工具层不会额外添加这个计时器。

## 提前结束回合 {#ending-a-turn}

查询词典之后，通常还需要模型解释查到的内容。如果另一个工具已经把最终回答发送给了用户，可以在确认发送成功后调用 `call.end()`，再返回工具结果。结果会带上 `ends` 标记，[默认停止条件](./steps#stop-conditions)会据此结束回合。`call.end()` 本身不会发送消息。
