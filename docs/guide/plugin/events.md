# 事件系统

使用 Cordis 事件总线订阅生命周期变化、拦截处理管线或广播领域通知。

## 命名规范

ChatLuna 事件名统一使用全小写的 `domain/verb` 格式，分为两类语义：

- `domain/before-x`：串行拦截钩子，监听器可通过返回值中止流程（如返回 `true` 或 `{ block: string }`）或改写输入载荷。
- `domain/x`：只读通知事件，用于向外部模块广播状态变更，不改变既有流程走向。

通过模块增强将自定义事件签名写入 `cordis` 的 `Events` 接口：

```ts
import type { Context } from 'cordis'
import type { Awaitable } from '@chatluna/utils'

export interface NoteSavedEvent {
  readonly id: string
}

declare module 'cordis' {
  interface Events {
    'notes/before-save'(payload: { text: string }): Awaitable<boolean | void>
    'notes/saved'(payload: NoteSavedEvent): void
  }
}

export function apply(ctx: Context) {
  ctx.on('notes/before-save', (payload) => {
    if (!payload.text.trim()) return true
  })

  ctx.on('notes/saved', (event) => {
    ctx.logger.debug('saved note %s', event.id)
  })
}
```

通过 `ctx.on()` 注册的监听器自动绑定到当前 Fiber，插件卸载或重载时自动注销。

## 调度模式

Cordis 提供四种事件触发方法，根据业务语义选择：

| 方法 | 语义 | 框架示例 |
| --- | --- | --- |
| `ctx.emit(event, ...args)` | 同步广播，不等待异步回调 | `chatluna/engines-change`、`chat/reset` |
| `ctx.parallel(event, ...args)` | 并行等待所有异步监听器完成 | `chatluna/rules-change`、`chatluna/engine-turn` |
| `ctx.serial(event, ...args)` | 串行执行；`before-*` 钩子任一监听器返回真值即停止并返回 | `chat/before-receive`、`chatluna/tool-before` |
| `ctx.waterfall(event, ...args)` | 洋葱模型，监听器调用 `await next()` 向下传递并改写返回值 | `chat/before-send` |
| `ctx.bail(event, ...args)` | 同步短路，首个返回非 `undefined` 值的监听器决定最终结果 | `chat/resolve-conversation-key`、`chat/encode-message-id` |

涉及单条聊天消息的串行事件（如 `chat/before-receive`、`chat/before-open`），框架会通过 `ctx.serial(session, ...)` 按会话作用域过滤监听上下文。

## 洋葱模型拦截

`chat/before-send` 采用 `waterfall` 调度，监听器可以在 `next()` 前后改写外发片段 `payload.content`：

```ts
import type { Context } from 'cordis'

export function apply(ctx: Context) {
  ctx.on('chat/before-send', async (payload, next) => {
    const result = await next()
    return result
  })
}
```

如果不调用 `next()`，发送管线将在当前监听器处被拦截，不再向平台适配器投递。

## 注意事项

- 在同步事件监听器或普通同步函数中触发 `ctx.parallel` / `ctx.serial` 时，用 `detached(ctx, label, () => ctx.parallel(...))` 包裹，不要写裸 `void ctx.parallel(...)`，以免未捕获异常静默丢失。
- 避免在 `domain/x` 通知事件的载荷上修改业务数据；需要允许第三方改写数据时应使用 `domain/before-x` 或 `waterfall`。

## 下一步

- [生命周期](./lifecycle)
- [服务注入](./service)
- [消息管线](/architecture/chat-pipeline)
