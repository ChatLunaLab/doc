# 子代理 {#subagents}

:::info 参考
`ctx.subagents` 由 [`@chatluna/subagent`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/subagent/subagent/src/service.ts) 提供。

- [子代理](/architecture/subagents)
:::

子代理服务把一次委派封装为 `SubagentRun`。启动成功后可以通过 `run.result` 等待任务完成。

## ctx.subagents.run() {#run}

根据配置启动子代理。`profile.name` 为必填项，默认后端为 `local`，本地后端默认使用 `agent` 引擎。`task` 可以是文本或消息数组。

**类型**

```ts
run(
  profile: SubagentProfile,
  task: string | readonly ChatMessage[],
  options?: SubagentRunOptions
): Promise<SubagentRun>
```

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

列出父 Agent 可以继续使用的运行实例。`get()` 同时检查运行 ID 和父 Agent。只有仍然活跃的本地会话型实例才支持 `run.send()` 续接任务。

**类型**

```ts
continuable(parent: Agent, limit?: number): readonly SubagentRunInfo[]
get(
  id: string,
  parent: Agent,
  options?: SubagentGetOptions
): Promise<SubagentRun | undefined>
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
