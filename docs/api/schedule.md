# 定时任务 {#schedule}

:::info 参考
`ctx.schedule` 由 [`@chatluna/schedule`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/schedule/schedule/src/service.ts) 提供。

- [定时调度](/architecture/tasks)
:::

调度服务管理定时任务 (`schedule`) 和唤醒任务 (`wakeup`)。任务 ID 用于查询和控制单个任务，`conversationKey` 用于限定所属会话。

## ctx.schedule.create() {#create}

`create()` 创建任务。`set()` 按必填的 `key` 设置任务。`register()` 将任务注册到插件作用域，并返回注销函数。

**类型**

```ts
create(input: JobInput, options?: CreateOptions): Promise<Job>
set(input: JobInput & { readonly key: string }): Promise<Job>
register(input: JobInput): Disposable
```

`options.guard` 在会话的创建队列中执行。回调抛出错误时取消创建。需要在并发创建时检查配额的插件应在这里完成检查。

## ctx.schedule.get() {#get}

按 ID 读取，或通过 `kind`、`status`、`conversationKey`、`routeId`、`owner` 过滤任务。

**类型**

```ts
get(id: string): Job | undefined
list(filter?: JobFilter): readonly Job[]
```

**示例**

```ts
const jobs = ctx.schedule.list({
  kind: 'wakeup',
  conversationKey: session.conversation.key
})
```

## ctx.schedule.update() {#update}

局部更新任务，或按 ID 取消、移除任务。`update()` 找不到目标时返回 `undefined`。

**类型**

```ts
update(id: string, patch: JobPatch): Promise<Job | undefined>
cancel(id: string): Promise<boolean>
remove(id: string, withdraw?: boolean): Promise<boolean>
```

## ctx.schedule.fire() {#fire}

`fire()` 请求立即触发并返回本次触发结果。`runsOf()` 读取最近的执行记录。

**类型**

```ts
fire(id: string): Promise<FireResult>
runsOf(id: string, limit?: number): Promise<readonly ScheduleRunRecord[]>
```

## ctx.schedule.wakeup() {#wakeup}

为指定目标创建唤醒任务。`reason` 说明唤醒原因，`after`、`at` 或 `when` 描述相对时间、绝对时间或关注条件。

**类型**

```ts
wakeup(
  target: WakeupTarget,
  input: WakeupInput,
  options?: CreateOptions
): Promise<Job>
```

## ctx.schedule.activeCount() {#active-count}

`activeCount()` 和 `firesToday()` 分别返回单个会话的活跃任务数和当日触发数。`firedTodayCount()` 统计整个实例。

**类型**

```ts
activeCount(conversationKey: string): number
firesToday(conversationKey: string): Promise<number>
firedTodayCount(): Promise<number>
```

## ctx.schedule.scope() {#scope}

注册任务作用域提供者或分类，`categories()` 返回当前分类列表。

**类型**

```ts
scope(name: string, provider: ScopeProvider): Disposable
category(category: ScheduleCategory): Disposable
categories(): readonly ScheduleCategory[]
```
