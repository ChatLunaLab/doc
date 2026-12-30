# 临时文件 {#files}

:::info 参考
`ctx.chatluna.storage` 由 [`@chatluna/storage-files`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/storage/files/src/service.ts) 提供。

- [附件导出接口](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/storage/files/src/export.ts)
- [文件引用事件](./runtime-events#files)
- [临时文件](/guide/extend/files)
:::

临时文件服务按内容摘要去重。文件记录的 `id` 用于查询元数据，`name` 用于文件读取，`url` 是访问路径。

## ctx.chatluna.storage.createTempFile() {#create-temp-file}

保存字节并返回 `TempFileInfo`。`expireHours` 的单位是小时，`mimeType` 指定媒体类型。相同内容的并发写入按摘要排队。

**类型**

```ts twoslash
import type { TempFileInfo } from '@chatluna/storage-files'
interface ChatLunaStorageService {
// ---cut---
createTempFile(
  buffer: Buffer,
  filename: string,
  options?: { expireHours?: number; mimeType?: string }
): Promise<TempFileInfo>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/storage-files'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const file = await ctx.chatluna.storage.createTempFile(
  Buffer.from('报告正文'), 'report.txt',
  { expireHours: 1, mimeType: 'text/plain' }
)
console.log(file.id, file.url)
```

## ctx.chatluna.storage.createTempFileFromStream() {#create-from-stream}

从异步字节流创建临时文件。返回值与 [`createTempFile()`](#create-temp-file) 相同。读取的字节数超过 `maxBytes` 时抛出 `StorageFileTooLargeError`。

**类型**

```ts twoslash
import type { TempFileInfo } from '@chatluna/storage-files'
interface ChatLunaStorageService {
// ---cut---
createTempFileFromStream(
  stream: AsyncIterable<Uint8Array>,
  filename: string,
  options?: {
    expireHours?: number
    mimeType?: string
    maxBytes?: number
    signal?: AbortSignal
  }
): Promise<TempFileInfo>
// ---cut-after---
}
```

## ctx.chatluna.storage.stageStream() {#stage-stream}

将字节流写入暂存目录，供后续的 `ingestStream()` 或 [`ctx.chatluna.transform.storeStream()`](./transform#store-stream) 使用。适用于需要先检查整个请求，再决定是否保存附件的场景。

**类型**

```ts twoslash
interface ChatLunaStorageService {
// ---cut---
stageStream(
  stream: AsyncIterable<Uint8Array>,
  options?: { maxBytes?: number; signal?: AbortSignal }
): Promise<StageStreamOutcome>

// ---cut-start---
}
// ---cut-end---
type StageStreamOutcome =
  | { ok: true; file: StagedFile }
  | { ok: false; failure: 'too-large'; fileSize: number }

interface StagedFile {
  readonly size: number
  discard(): Promise<void>
}
```

暂存文件只能由创建它的服务实例消费一次。若决定放弃保存，调用 `file.discard()` 删除暂存文件。可以在 `finally` 中调用该方法，已消费或已丢弃的文件会被忽略。

## ctx.chatluna.storage.ingestStream() {#ingest}

读取字节、数据 URL、文件地址或字节流，识别媒体类型并保存临时文件。

**类型**

```ts twoslash
import type { IngestBytesOptions, IngestDataOptions, IngestUrlOptions, StagedFile, TempFileInfo } from '@chatluna/storage-files'
interface ChatLunaStorageService {
// ---cut---
ingestBytes(bytes: Uint8Array, options?: IngestBytesOptions): Promise<IngestOutcome>
ingestDataUri(uri: string, options?: IngestDataOptions): Promise<IngestOutcome>
ingestUrl(url: string, options?: IngestUrlOptions): Promise<IngestOutcome>
ingestStream(source: StorageStreamSource, options?: IngestBytesOptions): Promise<IngestOutcome>

// ---cut-start---
}
// ---cut-end---
type StorageStreamSource = AsyncIterable<Uint8Array> | StagedFile
type IngestOutcome =
  | { readonly ok: true; readonly file: TempFileInfo; readonly mediaType: string; readonly size: number }
  | { readonly ok: false; readonly failure: IngestFailure; readonly fileSize?: number }
type IngestFailure = 'expired' | 'too-large' | 'failed' | 'no-address'
```

**详细信息**

- `mimeType` 在无法从文件内容识别类型时使用。`detectText` 允许将不含空字符的 UTF-8 文本识别为 `text/plain`。
- `maxBytes` 以字节为单位。传入 `transform` 时，服务会读取完整内容，并在转换前后分别检查大小。
- `ingestUrl()` 还接受 `attempts` 和 `timeout`，分别设置尝试次数和超时时间。超时时间以毫秒为单位。

**示例**

```ts twoslash
import type {} from '@chatluna/storage-files'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const result = await ctx.chatluna.storage.ingestBytes(Buffer.from('朔'), {
  filename: 'word.txt',
  detectText: true
})
if (result.ok) console.log(result.file.id, result.mediaType)
```

## ctx.chatluna.storage.export() {#export}

收集消息中的 `file` 块，包括 `envelope` 和 `tool-result` 的内容块。也可以直接从 `@chatluna/storage-files` 导入 `exportAttachments()`。

**类型**

```ts twoslash
import type { ChatMessage } from '@chatluna/message'
import type { AttachmentResolver, ExportedAttachment } from '@chatluna/storage-files'
import type { Context } from 'cordis'
declare namespace Files {
// ---cut---
interface ChatLunaStorageService {
  export(messages: readonly ChatMessage[], resolver?: AttachmentResolver): Promise<ExportedAttachments>
}

function exportAttachments(
  ctx: Context,
  messages: readonly ChatMessage[],
  resolver?: AttachmentResolver
): Promise<ExportedAttachments>

interface ExportedAttachments {
  readonly files: readonly ExportedAttachment[]
  dispose(): Promise<void>
}
// ---cut-after---
}
```

对文件引用，优先复用本地路径。只能取得字节时，服务将内容写入临时目录。无法解析的引用会被跳过。可以用 `resolver.locateFile` 和 `resolver.resolveFile` 分别提供路径和字节。

导出的文件可通过 `read()` 读取。具有本地路径的附件还可用 `stream()` 读取。远程 URL 只在调用 `read()` 时下载，直接调用 `stream()` 会抛出异常。使用完毕后需调用 `dispose()` 清理临时目录。参见[读取消息中的附件](/guide/extend/files#attachments)。

## ctx.chatluna.storage.getTempFile() {#get-temp-file}

按 ID 查询文件信息。`readFile()` 可用文件名或 ID 读取内容。记录不存在或已过期时，`getTempFile()` 返回 `null`。`localPath()` 无法取得路径时返回 `undefined`。

**类型**

```ts twoslash
import type { TempFileInfo } from '@chatluna/storage-files'
interface ChatLunaStorageService {
// ---cut---
getTempFile(id: string): Promise<TempFileInfo | null>
readFile(
  name: string
): Promise<{ buffer: Buffer; type: string | null } | null>
localPath(id: string): Promise<string | undefined>
// ---cut-after---
}
```

## ctx.chatluna.storage.missing() {#missing}

批量查询缺失的 ID 和文件大小。大小映射以文件 ID 为键，单位为字节。

**类型**

```ts twoslash
interface ChatLunaStorageService {
// ---cut---
missing(ids: readonly string[]): Promise<Set<string>>
sizes(ids: readonly string[]): Promise<ReadonlyMap<string, number>>
// ---cut-after---
}
```

## ctx.chatluna.storage.deleteTempFile() {#delete-temp-file}

按 ID 删除临时文件。多个使用者可能引用同一份去重后的文件。

**类型**

```ts twoslash
interface ChatLunaStorageService {
// ---cut---
deleteTempFile(id: string): Promise<boolean>
// ---cut-after---
}
```
