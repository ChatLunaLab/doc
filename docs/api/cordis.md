# ChatLuna 插件 {#cordis}

:::info 参考
ChatLuna 插件基于 Cordis 4 的插件系统。关于上下文、插件实例和服务的完整接口，请参阅以下文档。

- [Cordis 上下文](https://cordis.dev/reference/cordis/cordis/context)
- [Cordis 插件实例](https://cordis.dev/reference/cordis/cordis/fiber)
- [Cordis 服务](https://cordis.dev/reference/cordis/cordis/service)
- [Koishi 上下文](https://koishi.chat/zh-CN/api/core/context.html)
:::

ChatLuna 插件可以导出 `name`、`inject`、`Config` 和 `apply`。Cordis 等待依赖的服务就绪后调用 `apply(ctx, config)`，传入插件上下文和解析后的配置。完整的挂载过程见[生命周期](/guide/plugin/lifecycle)，依赖声明见[服务注入](/guide/plugin/service)。

```ts
import type { Context } from 'cordis'
import type {} from '@chatluna/preset'

export const inject = ['presets']

export function apply(ctx: Context) {
  ctx.logger.debug('presets: %d', ctx.presets.list().length)
}
```

## ctx.plugin() {#plugin}

在当前上下文中挂载一个子插件。返回的插件实例 (`Fiber`) 可以等待。`await` 得到该实例后，可以调用 `dispose()` 提前卸载它。

**类型**

```ts
plugin<P extends Plugin>(
  plugin: P,
  ...args: Spread<GetPluginConfig<P>>
): Fiber & PromiseLike<Fiber>
```

**示例**

```ts
const child = await ctx.plugin(dictionary)
await child.dispose()
```

`config` 是否必填由子插件的配置类型决定。父插件卸载时，Cordis 也会卸载仍在运行的子插件。

## ctx.inject() {#inject}

在依赖全部可用时挂载子插件。依赖失效时释放子插件的注册，依赖恢复后再挂载。

```ts
inject(
  deps: Inject,
  callback: Plugin.Function<void>
): Fiber & PromiseLike<Fiber>
```

```ts
ctx.inject(['presets'], (scoped) => {
  scoped.logger.debug('presets: %d', scoped.presets.list().length)
})
```

整个插件都需要某项服务时，在模块顶层导出 `inject`。只有部分功能需要此服务时，在 `ctx.inject()` 回调中使用传入的子上下文注册该功能。

## ctx.get() {#get}

同步查询可选服务。服务不可用时返回 `undefined`。在实际调用处读取可以反映插件的运行状态。

```ts
get<K extends string & keyof this>(
  name: K,
  strict?: boolean
): this[K] | undefined
```

```ts
const trace = ctx.get('trace')
const span = trace?.current(ctx)
```

## ctx.effect() {#effect}

将资源的初始化和清理绑定到当前插件实例。初始化函数返回清理函数。卸载时，Cordis 会等待异步清理完成。

```ts
ctx.effect(() => {
  const timer = setInterval(() => ctx.logger.debug('tick'), 60_000)
  return () => clearInterval(timer)
}, 'status-timer')
```

`ctx.on()`、`ctx.command()` 和 `ctx.tools.define()` 等方法已经管理自身的注册周期。

## ctx.logger {#logger}

当前插件的日志器。日志保留插件的来源信息，可通过 `debug()`、`info()`、`warn()` 和 `error()` 选择日志级别。更多用法见 [Koishi 日志输出](https://koishi.chat/zh-CN/api/utils/logger.html)。

## Service {#service}

服务类在构造函数中调用 `super(ctx, name)`。通过模块增强为 `Context` 声明同名属性。

```ts
import { Service, type Context } from 'cordis'

declare module 'cordis' {
  interface Context {
    greeter: Greeter
  }
}

export default class Greeter extends Service {
  constructor(ctx: Context) {
    super(ctx, 'greeter')
  }

  greet(name: string) {
    return '你好，' + name
  }
}
```
