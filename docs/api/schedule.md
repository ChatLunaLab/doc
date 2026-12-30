# 定时任务 {#schedule}

:::info 参考
`ctx.chatluna.schedule` 由 [`@chatluna/schedule`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/schedule/schedule/src/service.ts) 提供。

- [定时调度](/architecture/tasks)
:::

调度服务管理定时任务 (`schedule`) 和唤醒任务 (`wakeup`)。任务 ID 用于查询和控制单个任务，`conversationKey` 用于限定所属会话。

## ctx.chatluna.schedule.create() {#create}

`create()` 创建任务。`set()` 按必填的 `key` 设置任务。`register()` 将任务注册到插件作用域，并返回注销函数。

**类型**

```ts twoslash
import type { CreateOptions, Job, JobInput } from '@chatluna/schedule'
import type { Disposable } from 'cordis'
interface ScheduleService {
// ---cut---
create(input: JobInput, options?: CreateOptions): Promise<Job>
set(input: JobInput & { readonly key: string }): Promise<Job>
register(input: JobInput): Disposable
// ---cut-after---
}
```

`options.guard` 在会话的创建队列中执行。回调抛出错误时取消创建。需要在并发创建时检查配额的插件应在这里完成检查。

## ctx.chatluna.schedule.get() {#get}

按 ID 读取，或通过 `kind`、`status`、`conversationKey`、`routeId`、`owner` 过滤任务。

**类型**

```ts twoslash
import type { Job, JobFilter } from '@chatluna/schedule'
interface ScheduleService {
// ---cut---
get(id: string): Job | undefined
list(filter?: JobFilter): readonly Job[]
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@chatluna/schedule'
import type { Session } from '@satorijs/core'
import type { Context } from 'cordis'
declare const session: Session
declare const ctx: Context
// ---cut---
const jobs = ctx.chatluna.schedule.list({
  kind: 'wakeup',
  conversationKey: session.conversation.key
})
```

## ctx.chatluna.schedule.update() {#update}

局部更新任务，或按 ID 取消、移除任务。`update()` 找不到目标时返回 `undefined`。

**类型**

```ts twoslash
import type { Job, JobPatch } from '@chatluna/schedule'
interface ScheduleService {
// ---cut---
update(id: string, patch: JobPatch): Promise<Job | undefined>
cancel(id: string): Promise<boolean>
remove(id: string, withdraw?: boolean): Promise<boolean>
// ---cut-after---
}
```

## ctx.chatluna.schedule.fire() {#fire}

`fire()` 请求立即触发并返回本次触发结果。`runsOf()` 读取最近的执行记录。

**类型**

```ts twoslash
import type { FireResult, ScheduleRunRecord } from '@chatluna/schedule'
interface ScheduleService {
// ---cut---
fire(id: string): Promise<FireResult>
runsOf(id: string, limit?: number): Promise<readonly ScheduleRunRecord[]>
// ---cut-after---
}
```

`fire()` 返回 `'started'`、`'not_found'`、`'inactive'` 或 `'busy'`。`runsOf()` 默认读取最近 50 条记录。

## ctx.chatluna.schedule.retryRun() {#retry-run}

重试一次失败的独立运行。`id` 是任务 ID，`runId` 取自 [`runsOf()`](#fire) 返回的运行记录。重试使用当前任务的模型和提示词，沿用原记录中的消息时间范围，不推进下次触发时间。

**类型**

```ts twoslash
interface ScheduleService {
// ---cut---
retryRun(id: string, runId: number): Promise<RetryRunResult>

// ---cut-start---
}
// ---cut-end---
type RetryRunResult = 'started' | 'not_found' | 'run_not_found' | 'not_retryable' | 'busy'
```

**详细信息**

- `'started'` 表示已发起重试。执行结果见新的运行记录。
- `'not_found'` 和 `'run_not_found'` 分别表示任务或运行记录不存在。
- `'not_retryable'` 表示当前动作或记录不支持重试。带有消息来源的任务必须保存了原时间范围。其他独立任务需要有时间范围或关联的后台任务。
- `'busy'` 表示本次重试未能取得执行机会，例如该任务正在运行。

## ctx.chatluna.schedule.rearmWatch() {#rearm-watch}

重新安排条件任务的下一次检查。`next` 是以毫秒为单位的 Unix 时间戳。仅在任务处于 `active` 状态且触发类型为 `watch` 时生效。可以先用 `checkSource()` 分析条件表达式。

```ts twoslash
import type {} from '@chatluna/schedule'
import type { Context } from 'cordis'
type WatchAnalysis = ReturnType<Context['chatluna:schedule']['checkSource']>
interface ScheduleService {
// ---cut---
checkSource(source: string): WatchAnalysis
rearmWatch(id: string, next: number): void
// ---cut-after---
}
```

## ctx.chatluna.schedule.wakeup() {#wakeup}

为指定目标创建唤醒任务。`reason` 说明唤醒原因，`after`、`at` 或 `when` 描述相对时间、绝对时间或关注条件。

**类型**

```ts twoslash
import type { CreateOptions, Job, WakeupInput, WakeupTarget } from '@chatluna/schedule'
interface ScheduleService {
// ---cut---
wakeup(
  target: WakeupTarget,
  input: WakeupInput,
  options?: CreateOptions
): Promise<Job>
// ---cut-after---
}
```

## ctx.chatluna.schedule.activeCount() {#active-count}

`activeCount()` 和 `firesToday()` 分别返回单个会话的活跃任务数和当日触发数。`firedTodayCount()` 统计整个实例。

**类型**

```ts twoslash
interface ScheduleService {
// ---cut---
activeCount(conversationKey: string): number
firesToday(conversationKey: string): Promise<number>
firedTodayCount(): Promise<number>
// ---cut-after---
}
```

## ctx.chatluna.schedule.scope() {#scope}

注册任务作用域提供者或分类，`categories()` 返回当前分类列表。

**类型**

```ts twoslash
import type { ScheduleCategory, ScopeProvider } from '@chatluna/schedule'
import type { Disposable } from 'cordis'
interface ScheduleService {
// ---cut---
scope(name: string, provider: ScopeProvider): Disposable
category(category: ScheduleCategory): Disposable
categories(): readonly ScheduleCategory[]
// ---cut-after---
}
```
