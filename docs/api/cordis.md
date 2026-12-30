# ChatLuna 插件 {#cordis}

:::info 参考
ChatLuna 插件基于 Cordis 4 的插件系统。关于上下文、插件实例和服务的完整接口，请参阅以下文档。

- [Cordis 上下文](https://cordis.dev/reference/cordis/cordis/context)
- [Cordis 插件实例](https://cordis.dev/reference/cordis/cordis/fiber)
- [Cordis 服务](https://cordis.dev/reference/cordis/cordis/service)
- [Koishi 上下文](https://koishi.chat/zh-CN/api/core/context.html)
:::

ChatLuna 插件可以导出 `name`、`inject`、`Config` 和 `apply`。Cordis 等待依赖的服务就绪后调用 `apply(ctx, config)`，传入插件上下文和解析后的配置。完整的挂载过程见[生命周期](/guide/plugin/lifecycle)，依赖声明见[服务注入](/guide/plugin/service)。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/preset'
import type {} from '@cordisjs/logger'

export const inject = ['chatluna:presets', 'std:logger']

export function apply(ctx: Context) {
  ctx.std.logger.debug('presets: %d', ctx.chatluna.presets.list().length)
}
```

## ctx.use() {#plugin}

在当前上下文中挂载子插件。子插件可以是函数、类或带有 `apply` 的对象。`config` 是否必填由插件声明的配置类型决定。

**类型**

```ts twoslash
import type { Component, Fiber } from 'cordis'
interface Context {
// ---cut---
use<P extends Component>(
  component: P,
  ...args: Component.Args<P>
): Fiber<Component.Instance<P>>
// ---cut-after---
}
```

**返回值**

`ctx.use()` 同步返回一个 Fiber。调用 `fiber.dispose()` 可以提前卸载插件。父插件卸载时，Cordis 会一起卸载子插件。

对 Fiber 使用 `await` 会等待本次加载结束。类插件返回构造出的实例，函数插件和带有 `apply` 的对象返回 `undefined`。如果插件仍在等待依赖，`await` 会抛出代码为 `PENDING` 的 `FiberError`。需要等待依赖出现时，使用 [`ctx.inject()`](#inject)。

**示例**

```ts twoslash
import type { Context, Service } from 'cordis'
declare class Greeter extends Service {
  constructor(ctx: Context)
  greet(name: string): string
}
declare const ctx: Context
// ---cut---
const child = ctx.use(Greeter)
//    ^?
const greeter = await child
//    ^?
console.log(greeter.greet('小明'))
await child.dispose()
```

示例中的 `Greeter` 定义见 [Service](#service)。从旧版迁移时，可以将 `ctx.plugin()` 改为 `ctx.use()`，并检查原先对返回值使用 `await` 的位置。

## ctx.inject() {#inject}

在依赖全部可用时挂载子插件。依赖失效时释放子插件的注册，依赖恢复后再挂载。

```ts twoslash
import type { Component, Fiber, Inject } from 'cordis'
interface Context {
// ---cut---
inject(
  deps: Inject,
  callback: Component.Function<void>
): Fiber<void>
// ---cut-after---
}
```

```ts twoslash
import type {} from '@chatluna/preset'
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.inject(['chatluna:presets', 'std:logger'], (scoped) => {
  scoped.std.logger.debug('presets: %d', scoped.chatluna.presets.list().length)
})
```

整个插件都需要某项服务时，在模块顶层导出 `inject`。只有部分功能需要此服务时，在 `ctx.inject()` 回调中使用传入的子上下文注册该功能。

## ctx.get() {#get}

同步查询可选服务。服务不可用时返回 `undefined`。在实际调用处读取可以反映插件的运行状态。

```ts twoslash
import type { Context } from 'cordis'
interface ContextMethods {
// ---cut---
get<K extends string & keyof Context>(name: K): Context[K] | undefined
// ---cut-after---
}
```

```ts twoslash
import type {} from '@chatluna/trace'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const trace = ctx.get('trace')
//    ^?
const span = trace?.current(ctx)
```

## ctx.effect() {#effect}

将资源的初始化和清理绑定到当前插件实例。初始化函数返回清理函数。卸载时，Cordis 会等待异步清理完成。

```ts twoslash
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.effect(() => {
  const timer = setInterval(() => ctx.std.logger.debug('tick'), 60_000)
  return () => clearInterval(timer)
}, 'status-timer')
```

`ctx.on()`、`ctx.command()` 和 `ctx.tools.define()` 等方法已经管理自身的注册周期。

## ctx.std.logger {#logger}

由 `@cordisjs/logger` 提供。插件应在 `inject` 中声明 `std:logger`。`debug()`、`info()`、`warn()` 和 `error()` 使用当前插件的日志名称，调用 `ctx.std.logger(name)` 可以为一组日志单独命名。

```ts twoslash
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
declare const words: Map<string, string>
declare const ctx: Context
// ---cut---
const log = ctx.std.logger('dictionary')
log.info('loaded %d words', words.size)
```

## ctx.std {#standard-services}

Cordis 的标准服务使用 `std:` 前缀。下面列出了几个常用成员。使用时需要引入相应包的类型声明，并在 [`inject`](/guide/plugin/service#service-names) 中写出完整名称。

- `std:fs` 提供 `ctx.std.fs`，包括文件读写、目录操作和监听。相对路径的基准见[文件路径](/guide/develop/config#file-paths)。
- `std:http` 提供 `ctx.std.http`，用于向其他服务发送请求。
- `std:server` 提供 `ctx.std.server`，用于注册路由。ChatLuna 的[访问认证](./server)由 `chatluna:server` 提供。
- `std:timer` 提供 `ctx.std.timer`。通过 `timeout()` 和 `interval()` 创建的定时器随调用插件卸载。
- `std:packageManager` 提供 `ctx.std.packageManager`，负责执行依赖安装。修改实例中的插件时，使用[包管理服务](./installer)。

## Service {#service}

服务类在构造函数中调用 `super(ctx, name)`。通过模块增强为 `Context` 声明同名属性。以下示例使用 `chatluna:greeter`，注入后通过 `ctx.chatluna.greeter` 访问。

```ts twoslash
import { Service, type Context } from 'cordis'

export type {} from 'chatluna/namespace'

declare module 'cordis' {
  interface Context {
    'chatluna:greeter': Greeter
  }
}

export default class Greeter extends Service {
  constructor(ctx: Context) {
    super(ctx, 'chatluna:greeter')
  }

  greet(name: string) {
    return '你好，' + name
  }
}
```
