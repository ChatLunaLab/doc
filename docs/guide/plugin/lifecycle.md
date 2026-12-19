# 生命周期

理解 Cordis 4 中插件 Fiber 的挂载顺序、副作用自动回收机制以及热重载边界。

## 插件树模型

运行中的 ChatLuna 实例由一棵 Cordis 插件树组成。每个挂载的插件对应一个 Fiber 节点，并持有独立的上下文 `ctx`。插件调用 `ctx.on`、`ctx.command`、`ctx.effect` 或 `ctx.plugin` 产生的注册项，全部归属于该 Fiber；当父插件卸载或重载时，框架会自下而上依次销毁所有子 Fiber 并执行清理回调。

## 入口约束

当插件在清单中启用且 `inject` 声明的依赖全部就绪后，框架调用 `apply(ctx, config)`：

```ts
import type { Context } from 'cordis'
import { detached } from '@chatluna/utils'

export const name = 'sync-worker'
export const inject = ['database'] as const

export function apply(ctx: Context) {
  ctx.effect(() => {
    const controller = new AbortController()
    detached(ctx, 'sync-worker warmup', () => warmup(controller.signal))
    return () => controller.abort()
  })
}

async function warmup(_signal: AbortSignal) {
  // 异步预热逻辑
}
```

- 保持 `apply` 同步返回，不要仅为了启动后台任务而把整个 `apply` 设为 `async`。
- 对于脱离主流程执行的后台异步任务或定时器回调，使用 `@chatluna/utils` 提供的 `detached(ctx, label, () => ...)` 捕获异常并输出到 `ctx.logger`，禁止写裸 `void promise`。

## 副作用管理

`ctx.effect(callback)` 接收一个返回清理函数的回调（也支持返回异步清理函数，框架会在卸载或热重载时 `await` 清理完成）：

```ts
import type { Context } from 'cordis'

export function apply(ctx: Context) {
  ctx.effect(() => {
    const client = connectBroker()
    return async () => {
      await client.close()
    }
  })
}

function connectBroker() {
  return {
    close: async () => {}
  }
}
```

- `ctx.plugin(SubPlugin, config)` 挂载子插件并返回对应的清理函数。
- `ctx.inject(['service'], (scopedCtx) => ...)` 仅在指定服务全部可用时挂载子插件树；当其中任一依赖服务被卸载时，整个子作用域会自动卸载。

## 热重载边界

开发模式下修改文件保存后，框架先卸载旧 Fiber（触发所有清理函数），再重新求值模块并创建新的 Fiber。

- **不要保存模块级可变状态**：模块顶层的 `let` 缓存或连接实例在热重载时不会被 `ctx.effect` 自动销毁，容易造成内存泄漏或事件监听器重复绑定。请把状态放进 `Service` 实例或 `apply` 作用域内部。
- **不要缓存跨 Fiber 的 `ctx`**：始终使用当前调用传入的 `ctx`，不要把某个已卸载插件的上下文存进全局单例复用。

## 注意事项

- 不要在插件内部手动调用 `ctx.fiber.dispose()` 去销毁其他插件的 Fiber，资源归属应严格遵循当前上下文树。
- 需要持久化按会话隔离的数据时，挂载到会话对象或通过服务管理，不要在模块级 `Map` 中无界累积。

## 下一步

- [服务注入](./service)
- [事件系统](./events)
- [Cordis 基础参考](/api/cordis)
