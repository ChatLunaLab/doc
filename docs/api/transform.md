# 消息转换器 {#transform}

:::info 参考
消息转换器以 Satori 的消息元素为输入或输出。关于元素结构、编码格式和渲染函数，请参阅以下文档。

- [Satori 标准元素](https://satori.chat/zh-CN/protocol/elements.html)
- [Satori 消息编码](https://satori.chat/zh-CN/protocol/message.html)
- [Koishi 渲染函数](https://koishi.chat/zh-CN/api/message/api.html)
- [消息投递](/architecture/delivery)
:::

`ctx.transform` 在 Satori 消息元素和 ChatLuna 的 `ChatBlock` 之间转换数据。平台输入可能需要异步读取附件，因此两种转换的返回类型不同。

**服务**　`ctx.transform`　**来源**　[`@chatluna/transform`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/transform/core/src/index.ts)

## ctx.transform.toContent() {#to-content}

`toContent()` 将元素数组转换成内容块，使用 `signal` 可取消读取。`toElements()` 同步生成供平台渲染的元素。

**类型**

```ts
toContent(
  elements: readonly h[],
  context?: ElementTransformContext,
  options?: { signal?: AbortSignal }
): Promise<ChatBlock[]>
toElements(blocks: readonly ChatBlock[]): h[]
```

**示例**

```ts
import { h } from '@satorijs/core'

const blocks = await ctx.transform.toContent([h.text('你好')])
const elements = ctx.transform.toElements(blocks)
```

## ctx.transform.element() {#element}

为入站元素或出站内容块注册转换函数。`priority` 指定优先级。

**类型**

```ts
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
```

## ctx.transform.replaceElement() {#replace-element}

替换指定类型的转换逻辑。返回的函数用于撤销本次注册。

**类型**

```ts
replaceElement(
  types: string | string[],
  fn: ElementTransformFunction
): Disposable
replaceBlock(type: ChatBlockType, fn: BlockTransformFunction): Disposable
```

## ctx.transform.quoteOf() {#quote-of}

从平台事件提取引用信息。没有可解析的引用时返回 `undefined`。

**类型**

```ts
quoteOf(
  session: Session,
  options?: { signal?: AbortSignal }
): Promise<ChatQuote | undefined>
```

## ctx.transform.fileSizeOf() {#file-size-of}

读取文件大小或文件内容。相应数据不可用时返回 `undefined`。

**类型**

```ts
fileSizeOf(block: ChatFileBlock): Promise<number | undefined>
readFileBytes(data: FileData): Promise<Buffer | undefined>
```
