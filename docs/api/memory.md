# 长期记忆 {#memory}

:::info 参考
`ctx.memory` 由 [`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/memory/memory/src/service.ts) 提供。

- [长期记忆](/architecture/memory)
:::

`MemoryScope` 以 `presetId` 为基础，按需附加会话、群、频道和用户信息。检索和写入使用同一套作用域解析规则。

## ctx.memory.resolveScope() {#resolve-scope}

应用作用域解析钩子，返回实际使用的范围。

**类型**

```ts
resolveScope(scope: MemoryScope): MemoryScope
```

## ctx.memory.list() {#list}

`list()` 通过 `presetId`、`scope`、`topic`、`text` 等字段分页查询。`get()` 按记忆 ID 读取一条记录。

**类型**

```ts
list(query: MemoryListQuery): Promise<MemoryPage>
get(id: string, presetId?: string): Promise<MemoryEntry | undefined>
```

## ctx.memory.search() {#search}

按 `texts` 检索当前范围的记忆。`keywords`、`types`、`topics`、`status` 和 `limit` 可进一步限定结果。

**类型**

```ts
search(
  scope: MemoryScope,
  input: MemorySearchInput
): Promise<readonly MemoryHit[]>
```

**示例**

```ts
const hits = await ctx.memory.search(
  { presetId, conversationId },
  { texts: ['会议时间'], limit: 5 }
)
```

## ctx.memory.create() {#create}

`create()` 接受一批条目。每一项至少包含 `topic` 和 `content`。`update()` 按 ID 修改已有条目。

**类型**

```ts
create(
  scope: MemoryScope,
  input: readonly MemoryInput[],
  options?: MemoryCreateOptions & { by?: string; raw?: boolean }
): Promise<readonly MemoryEntry[]>
update(
  id: string,
  patch: MemoryPatch,
  options?: { presetId?: string; by?: string }
): Promise<MemoryEntry>
```

## ctx.memory.sources() {#sources}

`sources()` 列出来源，`history()` 列出历史版本。恢复时向 `revert()` 传入版本名称。

**类型**

```ts
sources(
  id: string,
  presetId?: string
): Promise<readonly MemorySourceOrigin[]>
history(id: string, presetId?: string): Promise<readonly MemoryVersion[]>
revert(id: string, name: string, presetId?: string): Promise<boolean>
```

## ctx.memory.archive() {#archive}

在指定预设内批量归档或删除。归档时需注明操作来源。

**类型**

```ts
archive(
  presetId: string,
  ids: readonly string[],
  by: MemoryOriginBy
): Promise<void>
remove(presetId: string, ids: readonly string[]): Promise<void>
```

## ctx.memory.extract() {#extract}

从 Agent 的会话中提取记忆，或对指定预设发起整理。`listJobs()` 可以按预设查询维护任务。

**类型**

```ts
extract(
  agent: MemoryAgent,
  options?: MemoryExtractOptions
): Promise<readonly MemoryEntry[]>
dream(
  presetId: string,
  trigger?: MemoryTrigger,
  options?: MemoryJobOptions
): Promise<DreamResult>
listJobs(presetId?: string): Promise<readonly MemoryJob[]>
```

## ctx.memory.backend() {#backend}

注册一个按上下文创建记忆后端的工厂。

**类型**

```ts
backend(id: string, factory: (ctx: Context) => MemoryBackend): Disposable
```
