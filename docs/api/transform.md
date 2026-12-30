# 消息转换器 {#transform}

:::info 参考
消息转换器以 Satori 的消息元素为输入或输出。关于元素结构、编码格式和渲染函数，请参阅以下文档。

- [Satori 标准元素](https://satori.chat/zh-CN/protocol/elements.html)
- [Satori 消息编码](https://satori.chat/zh-CN/protocol/message.html)
- [Koishi 渲染函数](https://koishi.chat/zh-CN/api/message/api.html)
- [附件解析事件](./chat-events#attachments)
- [媒体处理](./media)
- [消息投递](/architecture/delivery)
:::

`ctx.chatluna.transform` 在 Satori 消息元素和 ChatLuna 的 `ChatBlock` 之间转换数据。平台输入可能需要异步读取附件，因此两种转换的返回类型不同。

**服务**　`ctx.chatluna.transform`　**来源**　[`@chatluna/transform`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/transform/core/src/service.ts)

## ctx.chatluna.transform.toContent() {#to-content}

`toContent()` 将元素数组转换成内容块，使用 `signal` 可取消读取。`toElements()` 同步生成供平台渲染的元素。

**类型**

```ts twoslash
import type { ChatBlock } from '@chatluna/message'
import type { ElementTransformContext } from '@chatluna/transform'
import type { h } from '@satorijs/core'
interface TransformService {
// ---cut---
toContent(
  elements: readonly h[],
  context?: ElementTransformContext,
  options?: { signal?: AbortSignal }
): Promise<ChatBlock[]>
toElements(blocks: readonly ChatBlock[]): h[]
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/transform'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
import { h } from '@satorijs/core'

const blocks = await ctx.chatluna.transform.toContent([h.text('你好')])
const elements = ctx.chatluna.transform.toElements(blocks)
```

## ctx.chatluna.transform.element() {#element}

为入站元素或出站内容块注册转换函数。`priority` 指定优先级。

**类型**

```ts twoslash
import type { ChatBlockType } from '@chatluna/message'
import type { BlockTransformFunction, ElementTransformFunction } from '@chatluna/transform'
import type { Disposable } from 'cordis'
interface TransformService {
// ---cut---
element(
  types: string | string[],
  fn: ElementTransformFunction,
  priority?: number
): Disposable
block(
  type: ChatBlockType,
  fn: BlockTransformFunction,
  priority?: number
): Disposable
// ---cut-after---
}
```

## ctx.chatluna.transform.replaceElement() {#replace-element}

替换指定类型的转换逻辑。返回的函数用于撤销本次注册。

**类型**

```ts twoslash
import type { ChatBlockType } from '@chatluna/message'
import type { BlockTransformFunction, ElementTransformFunction } from '@chatluna/transform'
import type { Disposable } from 'cordis'
interface TransformService {
// ---cut---
replaceElement(
  types: string | string[],
  fn: ElementTransformFunction
): Disposable
replaceBlock(type: ChatBlockType, fn: BlockTransformFunction): Disposable
// ---cut-after---
}
```

## ctx.chatluna.transform.resolveElement() {#resolve-element}

依次执行平台专属的元素改写函数，返回改写后的元素。`hasElement()` 查询某个名称是否注册了处理函数。

```ts twoslash
import type { ElementTransformContext } from '@chatluna/transform'
import type { h } from '@satorijs/core'
interface TransformService {
// ---cut---
resolveElement(element: h, context?: ElementTransformContext): Promise<h>
hasElement(type: string): boolean
// ---cut-after---
}
```

## ctx.chatluna.transform.source() {#source}

为指定类型的来源块注册文本渲染函数。后注册的函数优先。返回 `undefined` 时继续尝试前一个函数。

```ts twoslash
import type { ChatSourceBlock } from '@chatluna/message'
import type { Disposable } from 'cordis'
interface TransformService {
// ---cut---
source(type: string, render: (source: ChatSourceBlock) => string | undefined): Disposable
renderSource(source: ChatSourceBlock): string
// ---cut-after---
}
```

## ctx.chatluna.transform.quoteOf() {#quote-of}

从平台事件提取引用信息。没有可解析的引用时返回 `undefined`。

**类型**

```ts twoslash
import type { ChatQuote } from '@chatluna/message'
import type { Session } from '@satorijs/core'
interface TransformService {
// ---cut---
quoteOf(
  session: Session,
  options?: { signal?: AbortSignal }
): Promise<ChatQuote | undefined>
// ---cut-after---
}
```

## ctx.chatluna.transform.storeStream() {#store-stream}

按入站附件的处理方式保存字节或字节流。`source` 可以是异步字节流，也可以是 [`stageStream()`](./files#stage-stream) 返回的暂存文件。

**类型**

```ts twoslash
import type { StorageStreamSource } from '@chatluna/storage-files'
import type { DownloadOptions, StoredFile } from '@chatluna/transform'
interface TransformService {
// ---cut---
storeStream(
  source: StorageStreamSource,
  kind: MediaKind,
  mediaType: string,
  filename?: string,
  cap?: number,
  options?: DownloadOptions
): Promise<StoredFile | { fileSize: number } | undefined>

// ---cut-start---
}
// ---cut-end---
type MediaKind = 'image' | 'audio' | 'video' | 'file'
```

`storeBytes()` 的首个参数为 `Buffer`，其余参数和返回值相同。`cap` 默认为 `fileSize`，单位为字节。成功时返回包含 `data` 和 `mediaType` 的文件信息。超出限制且大小已知时只返回 `fileSize`。存储服务不可用或请求取消时返回 `undefined`。

## ctx.chatluna.transform.download() {#download}

`download()` 下载并保存媒体，默认采用入站附件上限。`downloadToFile()` 将内容直接写入目标路径，默认采用 `maxDownloadSize`。默认值见[附件大小](./defaults#attachments)。

```ts twoslash
import type { MediaKind } from '@chatluna/chat'
import type { StreamUrlOutcome } from '@chatluna/storage-files'
import type { DownloadOptions, StoredFile } from '@chatluna/transform'
interface TransformService {
// ---cut---
download(
  src: string, kind: MediaKind, mediaType: string,
  cap?: number, filename?: string, options?: DownloadOptions
): Promise<StoredFile>
downloadToFile(
  src: string, destPath: string, kind: MediaKind, mediaType: string,
  cap?: number, options?: DownloadOptions
): Promise<StreamUrlOutcome>
// ---cut-after---
}
```

## ctx.chatluna.transform.fileSizeOf() {#file-size-of}

`fileSizeOf()` 依次检查已记录的大小、内联数据和存储记录。`readFileBytes()` 读取内联数据或 `storage://` 引用。对于远程 URL 或已丢失的文件，返回 `undefined`。

**类型**

```ts twoslash
import type { FileData } from '@chatluna/ai'
import type { ChatFileBlock } from '@chatluna/message'
interface TransformService {
// ---cut---
fileSizeOf(block: ChatFileBlock): Promise<number | undefined>
readFileBytes(data: FileData): Promise<Buffer | undefined>
// ---cut-after---
}
```
