# 子代理 {#subagents}

:::info 参考
`ctx.subagents` 由 [`@chatluna/subagent`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/subagent/subagent/src/service.ts) 提供。

- [子代理](/architecture/subagents)
:::

子代理服务把一次委派封装为 `SubagentRun`。启动成功后可以通过 `run.result` 等待任务完成。

## ctx.subagents.run() {#run}

根据配置启动子代理。`profile.name` 为必填项，未指定后端时，使用当前路由允许的第一个可用后端。默认配置只允许 `local`，本地后端默认使用 `agent` 引擎。`task` 可以是文本或消息数组。

**类型**

```ts
run(
  profile: SubagentProfile,
  task: string | readonly ChatMessage[],
  options?: SubagentRunOptions
): Promise<SubagentRun>
```

**详细信息**

- `profile.engine` 选择本地子代理的执行引擎，例如 `'coding'`。它会使用该引擎的配置、运行时和能力声明。
- `profile.inherit` 选择输入上下文。默认 `'none'` 只传任务，`'summary'` 附加父会话摘要，`'fork'` 附加父会话的文本记录。
- `machine` 和 `cwd` 分别指定执行机器和[默认工作目录](./computer#workdir)。本次调用的 `options` 优先于 `profile`，两者都省略时继承父代理的显式绑定。
- `lifetime` 默认为 `'once'`。选择 `'session'` 可以通过同一个 `run.send()` 依次提交多次任务。外部后端只接受 `'once'`，也不能指定 `profile.engine`。

**示例**

```ts
const run = await ctx.subagents.run(
  { name: 'reviewer', model: '@small' },
  '检查文稿中的日期是否一致。',
  { parent: agent }
)
try {
  const result = await run.result
  console.log(result)
} finally {
  await run.dispose()
}
```

## ctx.subagents.continuable() {#continuable}

从父会话的 `subagent/run` 标记中读取本地委派记录。默认按时间从新到旧返回最近 8 条。`get()` 优先查找仍在运行的实例，也可以从已保存的子会话恢复运行句柄。

**类型**

```ts
continuable(parent: Agent, limit?: number): Promise<readonly SubagentRunInfo[]>
get(
  id: string,
  parent: Agent,
  options?: SubagentGetOptions
): Promise<SubagentRun | undefined>
```

`id` 是 `run-` 开头的运行编号。父会话中找不到对应记录、子会话已被删除或没有内容时，`get()` 返回 `undefined`。恢复会话后，用 `send()` 提交后续任务。

**示例**

```ts
const [latest] = await ctx.subagents.continuable(agent, 1)
if (latest) {
  const run = await ctx.subagents.get(latest.id, agent)
  if (run) {
    const answer = await run.send('只列出需要修改的日期。')
    console.log(answer.result)
  }
}
```

## ctx.subagents.backend() {#backend}

注册执行后端，查询全部后端或按 Agent、权限主体和路由筛选可用后端。

**类型**

```ts
backend(name: string, backend: SubagentBackend): Disposable
listBackends(): readonly SubagentBackendInfo[]
usableBackends(
  agent?: object,
  subject?: PermissionSubject,
  routeId?: string
): readonly SubagentBackendInfo[]
```

## ctx.subagents.release() {#release}

`release()` 接受运行 ID，`discard()` 接受会话 ID。释放运行句柄和丢弃会话使用不同的标识。

**类型**

```ts
release(id: string): void
discard(sessionId: SessionId): Promise<void>
```
