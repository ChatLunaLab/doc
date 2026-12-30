# 后台任务 {#background}

:::info 参考
`ctx.chatluna.background` 由 [`@chatluna/background`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/background/background/src/service.ts) 提供。

- [后台任务](/architecture/background)
:::

后台服务跟踪异步工作的进度、输出和最终状态。`start()` 立即返回任务对象，执行结果随后写入该对象。

## ctx.chatluna.background.start() {#start}

启动新任务。`run` 收到的句柄提供取消信号、进度报告和输出流。`out` 用于模型可读的输出，`log` 用于日志。

**类型**

```ts twoslash
import type { BackgroundItem, BackgroundStart } from '@chatluna/background'
interface BackgroundService {
// ---cut---
start(input: BackgroundStart): BackgroundItem
// ---cut-after---
}
```

`notify` 决定完成结果的投递方式。`wake` 主动唤醒，`next` 等待后续输入，`silent` 仅保留供查询的结果。

**示例**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type {} from '@chatluna/background'
import type { Context } from 'cordis'
declare const agent: Agent
declare function buildReport(signal: AbortSignal): Promise<string>
declare const ctx: Context
// ---cut---
const task = ctx.chatluna.background.start({
  kind: 'report', label: '生成报告', owner: agent, notify: 'next',
  async run(handle) {
    handle.progress('读取数据')
    return buildReport(handle.signal)
  }
})
```

## ctx.chatluna.background.adopt() {#adopt}

接管已经启动的工作。`work.wait(handle)` 提供完成结果，`work.cancel` 负责转发取消操作。可用 `classify` 从结果中判断完成状态。

**类型**

```ts twoslash
import type { AdoptableWork, BackgroundAdopt, BackgroundItem } from '@chatluna/background'
interface BackgroundService {
// ---cut---
adopt<T>(work: AdoptableWork<T>, input: BackgroundAdopt<T>): BackgroundItem
// ---cut-after---
}
```

## ctx.chatluna.background.handoffAfter() {#handoff-after}

返回指定 Agent 所在会话的工具移交时间，单位为毫秒。参数为 `undefined`、缺少路由设置或会话属于子代理时，采用全局的 `after`。配置中的时间以秒为单位。

```ts twoslash
import type { SessionCarrier } from '@chatluna/session'
interface BackgroundService {
// ---cut---
handoffAfter(agent: SessionCarrier | undefined): number
// ---cut-after---
}
```

工具实际在前台等待的时间还受 [`traits.timeout`](./tools#timeouts) 影响。配置方式见[后台工具移交](/manual/usage/background#handoff)。

## ctx.chatluna.background.get() {#get}

按 ID 查询任务，或按所属对象的 ID 筛选。状态包括 `running`、`stopping`、`completed`、`failed` 和 `cancelled`。

**类型**

```ts twoslash
import type { BackgroundItem } from '@chatluna/background'
interface BackgroundService {
// ---cut---
get(id: string): BackgroundItem | undefined
list(options?: { owner?: string | undefined }): readonly BackgroundItem[]
// ---cut-after---
}
```

## ctx.chatluna.background.listFor() {#list-for}

获取某个 Agent 可见的任务快照或单个任务。向模型展示结果时应保留调用方的作用域。

**类型**

```ts twoslash
import type { BackgroundItem, BackgroundSnapshot } from '@chatluna/background'
interface BackgroundService {
// ---cut---
listFor(agent: object | undefined): readonly BackgroundSnapshot[]
itemFor(id: string, agent: object | undefined): BackgroundItem | undefined
// ---cut-after---
}
```

## ctx.chatluna.background.consume() {#consume}

将任务结果标为已消费。后台服务会跳过已消费任务的完成通知。

**类型**

```ts twoslash
import type { BackgroundItem } from '@chatluna/background'
interface BackgroundService {
// ---cut---
consume(item: BackgroundItem): void
// ---cut-after---
}
```

## BackgroundItem {#item}

`start()` 和 `adopt()` 返回的任务对象。`snapshot()` 读取当前状态，`read()` 从指定的字节位置读取输出或日志。

```ts twoslash
import type { BackgroundRead, BackgroundSnapshot } from '@chatluna/background'
interface BackgroundItem {
// ---cut---
snapshot(): BackgroundSnapshot
read(options?: { from?: number; stream?: 'out' | 'log' }): BackgroundRead
wait(options?: { timeout?: number; consume?: boolean; signal?: AbortSignal }): Promise<BackgroundSnapshot>
cancel(reason?: string): Promise<void>
// ---cut-after---
}
```

- `read()` 返回的 `next` 可用作下一次读取的 `from`。`files` 保存任务通过 `handle.attach()` 附加的文件块。
- `wait()` 等待任务结束。`timeout` 以毫秒为单位，超时返回当前快照。中止 `signal` 只取消这次等待。`consume: true` 表示任务在等待期间完成时由当前调用方接收结果。
- `cancel()` 请求中止任务本身。

`read()` 返回的 `truncated` 为 `true` 时，说明较早的输出已经被丢弃。后台服务还会单独清理已结束任务的输出。具体时间见[保留期限](/architecture/background#retention)。
