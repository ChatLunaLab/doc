# ChatLuna 事件 {#chatluna-events}

:::info 参考
ChatLuna 事件通过 Cordis 的 `ctx.on()` 订阅。关于分发方式和聊天平台的通用事件，请参阅以下文档。

- [Cordis 事件分发](https://cordis.dev/reference/cordis/cordis/events)
- [Koishi 内置事件](https://koishi.chat/zh-CN/api/core/events.html)
- [事件分发](./events)
- [扩展点索引](./extension-services)
:::

事件名决定监听器的参数和返回类型。以下示例为每轮对话的第一条普通回复添加前缀。

```ts
import type { Context } from 'cordis'
import type {} from '@chatluna/chat'
import { h } from '@satorijs/core'

export function apply(ctx: Context) {
  ctx.on('chat/before-reply', reply => {
    if (reply.index === 0) reply.content = ['通知：', ...h.normalize(reply.content)]
  })
}
```

这里的 `reply.index` 是回复在当前回合中的序号。监听器修改的是拆分前的普通回复。逐个处理实际投递的片段时，使用 [`chat/before-send`](./chat-events#chat-before-send)。

## 消息处理 {#chat}

- [`chat/can-speak`](./chat-events#chat-can-speak) 检查机器人在目标路由上的发言资格。
- [`chat/before-receive`](./chat-events#chat-before-receive) 过滤输入或替换文字。
- [`chat/before-burst`](./chat-events#chat-before-burst) 决定是否等待后续消息。
- [`chat/before-input`](./chat-events#chat-before-input) 在提交消息前调整输入意图。
- [`chat/before-reply`](./chat-events#chat-before-reply) 修改普通回复。

## 代理执行 {#agent}

`agent/prepare-turn` 和 `agent/before-turn` 在步骤循环前依次执行。一个回合可以触发多次 `agent/before-step` 和 `agent/before-request`。订阅执行结果时，可以分别监听 `chatluna/agent-step` 和 `chatluna/agent-turn`。详见[代理事件](./agent-events)。

## 运行时 {#runtime}

[会话索引](./runtime-events#conversation)、[配置变更](./runtime-events#configuration)、[模型请求](./runtime-events#model)和[工具授权](./runtime-events#tool)事件由相应的服务触发。监听配置变更时可按版本更新缓存，处理工具授权时则需要根据签名返回判定结果。

## 扩展插件 {#plugin}

[扩展插件事件](./plugin-events)涵盖定时任务、后台任务、长期记忆、技能和伪装引擎。需要等待某个服务就绪后再注册监听器时，使用 [ctx.inject()](./cordis#inject)。
