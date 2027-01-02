# 长期记忆 {#memory}

:::info 参考
`ctx.chatluna.memory` 由 [`@chatluna/memory`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/service.ts) 提供。

- [长期记忆](/architecture/memory)
:::

`MemoryScope` 以 `presetId` 为基础，按需附加会话、群、频道和用户信息。检索和写入使用同一套作用域解析规则。

## ctx.chatluna.memory.resolveScope() {#resolve-scope}

通过 [`memory/resolve-scope`](./plugin-events#memory-resolve-scope) 解析并返回实际使用的范围。`resolve()` 还会选择存储后端，并返回作用域键 `key`。传入 `raw: true` 时，两个方法都会跳过作用域转换。`scopeKeyOf()` 则直接根据传入的作用域计算键。

**类型**

```ts twoslash
import type { MemoryScope, ResolvedScope } from '@chatluna/memory'
interface MemoryService {
// ---cut---
resolveScope(scope: MemoryScope, options?: { raw?: boolean }): MemoryScope
resolve(scope: MemoryScope, options?: { raw?: boolean }): ResolvedScope
scopeKeyOf(scope: MemoryScope): string
// ---cut-after---
}
```

## ctx.chatluna.memory.list() {#list}

`list()` 通过 `presetId`、`scope`、`topic`、`text` 等字段分页查询。`get()` 按记忆 ID 读取一条记录。

**类型**

```ts twoslash
import type { MemoryEntry, MemoryListQuery, MemoryPage, MemoryScope, ResolvedScope } from '@chatluna/memory'
interface MemoryService {
// ---cut---
list(query: MemoryListQuery): Promise<MemoryPage>
get(
  id: string,
  target?: string | MemoryScope | ResolvedScope
): Promise<MemoryEntry | undefined>
// ---cut-after---
}
```

## ctx.chatluna.memory.search() {#search}

按 `texts` 检索当前范围的记忆。`keywords`、`types`、`topics`、`status` 和 `limit` 可进一步限定结果。

**类型**

```ts twoslash
import type { MemoryHit, MemoryScope, MemorySearchInput } from '@chatluna/memory'
interface MemoryService {
// ---cut---
search(
  scope: MemoryScope,
  input: MemorySearchInput
): Promise<readonly MemoryHit[]>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/memory'
import type { Context } from 'cordis'
declare const presetId: string
declare const conversationId: string
declare const ctx: Context
// ---cut---
const hits = await ctx.chatluna.memory.search(
  { presetId, conversationId },
  { texts: ['会议时间'], limit: 5 }
)
```

## ctx.chatluna.memory.searchAll() {#search-all}

`searchAll()` 对多个作用域去重后分别检索，按相关性合并结果。可以传入单个作用域，或由多个作用域组成的数组。

```ts twoslash
import type { MemoryHit, MemoryScope, MemorySearchInput, ResolvedScope } from '@chatluna/memory'
interface MemoryService {
// ---cut---
searchAll(
  scopes: MemoryScope | ResolvedScope | readonly (MemoryScope | ResolvedScope)[],
  input: MemorySearchInput
): Promise<readonly MemoryHit[]>
// ---cut-after---
}
```

## ctx.chatluna.memory.topicAll() {#topic-all}

`topic()` 预览一个主题中活跃的记忆，最多返回 1,000 条。要读取更早的条目，可以先调用 [`resolve()`](#resolve-scope) 确定作用域和后端，再将结果传给 `topicAll()`。服务会按需翻页，直至读完该主题中的活跃记忆。

```ts twoslash
import type { MemoryEntry, MemoryScope, ResolvedScope } from '@chatluna/memory'
interface MemoryService {
// ---cut---
topic(scope: MemoryScope, topic: string): Promise<readonly MemoryEntry[]>
topicAll(resolved: ResolvedScope, topic: string): Promise<readonly MemoryEntry[]>
// ---cut-after---
}
```

## ctx.chatluna.memory.create() {#create}

`create()` 接受一批条目。每一项至少包含 `topic` 和 `content`。`update()` 按 ID 修改已有条目。

**类型**

```ts twoslash
import type { MemoryCreateOptions, MemoryEntry, MemoryInput, MemoryPatch, MemoryScope } from '@chatluna/memory'
interface MemoryService {
// ---cut---
create(
  scope: MemoryScope,
  input: readonly MemoryInput[],
  options?: MemoryCreateOptions & { by?: string; raw?: boolean }
): Promise<readonly MemoryEntry[]>
update(
  id: string,
  patch: MemoryPatch,
  options?: { presetId?: string; scope?: MemoryScope; by?: string; expectedRevision?: string }
): Promise<MemoryEntry>
// ---cut-after---
}
```

## ctx.chatluna.memory.sources() {#sources}

`sources()` 列出来源，`history()` 列出历史版本。恢复时向 `revert()` 传入版本名称。

**类型**

```ts twoslash
import type { MemoryScope, MemorySourceOrigin, MemoryVersion, ResolvedScope } from '@chatluna/memory'
interface MemoryService {
// ---cut---
sources(
  id: string,
  target?: string | MemoryScope | ResolvedScope
): Promise<readonly MemorySourceOrigin[]>
history(
  id: string,
  target?: string | MemoryScope | ResolvedScope
): Promise<readonly MemoryVersion[]>
revert(id: string, name: string, target?: string | MemoryScope): Promise<boolean>
// ---cut-after---
}
```

## ctx.chatluna.memory.archive() {#archive}

在指定预设内批量归档或删除。归档时需注明操作来源。

**类型**

```ts twoslash
import type { MemoryOriginBy, MemoryScope } from '@chatluna/memory'
interface MemoryService {
// ---cut---
archive(
  presetId: string,
  ids: readonly string[],
  by: MemoryOriginBy,
  scope?: MemoryScope
): Promise<void>
remove(presetId: string, ids: readonly string[], scope?: MemoryScope): Promise<void>
// ---cut-after---
}
```

## ctx.chatluna.memory.extract() {#extract}

从 Agent 的会话中提取记忆，或对指定预设发起整理。`listJobs()` 可以按预设查询维护任务。

**类型**

```ts twoslash
import type { DreamResult, MemoryAgent, MemoryEntry, MemoryExtractOptions, MemoryJob, MemoryJobOptions, MemoryTrigger } from '@chatluna/memory'
interface MemoryService {
// ---cut---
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
// ---cut-after---
}
```

## ctx.chatluna.memory.planMigrate() {#migrate}

预览将活跃记忆迁移到另一个作用域时需要创建的条目和可能发生的冲突。两个参数都按原始作用域处理。`migrateScope()` 在执行时重新计算迁移计划。

```ts twoslash
import type { MemoryMigrationOptions, MemoryMigrationPlan, MemoryMigrationResult, MemoryScope } from '@chatluna/memory'
interface MemoryService {
// ---cut---
planMigrate(from: MemoryScope, to: MemoryScope): Promise<MemoryMigrationPlan>
migrateScope(
  from: MemoryScope,
  to: MemoryScope,
  options?: MemoryMigrationOptions
): Promise<MemoryMigrationResult>
// ---cut-after---
}
```

ID 相同，或主题、类型和规范化后的标题都相同时，视为冲突。`strategy` 指定如何处理目标范围内的记忆。

- `'merge-keep-target'` 是默认值。跳过冲突项，保留目标条目。
- `'merge-keep-source'` 用源条目覆盖冲突项。
- `'replace'` 先删除目标范围内的全部活跃记忆，再写入源条目。

默认保留源条目。设为 `removeSource: true` 时，写入结束后会删除源范围内本次读取的所有活跃记忆，包括因冲突而跳过的条目。

## ctx.chatluna.memory.backend() {#backend}

注册记忆后端。第一次访问给定预设时，工厂会收到服务上下文和预设 ID。后续访问同一预设时复用该实例。

**类型**

```ts twoslash
import type { MemoryBackend, MemoryBackendScheduling } from '@chatluna/memory'
import type { Context, Disposable } from 'cordis'
interface MemoryService {
// ---cut---
backend(id: string, factory: (ctx: Context, presetId: string) => MemoryBackend): Disposable
listBackends(): readonly { id: string; label: string }[]
backendIds(presetId: string, conversationKey?: string): string[]
schedulingOf(presetId: string, conversationKey?: string): MemoryBackendScheduling
// ---cut-after---
}
```

`backendIds()` 返回当前预设或会话选中的后端。新条目写入第一个后端。后端可以用 `scheduling` 声明自行调度的 `extract`、`dream` 或 `recall`，以免重复启动自动任务。也可以实现 `topic()` 直接读取单个主题，省略时服务会调用 `list()`。
