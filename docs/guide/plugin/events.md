# 事件系统 {#events}

一个插件可以通过[服务](./service)调用另一个插件的方法。有时我们只想知道某件事发生了，比如用户新建了一段对话。此时，可以监听负责这件事的插件发出的**事件**。

## 监听事件 {#listening}

重置对话时，ChatLuna 会发出 [`chat/reset`](/api/chat-events#chat-reset) 事件。下面的插件会把这次重置对应的会话键写入调试日志。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/chat'
import type {} from '@cordisjs/logger'

export const inject = ['std:logger']

export function apply(ctx: Context) {
  ctx.on('chat/reset', ({ conversationKey }) => {
    ctx.std.logger.debug('conversation reset: %s', conversationKey)
  })
}
```

`ctx.on()` 的第一个参数是事件名，第二个参数是监听器。监听器接收什么参数由事件的类型声明决定。这里的 `import type {} from '@chatluna/chat'` 让编辑器读到 `chat/reset` 等事件的声明。请把对应的包加入插件的开发依赖。

如果你只关心第一次重置，可以使用 `ctx.once()`。也可以保存 `ctx.on()` 返回的函数，提前取消监听。

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const stop = ctx.on('chat/reset', () => {
  ctx.std.logger.info('conversation reset')
})

// 之后不再需要监听时
stop()
```

停用插件时，Cordis 也会自动移除这个插件注册的监听器。

## 定义自己的事件 {#custom-events}

回到 `/hello` 的例子。假设有个插件希望限制名字的长度，另一个插件想统计生成了多少次问候语。我们可以让 `hello` 在生成问候语前后各发出一个事件。

```ts{4-9,15,17} twoslash [src/hello.ts]
import type { Context } from 'cordis'
import type {} from 'koishi'

declare module 'cordis' {
  interface Events {
    'hello/before-greet'(target: string): true | void | Promise<true | void>
    'hello/greeted'(target: string): void
  }
}

export const name = 'hello'
export const inject = ['koishi']

export function apply(ctx: Context) {
  ctx.command('hello [target:string]').action(async (_, target = '世界') => {
    if (await ctx.serial('hello/before-greet', target)) return '请换个名字。'
    const reply = '你好，' + target + '！'
    ctx.emit('hello/greeted', target)
    return reply
  })
}
```

我们通过[模块增强](./service#providing-a-service)把两个事件的签名写进 `Events`。`hello/before-greet` 允许监听器返回 `true`，让调用方提前结束处理。`hello/greeted` 只通知其他插件问候语已经生成。

下面是另一个插件监听这两个事件的方式。

```ts twoslash [src/filter.ts]
// @filename: hello.ts
import type { Context } from 'cordis'
import type {} from 'koishi'

declare module 'cordis' {
  interface Events {
    'hello/before-greet'(target: string): true | void | Promise<true | void>
    'hello/greeted'(target: string): void
  }
}

export const name = 'hello'
export const inject = ['koishi']

export function apply(ctx: Context) {
  ctx.command('hello [target:string]').action(async (_, target = '世界') => {
    if (await ctx.serial('hello/before-greet', target)) return '请换个名字。'
    const reply = '你好，' + target + '！'
    ctx.emit('hello/greeted', target)
    return reply
  })
}
// @filename: index.ts
// ---cut---
import type { Context } from 'cordis'
import type {} from './hello.js'
import type {} from '@cordisjs/logger'

export const inject = ['std:logger']

export function apply(ctx: Context) {
  ctx.on('hello/before-greet', (target) => {
    if (target.length > 20) return true
    return undefined
  })

  ctx.on('hello/greeted', () => {
    ctx.std.logger.info('greeting created')
  })
}
```

将这两个模块放进 `external/hello/src/`，再从入口[挂载它们](./lifecycle#child-plugins)。

```ts twoslash [src/index.ts]
// @filename: hello.ts
import type { Context } from 'cordis'
import type {} from 'koishi'

declare module 'cordis' {
  interface Events {
    'hello/before-greet'(target: string): true | void | Promise<true | void>
    'hello/greeted'(target: string): void
  }
}

export const name = 'hello'
export const inject = ['koishi']

export function apply(ctx: Context) {
  ctx.command('hello [target:string]').action(async (_, target = '世界') => {
    if (await ctx.serial('hello/before-greet', target)) return '请换个名字。'
    const reply = '你好，' + target + '！'
    ctx.emit('hello/greeted', target)
    return reply
  })
}
// @filename: filter.ts
import type { Context } from 'cordis'
import type {} from './hello.js'
import type {} from '@cordisjs/logger'

export const inject = ['std:logger']

export function apply(ctx: Context) {
  ctx.on('hello/before-greet', (target) => {
    if (target.length > 20) return true
    return undefined
  })

  ctx.on('hello/greeted', () => {
    ctx.std.logger.info('greeting created')
  })
}
// @filename: index.ts
// ---cut---
import type { Context } from 'cordis'
import * as hello from './hello.js'
import * as filter from './filter.js'

export function apply(ctx: Context) {
  ctx.use(hello)
  ctx.use(filter)
}
```

发送 `/hello 小明`，你会收到「你好，小明！」，日志中也会出现 `greeting created`。换一个超过 20 个英文字母的名字再试一次。这次指令直接返回「请换个名字。」，后面的 `hello/greeted` 就不会触发了。

## 多个监听器的执行顺序 {#dispatching}

事件名中的 `before-` 是一种约定。真正决定怎样处理监听器返回值的，是发出事件时调用的方法。

### 通知所有监听器 {#notifications}

上面的 `ctx.emit()` 会依次调用监听器，忽略它们的返回值。如果有一个监听器开始异步写入统计数据，`emit()` 会继续往下执行。

如果需要等到所有监听器都完成，可以在异步函数中使用 `await ctx.parallel('hello/greeted', target)`。各个监听器可以并发执行。即使其中一个失败，Cordis 也会等其他监听器结束，然后用 `AggregateError` 报告错误。

### 采用第一个结果 {#short-circuiting}

`ctx.serial()` 每次只调用一个监听器，等待它返回结果，再决定是否调用下一个。`ctx.bail()` 也会在拿到结果时停止，不过它是同步的，适合当场就能得到结果的查询。例如，ChatLuna 会通过 `chat/resolve-conversation-key` 询问插件应该使用哪个会话键。

这两种方法都只在监听器返回 `undefined` 或 `null` 时继续分发。**`false`、`0` 和空字符串都会结束分发**。在问候的例子里，如果名字没有超过 20 个字符，我们就让回调返回 `undefined`，这样其他插件仍然有机会检查这个名字。

## 处理一条聊天消息 {#chat-messages}

来看一个 ChatLuna 中实际使用的事件。聊天服务在处理收到的消息时，会执行类似下面的代码。

```ts twoslash
import type {} from '@chatluna/chat'
import type { Session } from '@satorijs/core'
import type { Context } from 'cordis'
declare const session: Session
declare const ctx: Context
// ---cut---
const result = await ctx.serial(session, 'chat/before-receive', session)
//    ^?
```

这里的两个 `session` 用途不同。事件名前的对象决定本次分发的作用域，同时作为监听器的 `this`。事件名后的对象是传给监听器的第一个参数。

在已经引入 `@chatluna/chat` 类型的插件中，可以像这样跳过某条消息。

```ts twoslash
import type {} from '@chatluna/chat'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('chat/before-receive', (session) => {
  if (session.content === '[跳过]') return true
  return undefined
})
```

这里的 `true` 表示让聊天服务忽略这条消息，其他中间件仍然可以处理它。返回一个字符串，聊天服务会用它替换交给引擎的文字。返回 `undefined` 则让后面的监听器继续判断。

### 发送前处理 {#waterfall}

有时，多个插件需要先后处理同一份内容。比如，一个插件展开消息里的自定义元素，另一个插件再审核展开后的文字。`chat/before-send` 使用 `ctx.waterfall()` 把这些处理串起来。

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('chat/before-send', async (payload, next) => {
  const start = Date.now()
  const result = await next()
  ctx.std.logger.debug('message preparation took %d ms', Date.now() - start)
  return result
})
```

`next()` 会调用下一个监听器。最后一个监听器执行完后，控制流回到上面的 `await next()` 处，因此我们可以测出后续处理花了多长时间。每个监听器至多调用一次 `next()`。

:::tip 阻止发送
发送逻辑会在整条处理链结束后读取 `payload.content`。跳过 `next()` 只会跳过后续处理，原来的内容仍可能被发出去。如果要拦下这个片段，可以把 `payload.content` 设为 `[]` 并返回 `payload`。如果只想拦下一条尚未拆分的模型回复，可以在 `chat/before-reply` 中返回 `true`。
:::

关于一条消息从接收到发出会经历哪些步骤，请参阅[消息管线](/architecture/chat-pipeline)。
