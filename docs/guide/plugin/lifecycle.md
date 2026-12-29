# 生命周期 {#lifecycle}

Cordis 管理插件从启动到卸载的整个生命周期。例如，[第一个插件](../develop/first-plugin)在 `apply` 中调用 `ctx.command()` 注册指令。停用插件时，Cordis 会自动注销该指令。

## 插件实例 {#plugin-instances}

每当 Cordis 加载一个插件时，它都会为这次加载创建一个**插件实例** (Fiber)。同一份代码可以被加载多次，每个实例都有自己的上下文 `ctx`、配置和运行状态。

试着把 `hello` 的 `apply` 换成下面的写法。为了看清实例的变化，我们先用一个变量记录这条指令被调用了多少次。

```ts{2,4}
export function apply(ctx: Context) {
  let count = 0
  ctx.command('hello').action(() => {
    count += 1
    return `这是第 ${count} 次问好。`
  })
}
```

连续发送两次 `/hello`，你会依次看到 `1` 和 `2`。在「插件设置」中停用这个插件，再重新启用，下一次得到的又是 `1`。

这是因为每次执行 `apply` 都会创建一个新的 `count`，只有这次注册的回调会访问它。这里统计的是整个插件实例收到的问候，几个群里的人会共同增加这个数字。如果希望重启后仍能接着计数，可以把结果[写入数据库](../extend/storage)。

:::tip 模块作用域
同一个模块可能只求值一次。如果把 `count` 声明在模块顶层，多个插件实例就会读写同一个变量。停用其中一个实例，也不会让模块重新求值。
:::

## 启动条件 {#activation}

Cordis 加载了模块后，还要检查插件通过 `inject` 声明的服务。例如，`hello` 需要 `koishi`。如果这项服务还没就绪，插件就会等待。服务可用后，Cordis 才会调用 `apply`。

```mermaid
flowchart TD
    A[加载已启用的插件条目] --> B[等待必选服务]
    B -->|服务就绪| C[调用 apply]
    C --> D[运行中]
    D -->|必选服务被移除| E[清理本次注册的资源]
    E --> B
    D -->|停用插件| F[清理资源并卸载实例]
```

上图省略了启动失败的情况。如果 `apply` 抛出异常，可以在「插件设置」中选中这个插件，切换到「日志」查看错误。如果它一直在等待，可以[查看缺少的服务](./service#using-a-service)。

## 清理副作用 {#cleanup}

注册指令、监听事件、打开文件，都会对当前函数之外的环境产生影响。这些操作通常称为**副作用** (Side Effects)。`ctx.command()` 和 `ctx.on()` 会把注册记录交给当前实例管理。实例卸载时，Cordis 就知道要移除哪些指令和监听器了。

直接调用 Node.js 的 `watch()` 创建的文件监听器需要在插件卸载时手动关闭。否则，每次重载都会增加一个监听器，同一次文件修改也会触发多次回调。

我们可以把创建监听器的代码放进 `ctx.effect()`，并返回一个清理函数。

```ts{5,9} [src/index.ts]
import { watch } from 'node:fs'
import type { Context } from 'cordis'

export function apply(ctx: Context) {
  ctx.effect(() => {
    const watcher = watch(new URL('./', import.meta.url), (_, filename) => {
      ctx.logger.debug('changed: %s', filename)
    })
    return () => watcher.close()
  })
}
```

这里监听的是入口模块所在的目录。`ctx.effect()` 会立即调用传入的函数。稍后停用或重新加载插件时，Cordis 会调用它返回的函数，关闭这个监听器。

如果实例加载了 `@chatluna/runtime-watcher`，也可以直接使用 [`ctx.chatluna_watcher.watch()`](/api/watcher#watch)。这个方法已经将监听器注册到当前插件的生命周期中。

### 异步清理 {#async-cleanup}

有些资源需要等写入完成后才能关闭。清理函数可以返回一个 Promise，Cordis 在卸载时会等待它完成。例如，假设 `connect()` 返回的客户端有一个异步的 `close()` 方法。

```ts
ctx.effect(() => {
  const client = connect()
  return () => client.close()
})
```

如果关闭前还要刷新缓冲区，并且两个操作有先后顺序，就把它们写在同一个清理函数里。不同的 `ctx.effect()` 注册之间没有这样的顺序保证。

## 挂载子插件 {#child-plugins}

随着插件逐渐变大，你可能想把一组指令移到自己的文件中。我们可以把注册指令的代码写成一个单独的插件，再从入口加载它。

::: code-group

```ts [src/index.ts]
import type { Context } from 'cordis'
import * as commands from './commands.js'

export const name = 'hello'

export function apply(ctx: Context) {
  ctx.plugin(commands)
}
```

```ts [src/commands.ts]
import type { Context } from 'cordis'
import type {} from 'koishi'

export const name = 'hello-commands'
export const inject = ['koishi']

export function apply(ctx: Context) {
  ctx.command('hello', '打个招呼').action(() => '你好，世界！')
}
```

:::

这里使用了整个 `commands` 模块，这样 Cordis 就能读到它的 `inject` 声明。`ctx.plugin()` 返回子插件的 Fiber。子插件有自己的 `ctx`，只有它需要等待 `koishi`。停用父插件时，子插件也会一起卸载。

如果指令只在另一个插件提供的服务可用时才有意义，还可以直接使用 [`ctx.inject()`](./service#conditional-injection)。
