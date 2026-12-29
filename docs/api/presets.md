# 预设服务 {#presets}

:::info 参考
`ctx.presets` 由 [`@chatluna/preset`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/preset/core/src/index.ts) 提供。

- [预设](/manual/usage/presets)
:::

预设服务维护已加载的预设记录。`id` 标识预设，`loader` 指定文件加载器，`kind` 表示解析后供引擎使用的预设类型。

## ctx.presets.list() {#list}

按类型列出预设，或按 ID 查找已加载的记录。省略 `kind` 返回所有类型。

**类型**

```ts
list(kind?: string): PresetRecord[]
get(id: string): PresetRecord | undefined
```

## ctx.presets.source() {#source}

`source()` 返回源文本、文件名和修订标识。下载需要保留原始字节的文件时使用 `raw()`。

**类型**

```ts
source(
  id: string
): Promise<{ text: string; revision: string; file: string } | undefined>
raw(id: string): Promise<{ bytes: Uint8Array; file: string } | undefined>
```

## ctx.presets.preview() {#preview}

解析待编辑的文本并返回预览记录。可以传入现有 ID 或文件名辅助选择加载器。

**类型**

```ts
preview(input: {
  id?: string
  name?: string
  text: string
}): Promise<PresetRecord>
```

## ctx.presets.save() {#save}

保存已有预设。将读取源文件时取得的 `revision` 随新文本一起提交，以检测并发修改。

**类型**

```ts
save(
  id: string,
  text: string,
  revision: string | undefined,
  actor?: string
): Promise<PresetRecord>
```

**示例**

```ts
const source = await ctx.presets.source(id)
if (source) {
  const text = source.text.replace('简体中文', '繁体中文')
  await ctx.presets.preview({ id, text })
  await ctx.presets.save(id, text, source.revision)
}
```

## ctx.presets.create() {#create}

指定加载器新建预设、从文件字节导入或复制为另一 ID。`actor` 用于记录操作者。

**类型**

```ts
create(
  input: { id: string; loader: string; text?: string },
  actor?: string
): Promise<PresetRecord>
import(
  name: string,
  bytes: Uint8Array,
  actor?: string
): Promise<PresetRecord>
duplicate(
  id: string,
  target: string,
  actor?: string
): Promise<PresetRecord>
```

## ctx.presets.remove() {#remove}

删除预设时传入编辑时的修订标识。直接修改预设目录后可调用 `rescan()` 重新扫描。

**类型**

```ts
remove(
  id: string,
  revision: string | undefined,
  actor?: string
): Promise<void>
rescan(): Promise<void>
```

## ctx.presets.kind() {#kind}

分别注册预设类型、文件加载器或由插件提供的预设。注册随当前插件卸载。

**类型**

```ts
kind<T>(kind: PresetKind<T>): Disposable
loader<T>(loader: PresetLoader<T>): Disposable
contribute<T>(contribution: PresetContribution<T>): Disposable
```

## ctx.presets.blocks() {#blocks}

读取预设包含的提示词区块，或在指定上下文中挂载对话预设。

**类型**

```ts
blocks(record: PresetRecord): readonly PromptBlock[] | undefined
mount(scoped: Context, preset: string | ChatPreset): Disposable
```

## parsePresetMedia() {#parse-media}

从 `@chatluna/preset` 导入。识别 Markdown 图片、`<img>` 和 `<audio>`，跳过行内代码和围栏代码块。`baseDir` 是预设文件相对于预设目录的父目录。

**类型**

```ts
function parsePresetMedia(source: string, baseDir?: string): ParsedMediaResult

interface ParsedMediaResult {
  readonly occurrences: readonly ParsedMediaOccurrence[]
  readonly diagnostics: readonly PresetDiagnostic[]
}
```

每个匹配项包含文件块 `file`、在原文中的起止位置 `start` 和 `end`，以及可选的本地相对路径 `relPath`。`validatePresetMedia()` 还可以借助加载器的 `fileExists` 检查本地文件是否存在。

**示例**

```ts
import { parsePresetMedia } from '@chatluna/preset'

const result = parsePresetMedia('![海报](./poster.png)', 'club')
console.log(result.occurrences[0]?.file.data)
// { type: 'reference', reference: 'preset-file://club/poster.png' }
```

## extractSystemMedia() {#extract-media}

`extractSystemMedia()` 将系统指令里的附件替换为包含文件引用的文字。`systemMediaPreludeBlock()` 把取出的附件组成一条前置消息。解析示例对话时，使用 `splitInlineMedia()` 保留附件在原消息中的位置。

```ts
function extractSystemMedia(source: string, baseDir?: string): {
  text: string
  files: ChatFileBlock[]
  diagnostics: readonly PresetDiagnostic[]
}
function splitInlineMedia(source: string, baseDir?: string): {
  content: ChatContent
  files: ChatFileBlock[]
  diagnostics: readonly PresetDiagnostic[]
}
function systemMediaPreludeBlock(
  id: string, files: readonly ChatFileBlock[], order: number
): PromptBlock & { readonly role: 'user'; readonly order: number; readonly content: readonly ChatBlock[] }
```

**参考**　[预设中的附件](/architecture/prompts#media) · [文件引用事件](./runtime-events#files)

## ctx.presets.migration() {#migration}

预览单个预设的迁移或批量计算迁移计划。确认迁移时将新文本和原修订标识交给 `migrate()`。

**类型**

```ts
migration(
  id: string,
  options?: PresetMigrationQuery
): Promise<PresetMigrationPreview>
migrationPlan(
  ids: readonly string[],
  options?: Pick<PresetMigrationQuery, 'model'>
): Promise<PresetMigrationPlans>
migrate(
  id: string,
  input: { text: string; revision: string },
  actor?: string
): Promise<PresetMigrationResult>
```
