# 输入调度 {#queue}

`chat.merge` 在三个阶段控制输入处理。`start` 决定空闲时是否打开等待窗口，`busy` 决定执行期间的输入能否并入当前回合，`store` 决定历史消息的记录粒度。

```mermaid
flowchart TD
  A[通过接收检查] --> B{会话状态}
  B -->|忙碌| S[准备结算输入]
  B -->|空闲| M{start}
  M -->|now| S
  M -->|满足 call 或 quiet 条件| H[打开或加入等待窗口]
  H -->|窗口关闭| S
  S --> W[判定唤醒并筛选输入]
  W --> I[写入 Agent 收件箱]
```

## 连发合并 {#burst}

`start` 默认为 `now`，空闲时也直接进入批次结算。设为 `call` 时，[明确呼叫](./activation#calls)开启等待窗口。以下时间线使用 `quiet: 3`，三次输入来自同一路由的同一发送者，未启用额外的完成判断。

```text
00:00  收到呼叫，预计在 00:03 结束等待
00:02  收到原文，推迟到 00:05
00:03  收到要求，推迟到 00:06
00:06  取出这一批消息
```

`call` 通过 `routeId` 和 `userId` 识别发起者。同一发起者的后续消息可以重置静默计时器。其他人的普通消息可以加入批次，但不会延长等待时间。其他人再次明确呼叫时，队列先关闭当前窗口，再调度新的呼叫。

`start: 'quiet'` 允许所有符合条件的参与者重置计时器。为了限制活跃群的累计等待时间，合并插件根据静默时长计算整个窗口的上限，单位为毫秒。

```ts twoslash
const quiet = 3
// ---cut---
const capMs = Math.max(quiet * 4000, 30_000)
```

上例中的上限为 30 秒。若静默时间设为 10 秒，则上限变成 40 秒。

### 等待窗口的并发更新 {#expiration}

`expireBurst()` 允许插件通过 `chat/before-burst-close` 请求延长等待。这个判断可能需要异步调用一个模型。在它返回之前，旧的一批消息可能已经结束，甚至已经有了新的一批。

计时器回调在异步判断前读取窗口版本，返回后进入 `channel.run()` 再次比较版本号。窗口已经关闭或版本不一致时，回调直接退出。

## 回合进行中的输入 {#busy}

正在处理一轮对话时，后来的消息通常会跳过上面的等待，直接进入判断和分发。`ChatDispatch` 在 `chat/before-input` 之前给输入标注一个意图 (`intent`)。Agent 的收件箱会用它来划分批次。

- `observe` 只提供上下文。仅含此类输入的收件箱不会触发新回合。
- `merge` 可以与其他输入合并。如果本轮还有下一步，模型有机会在那一步读到补充。已经发给提供商的请求不会被就地修改。
- `turn` 要求单独开始一轮。将 `busy` 设为 `new-turn` 后，合并插件会把忙碌期间到达的 `merge` 输入改为 `turn`。

当引擎的 `steer` 为 `false` 时，即使规则选择了 `merge`，忙碌中的新呼叫也会另开一轮。允许追加输入时，来自本轮发起人的同路由补充消息可以立即参与判断。提及其他成员、引用第三方消息或本轮已经开始输出时，仍按正常流程处理。

### 输入回执 {#admission}

`ChatQueue` 接收平台消息，`ChatDispatch` 将路由和绑定相同的一批输入交给 [`agent.receiveAll()`](/api/agent#receive)。只有成功写入的输入才有回执。空闲时回执为 `accepted`。忙碌时，Agent 使用和下一步取件相同的规则，区分 `merged` 和 `queued`。

收件箱从队首开始检查，遇到 `turn`、插件写入的助手消息或与当前回合不兼容的输入就停止。只有这段连续输入里的 `merge` 消息才有机会并入当前回合。例如，下面三条输入在 Agent 执行工具时依次到达。

```text
merge   再加上集合地点。      → merged
turn    另写一份英文通知。    → queued
merge   英文版用 24 小时制。  → queued
```

即使第三条消息的意图是 `merge`，它也不能越过前面的 `turn` 加入当前回合。

[聊天服务](/api/chat#receive)还会检查当时的投递和工具状态。如果当前回合已经发送消息、提交了操作或有待处理的审批，而且没有正在执行的工具，`ChatDispatch` 会将 `merged` 改为 `queued`。运行时没有报告处理方式时，空闲和忙碌分别按 `accepted` 和 `queued` 处理。

### 等待队列 {#hold}

每个 `ChatChannel` 持有一个 `ChannelHoldQueue`。连发等待、批量判定和延迟唤醒使用同一份待处理输入。模型判定分三步执行。

1. `prepareJudge()` 在 `channel.run()` 中记录批次和当前会话状态。
2. `flushJudge()` 在会话锁外等待历史回填和判定模型返回。期间仍然可以处理新消息、编辑与撤回。
3. `finishJudge()` 再次进入 `channel.run()`，核对批次和最新状态后再提交结果。

在 [`agent/before-take`](/api/agent-events#agent-before-take) 时，聊天服务还可以取出同一路由、相同绑定下的待处理消息，作为观察输入加入本次处理。批次被取走或会话重置后，暂存队列会立即释放这一批输入。稍后返回的判定结果会被丢弃。

## 历史写入 {#recording}

观察插件在 `store: 'turn'` 时给普通输入添加 `fold` 标记，允许按回合折叠符合条件的消息。`store: 'message'` 使用逐条记录。

如果收件箱里只有 `observe` 输入，聊天服务从第一条静默输入开始计时。达到 `quietFlush` 指定的时长，或待处理输入达到 `maxPendingPerRoute` 的上限时，服务调用 `agent.admit()` 将它们写入历史。默认上限为 64 条。

`quietFlush` 默认为 2 分钟。会话管理器在[回收空闲会话](./conversations#eviction)前也会写入尚未处理的静默输入。

参见[合并策略](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/plugins/activation/merge.ts)、[等待窗口](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/plugins/queue/hold.ts)、[批次结算](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/plugins/queue/settle.ts)、[输入折叠](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/observer/src/input.ts)及[AgentInbox](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/agent/core/src/runtime/inbox.ts)。
