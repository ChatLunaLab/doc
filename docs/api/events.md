# 事件分发 {#events}

:::info 参考
ChatLuna 使用 Cordis 分发事件。关于监听器的注册、调用顺序和 Koishi 的内置事件，请参阅以下文档。

- [Cordis 事件分发](https://cordis.dev/reference/cordis/cordis/events)
- [Koishi 事件系统](https://koishi.chat/zh-CN/api/service/events.html)
- [Koishi 内置事件](https://koishi.chat/zh-CN/api/core/events.html)
- [聊天事件](./chat-events)
- [代理事件](./agent-events)
- [事件系统](/guide/plugin/events)
:::

插件通过模块增强向 `cordis` 的 `Events` 接口添加事件名和参数类型。事件的发起方选择分发方法，决定是否等待监听器，以及如何处理返回值。

## ctx.on() {#on}

注册监听器。返回的函数可以提前取消监听。`once()` 在第一次触发后自动移除监听器。

```ts twoslash
import type { Disposable, EventOptions, Events } from 'cordis'
interface Context {
// ---cut---
on<K extends keyof Events>(
  name: K,
  listener: Events[K],
  options?: EventOptions
): Disposable<void>
once<K extends keyof Events>(
  name: K,
  listener: Events[K],
  options?: EventOptions
): Disposable<void>
// ---cut-after---
}
```

`prepend: true` 将监听器放到队列前面。

```ts twoslash
import type {} from '@chatluna/chat'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('chat/before-receive', session => {
  if (session.content?.startsWith('随手记：')) return true
}, { prepend: true })
```

## ctx.emit() {#emit}

按注册顺序调用监听器，返回 `void`。异步监听器的工作可能在 `emit()` 返回后继续。

## ctx.parallel() {#parallel}

调用所有匹配的监听器，返回 `Promise<void>`。等待所有监听器完成后，如果有监听器失败，Promise 以 `AggregateError` 拒绝。

## ctx.serial() {#serial}

依次等待监听器，返回第一个既非 `undefined` 也非 `null` 的结果。**`false`、`0` 和空字符串都会终止分发**。所有监听器都没有提供结果时，返回的 Promise 兑现为 `undefined`。

```ts twoslash
import type { Context } from 'cordis'
declare const dictionary: Map<string, string>
declare const ctx: Context
// ---cut---
declare module 'cordis' {
  interface Events {
    'dictionary/lookup'(word: string): string | undefined
  }
}

ctx.on('dictionary/lookup', word => dictionary.get(word))
const meaning = await ctx.serial('dictionary/lookup', '朔')
```

## ctx.bail() {#bail}

同步执行与 `serial()` 相同的短路判断。监听器返回 Promise 时，分发器直接取得这个 Promise，因此异步检查应使用 `serial()`。

## ctx.waterfall() {#waterfall}

按顺序调用处理链。每个监听器接收 `next`，调用它时才进入下一个监听器。链末调用发起方提供的末端函数。同一监听器重复调用 `next()` 会抛出错误。

```ts twoslash
import type {} from '@chatluna/chat'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('chat/before-send', async (payload, next) => {
  console.log('sending to', payload.session.platform)
  return next()
})
```

## 插件实例的事件 {#fiber-events}

插件自身的配置更新使用 [`ctx.fiber.on('update', listener)`](/guide/plugin/lifecycle#updating-config)。在需要了解服务可用状态的情况下，优先通过 [`ctx.inject()`](./cordis#inject) 挂载子插件。

Cordis 还提供了独立的 `EventEmitter`。上面的 `parallel`、`serial` 和 `waterfall` 分别对应事件对象上的 `emitAsync`、`bailAsync` 和 `cascade`。监听 ChatLuna 的全局事件时，仍然可以通过 `ctx.on()` 使用事件名称。

## 事件作用域 {#scope}

带有分发对象的重载将对象放在事件名之前。例如 `ctx.serial(session, name, session)` 中，第一个 `session` 用于匹配作用域并作为监听器的 `this`。事件名后的 `session` 才是监听器收到的参数。
