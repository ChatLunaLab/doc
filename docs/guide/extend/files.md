# 临时文件 {#files}

[词典](./storage)里的词条需要长期保存，导出的 JSON 文件通常只要保留到用户下载完就够了。像这样的文件，可以交给 ChatLuna 的临时文件服务管理。

## 创建临时文件 {#creating-a-file}

调用 [`ctx.chatluna.storage.create()`](/api/files#create) 时，第一个参数是要保存的内容，第二个参数指定文件名、类型和保留时间。下面的函数把一组词条保存为一个 UTF-8 编码的 JSON 文件。

```ts twoslash [src/export.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/storage-files'

export async function exportEntries(
  ctx: Context,
  entries: readonly { word: string, meaning: string }[]
) {
  const bytes = Buffer.from(JSON.stringify(entries, null, 2))
  return ctx.chatluna.storage.create(bytes, {
    filename: 'dictionary.json',
    mimeType: 'application/json',
    expireHours: 24
  })
}
```

在调用它的插件中声明 `inject = ['chatluna:storage']`。如果还需要从[数据库](./storage)中查询词条，也把 `database` 加进去。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/storage-files'

export async function exportEntries(
  ctx: Context,
  entries: readonly { word: string, meaning: string }[]
) {
  const bytes = Buffer.from(JSON.stringify(entries, null, 2))
  return ctx.chatluna.storage.create(bytes, {
    filename: 'dictionary.json',
    mimeType: 'application/json',
    expireHours: 24
  })
}
declare const ctx: Context
// ---cut---
const file = await exportEntries(ctx, [{ word: '朔', meaning: '新月' }])
console.log(file.id, file.name, file.size)
```

`name` 是存储服务分配的文件名，`size` 以字节为单位。`file.url` 是一个形如 `/files/…` 的相对路径。在浏览器里可以相对于实例地址使用它。外部平台如果需要一个它能访问的完整网址，还要考虑平台从哪里下载这个文件。

## 读取文件 {#reading-a-file}

要在以后读回文件，保存 `file.id` 就可以了。

```ts twoslash
import type { StoredFile } from '@chatluna/storage-files'
import type { Context } from 'cordis'
declare const file: StoredFile
declare const ctx: Context
// ---cut---
import { fileBytes } from '@chatluna/storage-files'

const stored = await ctx.chatluna.storage.resolve(file.id)
//    ^?
if (stored) {
  const bytes = await fileBytes(stored)
  console.log(bytes.toString('utf8'))
}
```

`resolve()` 先返回文件的大小、类型和来源。调用 `fileBytes()` 时才会读取完整内容。如果文件已经过期或被删除，`resolve()` 会返回 `undefined`。

## 从流中写入 {#streams}

刚才我们用 `JSON.stringify()` 一次生成了整个词典。如果词典已经保存在磁盘上，可以把文件流直接交给存储服务。

```ts twoslash [src/export.ts]
import { createReadStream } from 'node:fs'
import type { Context } from 'cordis'
import type {} from '@chatluna/storage-files'

export function exportDictionary(ctx: Context, path: string) {
  return ctx.chatluna.storage.create(createReadStream(path), {
    filename: 'dictionary.json',
    mimeType: 'application/json',
    maxBytes: 10 * 1024 * 1024
  })
}
```

这里把文件大小限制在 10 MiB 以内。超过限制时，`create()` 会抛出 `StorageFileTooLargeError`。如果还需要识别媒体类型，或根据超限原因给用户不同的提示，可以使用 [`ingestStream()`](/api/files#ingest)。

## 文件去重 {#deduplication}

试着用相同的词条连续调用两次 `exportEntries()`，比较两次返回的 `id`。只要字节内容相同，并且原记录还在，存储服务就会复用它。即使第二次传入了另一个文件名，返回的仍然是原来的文件名。

复用时，过期时间取原有时间和本次请求的到期时间中较晚的一个。因此，两个页面可能引用同一份文件。主动调用 `ctx.chatluna.storage.remove(file.id)` 时，这两个引用都会受到影响。

## 读取消息中的附件 {#attachments}

在[自定义运行时](./agent-runtime)中，我们也可以从本轮输入里找到用户上传的词典，用 Node.js 的 `readFile()` 读取它。附件可能直接包含在消息中，也可能是一个 `storage://` 引用。`exportAttachments()` 会依次收集这些附件，并尽量复用已有的本地文件。

```ts twoslash
import { readFile } from 'node:fs/promises'
import { exportAttachments } from '@chatluna/storage-files'
import type { AgentRuntimeTurn } from '@chatluna/agent'

export async function readDictionary(turn: AgentRuntimeTurn) {
  const attachments = await exportAttachments(turn.ctx, turn.input)
  try {
    const file = attachments.files.find(item => item.filename === 'dictionary.json')
    if (!file?.path) return
    return await readFile(file.path, 'utf8')
  } finally {
    await attachments.dispose()
  }
}
```

`dispose()` 只删除这次导出创建的临时文件。这里的 `await` 很重要。如果直接返回 `readFile()` 的 Promise，`finally` 可能在文件读完之前就删除它。如果附件只有远程地址，`file.url` 会保留原地址，`file.path` 为 `undefined`。

如果只需要读取一个文件块，可以将它的 `data` 传给 [`readFileData(ctx, block.data)`](/api/files#resolve-file)。遇到只有远程地址的附件，可以用 [`ctx.chatluna.transform.media.resolve()`](/api/transform#media-resolve) 按需下载。

## 解析文件引用 {#resolving-references}

插件也可以提供自己的文件引用。例如，我们希望用 `dictionary://sample.json` 表示随插件提供的示例词典。在 [`file/resolve`](/api/runtime-events#file-resolve) 事件的监听器里，用 `blobFile()` 将词典内容和引用关联起来。

```ts twoslash
import type { Context } from 'cordis'
import { blobFile } from '@chatluna/storage-files'

export function apply(ctx: Context) {
  ctx.on('file/resolve', reference => {
    if (!reference.startsWith('dictionary://')) return
    if (reference !== 'dictionary://sample.json') return false
    const bytes = Buffer.from(JSON.stringify([{ word: '朔', meaning: '新月' }]))
    return blobFile(reference, bytes, 'application/json')
  })
}
```

这里有两种提前返回的情况。对于其他插件的引用，返回 `undefined`，让下一个监听器继续解析。对于自己负责的 `dictionary://` 引用，如果词典不存在，就返回 `false` 结束查找。

以后若替换了示例词典，调用 `ctx.emit('file/invalidate', 'dictionary://sample.json')` 通知使用方清除缓存。
