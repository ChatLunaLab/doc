# 输入调度 {#queue}

`chat.merge` 在三个阶段控制输入处理。`start` 决定空闲时是否打开等待窗口，`busy` 决定执行期间的输入能否并入当前回合，`store` 决定历史消息的记录粒度。

```mermaid
flowchart TD
  A[通过接收检查] --> B{会话状态}
  B -->|忙碌| S[立即结算输入]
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

`start: 'quiet'` 允许所有符合条件的参与者重置计时器。为了限制活跃群的累计等待时间，`waitCapOf()` 根据静默时长计算整个窗口的上限，返回值为毫秒。

```ts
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

## 历史写入 {#recording}

观察插件在 `store: 'turn'` 时给普通输入添加 `fold` 标记，允许按回合折叠符合条件的消息。`store: 'message'` 使用逐条记录。

静默输入的写入有两个默认触发条件。`quietFlush` 从静默输入开始等待时计时，默认 10 分钟。`maxPendingPerRoute` 在待处理输入达到 64 条时触发批量写入。两者都通过 `agent.admit()` 将输入写入历史。

参见[合并策略](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/chat/core/src/plugins/activation/merge.ts)、[等待窗口](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/chat/core/src/plugins/queue/burst.ts)、[输入折叠](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/chat/observer/src/input.ts)及[AgentInbox](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/agent/core/src/loop/inbox.ts)。
