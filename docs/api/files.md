# 临时文件 {#files}

:::info 参考
`ctx.chatluna_storage` 由 [`@chatluna/storage-files`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/storage/files/src/service.ts) 提供。

- [临时文件](/guide/extend/files)
:::

临时文件服务按内容摘要去重。文件记录的 `id` 用于查询元数据，`name` 用于文件读取，`url` 是访问路径。

## ctx.chatluna_storage.createTempFile() {#create-temp-file}

保存字节并返回 `TempFileInfo`。`expireHours` 的单位是小时，`mimeType` 指定媒体类型。相同内容的并发写入按摘要排队。

**类型**

```ts
createTempFile(
  buffer: Buffer,
  filename: string,
  options?: { expireHours?: number; mimeType?: string }
): Promise<TempFileInfo>
```

**示例**

```ts
const file = await ctx.chatluna_storage.createTempFile(
  Buffer.from('报告正文'), 'report.txt',
  { expireHours: 1, mimeType: 'text/plain' }
)
console.log(file.id, file.url)
```

## ctx.chatluna_storage.getTempFile() {#get-temp-file}

按 ID 查询文件信息，或按名称读取内容。记录不存在或已过期时，`getTempFile()` 返回 `null`。`localPath()` 无法取得路径时返回 `undefined`。

**类型**

```ts
getTempFile(id: string): Promise<TempFileInfo | null>
readFile(
  name: string
): Promise<{ buffer: Buffer; type: string | null } | null>
localPath(id: string): Promise<string | undefined>
```

## ctx.chatluna_storage.missing() {#missing}

批量查询缺失的 ID 和文件大小。大小映射以文件 ID 为键，单位为字节。

**类型**

```ts
missing(ids: readonly string[]): Promise<Set<string>>
sizes(ids: readonly string[]): Promise<ReadonlyMap<string, number>>
```

## ctx.chatluna_storage.deleteTempFile() {#delete-temp-file}

按 ID 删除临时文件。多个使用者可能引用同一份去重后的文件。

**类型**

```ts
deleteTempFile(id: string): Promise<boolean>
```
