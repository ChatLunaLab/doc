# ChatLuna 事件 {#chatluna-events}

:::info 参考
ChatLuna 事件通过 Cordis 的 `ctx.on()` 订阅。关于分发方式和聊天平台的通用事件，请参阅以下文档。

- [Cordis 事件分发](https://cordis.dev/reference/cordis/cordis/events)
- [Koishi 内置事件](https://koishi.chat/zh-CN/api/core/events.html)
- [事件分发](./events)
- [扩展点索引](./extension-services)
:::

事件名决定监听器的参数和返回类型。以下示例为每轮对话的第一条普通回复添加前缀。

```ts twoslash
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

有些事件不携带参数。例如，在 [`ctx.on('presets/change', listener)`](./runtime-events#presets-change) 中，`listener` 只会收到预设目录发生变化的通知。要取得最新的预设列表，可以在回调中调用 `ctx.chatluna.presets.list()`。

## 消息处理 {#chat}

- [`chat/can-speak`](./chat-events#chat-can-speak) 检查机器人在目标路由上的发言资格。
- [`chat/before-receive`](./chat-events#chat-before-receive) 过滤输入或替换文字。
- [`chat/before-burst`](./chat-events#chat-before-burst) 决定是否等待后续消息。
- [`chat/before-input`](./chat-events#chat-before-input) 在提交消息前调整输入意图。
- [`chat/before-reply`](./chat-events#chat-before-reply) 修改普通回复。

## 代理执行 {#agent}

Agent 在调用[运行时](./agent-runtime)前依次分发 `agent/prepare-turn` 和 `agent/before-turn`。内置的 `loop` 运行时在一个回合中可以多次触发 `agent/before-step` 和 `agent/before-request`。

- 要处理工具调用或观察每一步的执行结果，请参阅[代理事件](./agent-events)。
- 要在引擎挂载、切换预设或开始回合时运行代码，请参阅[引擎事件](./engine-events)。

## 运行时 {#runtime}

[会话索引](./runtime-events#conversation)、[配置变更](./runtime-events#configuration)、[模型请求](./runtime-events#model)、[提供商密钥](./runtime-events#keys)、[文件引用](./runtime-events#files)、[上下文压缩](./runtime-events#compaction)和[工具授权](./runtime-events#tool)事件由相应的服务触发。监听配置变更时可根据受影响的条目更新缓存，处理工具授权时则需要根据签名返回判定结果。

## 控制台 {#webui}

[控制台事件](./webui-events)包括设置表单、通知和匿名统计等状态变化。要跟踪正在执行的模型调用，请监听 [`ai/calls-change`](./runtime-events#ai-calls-change)。要在浏览器中接收模型的实时输出，请参阅[事件流](./http-streams#live)。

## 扩展插件 {#plugin}

[扩展插件事件](./plugin-events)涵盖定时任务、后台任务、长期记忆、技能、[媒体生成](./plugin-events#generation)、[工作区](./plugin-events#workspace)、[轨迹回放](./plugin-events#replay)和伪装引擎。需要等待某个服务就绪后再注册监听器时，使用 [ctx.inject()](./cordis#inject)。
