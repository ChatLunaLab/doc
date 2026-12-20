# 临时文件 {#files}

[词典](./storage)里的词条需要长期保存，导出的 JSON 文件通常只要保留到用户下载完就够了。像这样的文件，可以交给 ChatLuna 的临时文件服务管理。

## 创建临时文件 {#creating-a-file}

`@chatluna/storage-files` 提供的 `chatluna_storage` 服务接收一个 `Buffer` 和文件名。下面的函数把一组词条保存为一个 UTF-8 编码的 JSON 文件。

```ts [src/export.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/storage-files'

export async function exportEntries(
  ctx: Context,
  entries: readonly { word: string, meaning: string }[]
) {
  const bytes = Buffer.from(JSON.stringify(entries, null, 2))
  return ctx.chatluna_storage.createTempFile(bytes, 'dictionary.json', {
    mimeType: 'application/json',
    expireHours: 24
  })
}
```

在调用它的插件中声明 `inject = ['chatluna_storage']`。如果还需要从[数据库](./storage)中查询词条，也把 `database` 加进去。

```ts
const file = await exportEntries(ctx, [{ word: '朔', meaning: '新月' }])
console.log(file.id, file.name, file.size)
```

`name` 是存储服务分配的文件名，`size` 以字节为单位。`file.url` 是一个形如 `/files/…` 的相对路径。在浏览器里可以相对于实例地址使用它。外部平台如果需要一个它能访问的完整网址，还要考虑平台从哪里下载这个文件。

## 读取文件 {#reading-a-file}

要在以后读回文件，保存 `file.id` 就可以了。

```ts
const stored = await ctx.chatluna_storage.getTempFile(file.id)
if (stored) {
  const bytes = await stored.data
  console.log(bytes.toString('utf8'))
}
```

文件可能已经被清理。`getTempFile()` 找不到记录时会返回 `null`。如果只关心文件内容，也可以用 `readFile(file.name)` 取得包含 `buffer` 和 `type` 的对象。

## 文件去重 {#deduplication}

试着用相同的词条连续调用两次 `exportEntries()`，比较两次返回的 `id`。只要字节内容相同，并且原记录还在，存储服务就会复用它。即使第二次传入了另一个文件名，返回的仍然是原来的文件名。

复用时，过期时间取原有时间和本次请求的到期时间中较晚的一个。因此，两个页面可能引用同一份文件。主动调用 `deleteTempFile(file.id)` 时，这两个引用都会受到影响。
