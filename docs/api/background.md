# 后台任务 {#background}

:::info 参考
`ctx.background` 由 [`@chatluna/background`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/background/background/src/service.ts) 提供。

- [后台任务](/architecture/background)
:::

后台服务跟踪异步工作的进度、输出和最终状态。`start()` 立即返回任务对象，执行结果随后写入该对象。

## ctx.background.start() {#start}

启动新任务。`run` 收到的句柄提供取消信号、进度报告和输出流。`out` 用于模型可读的输出，`log` 用于日志。

**类型**

```ts
start(input: BackgroundStart): BackgroundItem
```

`notify` 决定完成结果的投递方式。`wake` 主动唤醒，`next` 等待后续输入，`silent` 仅保留供查询的结果。

**示例**

```ts
const task = ctx.background.start({
  kind: 'report', label: '生成报告', owner: agent, notify: 'next',
  async run(handle) {
    handle.progress('读取数据')
    return buildReport(handle.signal)
  }
})
```

## ctx.background.adopt() {#adopt}

接管已经启动的工作。`work.wait(handle)` 提供完成结果，`work.cancel` 负责转发取消操作。可用 `classify` 从结果中判断完成状态。

**类型**

```ts
adopt<T>(work: AdoptableWork<T>, input: BackgroundAdopt<T>): BackgroundItem
```

## ctx.background.get() {#get}

按 ID 查询任务，或按所属对象的 ID 筛选。状态包括 `running`、`stopping`、`completed`、`failed` 和 `cancelled`。

**类型**

```ts
get(id: string): BackgroundItem | undefined
list(options?: { owner?: string | undefined }): readonly BackgroundItem[]
```

## ctx.background.listFor() {#list-for}

获取某个 Agent 可见的任务快照或单个任务。向模型展示结果时应保留调用方的作用域。

**类型**

```ts
listFor(agent: object | undefined): readonly BackgroundSnapshot[]
itemFor(id: string, agent: object | undefined): BackgroundItem | undefined
```

## ctx.background.consume() {#consume}

将任务结果标为已消费。

**类型**

```ts
consume(item: BackgroundItem): void
```
