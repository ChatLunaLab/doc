# 消息处理 {#handling-messages}

:::info 参考
ChatLuna 使用 Satori 的会话对象和消息元素。关于通用消息字段和渲染函数，请参阅以下文档。

- [Koishi 会话对象](https://koishi.chat/zh-CN/api/core/session.html)
- [Koishi 渲染函数](https://koishi.chat/zh-CN/api/message/api.html)
- [Satori 标准元素](https://satori.chat/zh-CN/protocol/elements.html)
:::

聊天服务在接收消息、生成回复和投递消息时分别触发[事件](../plugin/events)。插件可以在这些阶段过滤输入、修改回复或处理即将发送的消息片段。

## 过滤输入 {#before-receive}

`chat/before-receive` 事件的参数是一个 Satori `Session` 对象，包含发送者、频道和消息内容等信息。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/chat'

export const name = 'skip-notes'

export function apply(ctx: Context) {
  ctx.on('chat/before-receive', (session) => {
    if (session.content?.startsWith('随手记：')) return true
    return undefined
  })
}
```

当消息以「随手记：」开头时，监听器返回 `true`，聊天服务跳过这条消息。其他中间件仍可处理它。

示例中的 `import type {}` 引入了[事件声明](../plugin/events#listening)。请将 `@chatluna/chat` 添加到插件的开发依赖中。

### 替换输入文本 {#replacing-text}

监听器返回字符串时，聊天服务会将返回值作为新的输入。例如，可以把以「校对：」开头的消息展开为完整的校对请求。

```ts twoslash
import type {} from '@chatluna/chat'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('chat/before-receive', (session) => {
  const prefix = '校对：'
  if (!session.content?.startsWith(prefix)) return undefined
  return '只改错别字，保留语气。原文：' + session.content.slice(prefix.length)
})
```

替换仅对聊天服务生效，平台上的原消息保持原样。`chat/before-receive` 通过 `serial` 分发。第一个返回字符串的监听器会终止后续监听器的执行。详见[采用第一个结果](../plugin/events#short-circuiting)。

## 转换消息元素 {#transform}

有些平台会用专门的元素表示表情。假设一个适配器用 `<sticker name="鼓掌"/>` 表示「鼓掌」，我们可以将它转换为一段模型能读懂的文字。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/transform'

export const inject = ['chatluna:transform']

export function apply(ctx: Context) {
  ctx.chatluna.transform.element('sticker', element => {
    const name = element.attrs.name
    if (typeof name === 'string') return { type: 'text', text: '[' + name + ']' }
  })
}
```

这里的回调只处理带有名称的表情。省略返回值时，转换器会继续尝试后面的处理函数。要将处理范围限定到某个平台，可以给元素名加上平台前缀，例如 `demo:sticker`。

发送时，`block()` 可以把指定类型的内容块转换回 Satori 元素。例如，下面的处理函数会把单独的 `[鼓掌]` 还原为表情。它会处理所有使用这个转换器的会话。如果只有某个平台支持这种表情，可以在[投递前](#reply-and-delivery)根据 `payload.session.platform` 处理。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/transform'
declare const ctx: Context
// ---cut---
import { h } from '@satorijs/core'

ctx.chatluna.transform.block('text', block => {
  if (block.type === 'text' && block.text === '[鼓掌]') {
    return h('sticker', { name: '鼓掌' })
  }
}, 10)
```

最后一个参数 `10` 是优先级。它高于默认的 `0`，因此这个函数会先于内置的文本转换器执行。更多返回值见[消息转换器](/api/transform#element)。

## 投递钩子 {#reply-and-delivery}

一条回复可能拆成多条平台消息。要给本轮的第一条普通回复添加一次前缀，可以在拆分前修改 `reply.content`。

```ts twoslash
import type {} from '@chatluna/chat'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
import { h } from '@satorijs/core'

ctx.on('chat/before-reply', (reply) => {
  if (reply.index === 0) {
    reply.content = ['【活动通知】', ...h.normalize(reply.content)]
  }
})
```

`chat/before-reply` 处理的是尚未拆分的模型回复。`index` 从 `0` 开始，表示这条回复在当前回合中的位置。已经显示出来的流式片段、后续编辑以及插件自己发送的消息会走其他路径。

要逐个处理发送或编辑的消息片段，可以监听 `chat/before-send`。下面的例子会输出调试日志，请先引入 `@cordisjs/logger` 的类型，并在 `inject` 中加入 `std:logger`。

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('chat/before-send', async (payload, next) => {
  ctx.std.logger.debug('%s on %s', payload.kind, payload.session.platform)
  return next()
})
```

同一条流式回复可能触发一次 `send` 和多次 `edit`。因此，`chat/before-send` 的调用次数取决于[投递方式](/architecture/delivery#updates)。

:::tip
`chat/before-send` 的处理链结束后，发送逻辑还会读取 `payload.content`。如果需要拦下一个片段，请参考[发送前处理](../plugin/events#waterfall)。
:::

### 取得发送结果 {#sent}

如果要记录平台最终分配的消息 ID，可以监听 `chat/sent`。例如，下面的插件只记录指令回复。

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('chat/sent', ({ source, command, routeId, messageIds }) => {
  if (source !== 'command') return
  ctx.std.logger.debug('%s %s %s', routeId, command, messageIds.join(', '))
})
```

一条回复可能拆成几条平台消息，因此 `messageIds` 是数组。定时任务也能主动发消息，这时可以直接用 `routeId` 判断投递位置。完整的字段见[聊天事件](/api/chat-events#chat-sent)。

## 按会话配置 {#per-chat}

要按群设置前缀，可以定义一个[路由命名空间](./routing)，在回调中根据 `session` 读取当前会话的配置。
