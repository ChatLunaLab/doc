# 唤醒判定 {#activation}

`ChatInbound` 根据引擎模式、消息来源和激活配置决定是否唤醒 Agent。观察插件负责保留上下文、补回历史和处理已撤回的输入。

## 决策结果 {#decisions}

`Decision.effect` 有三种取值。以下示例同时列出了对应的判断原因。

```ts twoslash
import type { Decision } from '@chatluna/chat'
// ---cut---
const decisions: Decision[] = [
  { effect: 'observe', reason: 'not-called' },
  { effect: 'wake', reason: 'at-me', direct: true },
  { effect: 'ignore', reason: 'self-echo' }
]
```

- `observe` 允许消息作为上下文进入后续处理。只有观察输入时，Agent 可以继续空闲。
- `wake` 请求唤醒 Agent。它可能与[其他输入一起](./queue)开始一轮对话。
- `ignore` 表示这次判断没有要求处理该消息。对于未被点名的群消息，观察插件还可以根据 `chat.observe.uncalled` 等设置决定是否保留它。

## 规则判断器 {#calls}

`rule` 判断器将匹配 @、引用或名称条件的输入标为直接呼叫 (`call`)。私聊可独立触发唤醒，只有命中呼叫条件的输入才会开启 [`start: 'call'` 合并窗口](./queue#burst)。

`msgCooldown` 按最近一次回复时间 `lastReplyAt` 计算。冷却时间为 10 秒、距上次回复 3 秒时，原本触发唤醒的 @ 消息会得到以下结果。

```ts twoslash
import type { Decision } from '@chatluna/chat'
// ---cut---
const decision: Decision = { effect: 'observe', reason: 'cooldown(at-me)', direct: true }
```

一次唤醒可能以[沉默](./character)结束，因而 `lastWakeAt` 和 `lastReplyAt` 的值可能不同。

## 判断器的执行顺序 {#deciders}

```mermaid
flowchart TD
  U[按 use 顺序调用判断器] --> W[保留最高优先级的 wake]
  U --> O[保留最高优先级的 observe]
  W --> P{存在 wake}
  O --> P
  P -->|是| A[唤醒]
  P -->|否| B{存在 observe}
  B -->|是| C[仅观察]
  B -->|否| D[忽略]
```

除了直接检查消息的 `rule`，还可以根据群聊活跃程度判断是否适合插话 (`activity`)，或者将最近的消息交给一个模型判断 (`judge`)。由当前配置的 `use` 列表和引擎决定哪些判断器参与这次计算。

内置插件先注册 `rule`、`activity` 和 `judge`，再根据 [`activationDeciders()`](/api/chat#decider) 返回的声明生成 `chat.activation` 构型。基础构型和各引擎的变体共用这份声明。插件添加或移除判断器时，`onDecidersChange()` 会触发构型更新。

`ChatInbound.decide()` 依次调用符合条件的判断器。每个判断器可以通过上下文获取此前的最佳候选。某个判断器抛出异常时，服务记录警告，继续执行其余判断器。

优先级只在同类候选之间比较。同类结果优先级相同时保留先得到的结果。`observe` 不能覆盖已有的 `wake`。阻止接收应在更早的 [`chat/before-receive`](/guide/extend/messages#before-receive) 阶段处理。

## 平台历史回填 {#backfill}

加载 `@chatluna/chat-observer` 后，观察服务会跟踪收到和发出的消息。在需要补回历史时，`chat/before-decide` 和 `chat/before-input` 都会等待当前频道的 `backfillGate`。这样，判断器和模型准备输入时就有机会读到刚刚补回的消息。

`chat.observe.backfill.limit` 的基础默认值为 30，引擎可以提供自己的默认值。实际能补回多少条还取决于平台可读取的历史、去重结果和[新会话的历史边界](./conversations#new-session)。

恢复历史时，[`recent()`](/api/observer#recent) 读取整个会话的近期消息。[`historySince()`](/api/observer#history-since) 先确定会话键，再按来源路由筛选。同一频道中的个人会话各自读取自己的日志。多个频道共用一段对话时，即使两个平台消息 ID 相同，也会按路由分别保留。

相关实现见[规则判断器](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/chat/core/src/plugins/activation/rule.ts)、[ChatInbound](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/chat/core/src/plugins/runtime/inbound.ts)和[观察服务](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/chat/observer/src/service.ts)。
