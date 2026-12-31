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

**服务**　`ctx.chatluna.transform`　**来源**　[`@chatluna/transform`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/transform/core/src/service.ts)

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

`element()` 将入站的 Satori 元素转换为内容块。`block()` 在发送消息时执行反向转换。两者都按 `priority` 从高到低尝试，默认为 `0`。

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

**详细信息**

对于入站元素，转换器先尝试当前平台的处理函数，再尝试同名的通用处理函数。处理函数可以异步返回以下结果。

- `undefined`　交给下一个处理函数。
- `true`　已处理该元素，跳过输出。
- `ChatBlock` 或 `ChatBlock[]`　将处理结果写入消息。
- Satori 元素　用新元素替换当前元素。标签相同时从下一个处理函数继续，标签改变时按新标签重新查找。

如果没有处理函数消费这个元素，转换器会继续处理它的子元素。详见[转换消息元素](/guide/extend/messages#transform)。

出站时，可以为同一个块类型注册多个 `block()` 处理函数。返回 `undefined` 会继续尝试下一个，返回空数组则表示该块已经处理完毕，跳过输出。

## ctx.chatluna.transform.replaceElement() {#replace-element}

暂时替换此前为这些入站元素注册的处理函数。撤销注册或插件卸载后，之前的处理函数会重新生效。

**类型**

```ts twoslash
import type { ElementTransformFunction } from '@chatluna/transform'
import type { Disposable } from 'cordis'
interface TransformService {
// ---cut---
replaceElement(
  types: string | string[],
  fn: ElementTransformFunction
): Disposable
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

## ctx.chatluna.transform.media.ingest() {#media-ingest}

接收媒体并生成消息中的 `file` 块。`source` 可以是 URL、Data URI、文件引用、字节数组、异步字节流或[暂存文件](./files#stage-stream)。

**类型**

```ts twoslash
import type { MediaInput, MediaOptions, MediaResult } from '@chatluna/transform'
interface MediaTransform {
// ---cut---
ingest(input: MediaInput, options?: MediaOptions): Promise<MediaResult>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/transform'
declare const ctx: Context
declare const bytes: Uint8Array
// ---cut---
const result = await ctx.chatluna.transform.media.ingest({
  source: bytes,
  kind: 'image',
  mediaType: 'image/png',
  filename: 'poster.png'
})

if (result.status === 'stored') {
  console.log(result.file.reference, result.file.size)
}
```

**详细信息**

`kind` 可以是 `'image'`、`'audio'`、`'video'` 或 `'file'`。`mediaType` 指定 MIME 类型。处理语音时，可以通过 `maxDurationSeconds` 限制解码时长。`maxBytes` 默认使用 [`fileSize`](./defaults#attachments)。

返回值的 `block` 可以写入消息。`status` 表示这次处理的结果。

- `'stored'`　`file` 是已经解析的[文件资源](./files#resolve-file)，可以直接读取。
- `'deferred'`　保留原有信息。例如，当前无法解析某个引用时，消息中仍会保留这个引用。
- `'failed'`　`failure` 说明失败原因。如果已知文件大小，`fileSize` 给出字节数。

## ctx.chatluna.transform.media.resolve() {#media-resolve}

按需读取已有文件块。远程附件的下载上限默认使用 [`maxDownloadSize`](./defaults#attachments)。

```ts twoslash
import type { ChatFileBlock } from '@chatluna/message'
import type { MediaOptions, MediaResult } from '@chatluna/transform'
interface MediaTransform {
// ---cut---
resolve(block: ChatFileBlock, options?: MediaOptions): Promise<MediaResult>
// ---cut-after---
}
```

已有的文件引用仍然有效时，直接返回对应资源。有平台来源信息的附件在地址失效后，可以通过 [`transform/resolve-media`](./chat-events#transform-resolve-media) 更新一次地址。对于内联数据，此方法返回 `'deferred'`。只需要读取内联数据或文件引用时，可以直接使用 [`readFileData()`](./files#resolve-file)。
