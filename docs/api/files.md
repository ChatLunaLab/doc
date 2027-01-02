# 临时文件 {#files}

:::info 参考
[`@chatluna/storage-files`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/storage/files/src/service.ts) 提供 `ctx.chatluna.storage` 服务。插件通过 `chatluna:storage` 声明依赖。

- [开发指南 · 临时文件](/guide/extend/files)
- [文件引用事件](./runtime-events#files)
- [文件下载接口](./http-plugins#files)
:::

## ctx.chatluna.storage.create() {#create}

保存字节、异步字节流或[暂存文件](#stage-stream)，返回一个 `StoredFile`。

**类型**

```ts twoslash
import type { StorageStreamSource, StoredFile } from '@chatluna/storage-files'
interface ChatLunaStorageService {
// ---cut---
create(
  source: Uint8Array | StorageStreamSource,
  options: CreateOptions
): Promise<StoredFile>

// ---cut-start---
}
// ---cut-end---
interface CreateOptions {
  filename: string
  mimeType?: string
  expireHours?: number
  maxBytes?: number
  signal?: AbortSignal
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/storage-files'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const file = await ctx.chatluna.storage.create(Buffer.from('朔：新月'), {
  filename: 'dictionary.txt',
  mimeType: 'text/plain',
  expireHours: 1
})
console.log(file.reference, file.url)
```

**详细信息**

- `id` 标识存储记录。`name` 是存储服务分配的文件名，可能与传入的 `filename` 不同。
- `reference` 是形如 `storage://<id>` 的文件引用，用于消息中的文件块。`url` 是形如 `/files/<name>` 的下载路径。
- `size` 以字节为单位，`hash` 是内容的 SHA-256 摘要。`expireAt` 是以毫秒为单位的时间戳，默认保留 24 小时。

相同内容会复用已有记录，过期时间取两次请求中较晚的一个。写入的数据超过 `maxBytes` 时，`create()` 会抛出 `StorageFileTooLargeError`。

## ctx.chatluna.storage.resolve() {#resolve}

按 `id` 或 `name` 查找文件。记录已过期、文件缺失或大小与记录不符时返回 `undefined`。

```ts twoslash
import type { StoredFile } from '@chatluna/storage-files'
interface ChatLunaStorageService {
// ---cut---
resolve(key: string): Promise<StoredFile | undefined>
// ---cut-after---
}
```

如果手头的是带有协议前缀的引用，可以使用 [`resolveFile()`](#resolve-file)。

## resolveFile() {#resolve-file}

通过 [`file/resolve`](./runtime-events#file-resolve) 查找资源。参数可以是 `storage://`、`preset-file://` 或插件定义的引用。

```ts twoslash
import type { Context } from 'cordis'
import type { FileRef } from '@cordisjs/fs'
declare namespace Files {
// ---cut---
function resolveFile(ctx: Context, reference: string): Promise<ResolvedFile | undefined>

interface ResolvedFile {
  readonly reference: string
  readonly source: FileRef | Blob
  readonly size: number
  readonly filename?: string
  readonly mediaType?: string
  readonly hash?: string
  readonly version?: string
  readonly expireAt?: number
  readonly mtimeMs?: number
  read?(): Promise<Buffer>
}
// ---cut-after---
}
```

`StoredFile` 继承了 `ResolvedFile`。取得资源后可以先检查大小，再选择读取方式。以下函数均从 `@chatluna/storage-files` 导入。

```ts twoslash
import type { ResolvedFile } from '@chatluna/storage-files'
import type { FileData } from '@chatluna/message'
import type { Context } from 'cordis'
declare namespace Files {
// ---cut---
function fileStream(file: ResolvedFile): ReadableStream<Uint8Array>
function fileBytes(file: ResolvedFile): Promise<Buffer>
function filePath(file: ResolvedFile): string | undefined
function readFileData(ctx: Context, data: FileData): Promise<Buffer | undefined>
// ---cut-after---
}
```

- `fileStream()` 返回 Web 可读流，适合将大文件分块传给下游。
- `fileBytes()` 读取完整内容。如果资源提供了 `read()`，优先使用这个方法。
- `filePath()` 只对本地文件返回路径。
- `readFileData()` 接收文件块的 `data` 字段，读取内联数据或解析文件引用。对于文本和远程 URL，返回 `undefined`。按需下载远程附件请使用 [`media.resolve()`](./transform#media-resolve)。

## ctx.chatluna.storage.stageStream() {#stage-stream}

将字节流写入暂存目录。适用于需要先检查完整请求，再决定是否提交附件的场景。

```ts twoslash
import type { StageStreamOutcome } from '@chatluna/storage-files'
interface ChatLunaStorageService {
// ---cut---
stageStream(
  source: AsyncIterable<Uint8Array>,
  options?: { maxBytes?: number, signal?: AbortSignal }
): Promise<StageStreamOutcome>
// ---cut-after---
}
```

成功时 `result.ok` 为 `true`，`result.file` 可以交给 `create()` 或 `ingestStream()` 使用一次。放弃提交时，调用 `await result.file.discard()` 清理暂存文件。超出限制时，`result.ok` 为 `false`，`result.failure` 为 `'too-large'`，`result.fileSize` 表示当时已读到的字节数。

## ctx.chatluna.storage.ingestStream() {#ingest}

接收附件，识别媒体类型并保存文件。根据来源选择相应的方法。

```ts twoslash
import type {
  IngestBytesOptions, IngestDataOptions, IngestUrlOptions,
  IngestOutcome, StorageStreamSource
} from '@chatluna/storage-files'
interface ChatLunaStorageService {
// ---cut---
ingestStream(source: StorageStreamSource, options?: IngestBytesOptions): Promise<IngestOutcome>
ingestBytes(bytes: Uint8Array, options?: IngestBytesOptions): Promise<IngestOutcome>
ingestDataUri(uri: string, options?: IngestDataOptions): Promise<IngestOutcome>
ingestUrl(url: string, options?: IngestUrlOptions): Promise<IngestOutcome>
// ---cut-after---
}
```

成功时，`ok` 为 `true`，结果包含 `file`、`mediaType` 和 `size`。失败时，可以根据 `failure` 区分 `'no-address'`、`'expired'`、`'too-large'` 和 `'failed'`。例如，`ingestStream()` 超出大小限制时会返回 `'too-large'`。

默认情况下，`ingestStream()` 边接收边写入。传入 `transform` 时，服务会先读出完整内容，将其交给转换函数，再保存转换结果。

## ctx.chatluna.storage.export() {#export}

按消息中的出现顺序收集附件。也可以直接调用 `exportAttachments(ctx, messages)`。

```ts twoslash
import type { ChatMessage } from '@chatluna/message'
import type { ExportedAttachments } from '@chatluna/storage-files'
interface ChatLunaStorageService {
// ---cut---
export(messages: readonly ChatMessage[]): Promise<ExportedAttachments>
// ---cut-after---
}
```

`files` 中的每个附件都保留原来的 `block`。本地文件可以用 `path` 或 `stream()` 读取。远程 URL 会保留在 `url` 中，调用 `read()` 时才会下载。直接对只有远程地址的附件调用 `stream()` 会抛出错误。

在 `finally` 中调用 `await attachments.dispose()`，清理导出时创建的临时文件。示例见[读取消息中的附件](/guide/extend/files#attachments)。

## ctx.chatluna.storage.missing() {#missing}

按文件 ID 批量查询存储记录。`sizes()` 返回仍在有效期内的文件大小，`missing()` 返回没有有效记录的 ID。两个方法都只查数据库。

```ts twoslash
interface ChatLunaStorageService {
// ---cut---
missing(ids: readonly string[]): Promise<Set<string>>
sizes(ids: readonly string[]): Promise<ReadonlyMap<string, number>>
// ---cut-after---
}
```

## ctx.chatluna.storage.remove() {#remove}

按 `id` 或 `name` 删除文件。删除记录后触发 [`file/invalidate`](./runtime-events#file-invalidate)。找不到记录时返回 `false`。

```ts twoslash
interface ChatLunaStorageService {
// ---cut---
remove(key: string): Promise<boolean>
// ---cut-after---
}
```
