# 媒体处理 {#media}

:::info 参考
[`@chatluna/transform`](./transform) 为每个转换器创建一个语音编解码器。图片预览、描述和压缩由 `@chatluna/image` 提供。

- [读取附件](/guide/extend/files#attachments)
- [语音转码实现](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/transform/voice/src/codec.ts)
- [图片处理插件](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/transform/image/src/index.ts)
:::

## VoiceCodec.toModel() {#voice-for-model}

把语音转换成单声道、16 kHz、16 位 PCM 的 WAV 音频，返回包含文件头的 `Buffer`。

```ts twoslash
interface VoiceCodec {
// ---cut---
toModel(input: Buffer, signal?: AbortSignal, maxSeconds?: number): Promise<Buffer>
// ---cut-after---
}
```

声明 `chatluna:transform` 依赖后，通过 `ctx.chatluna.transform.media.voice` 使用编解码器。下面的函数从一条消息中读取内联音频或文件引用，限制音频时长为 60 秒。

```ts twoslash
import type { Context } from 'cordis'
import type { ChatFileBlock } from '@chatluna/message'
import type {} from '@chatluna/transform'
import { readFileData } from '@chatluna/storage-files'

export async function decodeVoice(ctx: Context, block: ChatFileBlock) {
  const input = await readFileData(ctx, block.data)
  if (input) return ctx.chatluna.transform.media.voice.toModel(input, ctx.fiber.signal, 60)
}
```

`maxSeconds` 默认是 `600`。编解码器会先根据 SILK 的帧头估算时长，再交给工作线程解码。其他格式使用 FFmpeg 处理。卸载转换器时，正在进行的转码任务会被取消。

## VoiceCodec.toPlatform() {#transcode-voice}

将语音转换成平台要求的 SILK 或 OGG Opus 格式。输入已经符合要求时返回 `undefined`，调用方可以直接发送原始音频。

```ts twoslash
interface VoiceCodec {
// ---cut---
toPlatform(
  input: Buffer,
  format: 'silk' | 'ogg',
  mediaType: string
): Promise<{ data: Buffer, mediaType: string, filename: string } | undefined>
// ---cut-after---
}
```

## ImageEncoder {#image-encoder}

从 `@chatluna/image` 导入。`encode()` 接收原始字节和编码选项，返回 [`ImageResult`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/transform/image/src/encoder.ts)。

```ts twoslash
import type { ImageOptions, ImageResult } from '@chatluna/image'
// ---cut---
declare class ImageEncoder {
  constructor(idleMs?: number, maxQueueBytes?: number)
  encode(buffer: Uint8Array, options: ImageOptions): Promise<ImageResult>
  close(): Promise<void>
}
```

**选项**

- `mode`　`'preview'` 用于入站预览，`'tool'` 用于工具结果，`'normalize'` 用于模型输入，`'repair'` 用于重新编码模型拒绝的图片。
- `maxSide`　缩放后的最长边，单位为像素。缩放时保留宽高比。
- `quality`　JPEG 质量，取值范围为 1 到 100。
- `minBytes`　预览和工具模式下，尺寸合适、格式检查通过且小于这个值的图片可以直接使用。
- `frames`　可选。指定 GIF 抽帧数，结果按阅读顺序拼成一张图片。

返回值的 `type` 为 `'jpeg'` 时，从 `bytes` 读取编码结果。`'original'` 表示可以沿用原图，`'unreadable'` 表示无法解码。插件的内置默认值见[图片处理](./defaults#images)。

编码工作在子进程中进行。`idleMs` 默认是 10,000 毫秒，`maxQueueBytes` 默认是 32 MiB。加入本次请求后，队列中的图片总大小超过限制时，`encode()` 返回的 Promise 会被拒绝。自己创建的编码器应在[插件卸载](/guide/plugin/lifecycle#async-cleanup)时调用 `close()`。示例见[迁移图片处理代码](/guide/develop/updating#image-encoder)。

## 读取文件头 {#headers}

以下函数只检查传入的字节，适合在解码前判断是否需要继续处理。

从 [`@chatluna/utils/media-sniff`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/core/utils/src/media-sniff.ts) 导入 `sniffMediaType()` 和 `probeImageDimensions()`。

```ts twoslash
declare namespace Media {
// ---cut---
function sniffMediaType(bytes: Uint8Array): string | undefined
function probeImageDimensions(bytes: Uint8Array): PortableImageHeader | undefined

interface PortableImageHeader {
  readonly width: number
  readonly height: number
  readonly type: 'jpg' | 'png' | 'webp'
}
// ---cut-after---
}
```

`sniffMediaType()` 返回 MIME 类型，例如 `'image/jpeg'`。`probeImageDimensions()` 可以读取 JPEG、PNG 和 WebP 的尺寸。文件头无法识别或数据不足时，函数会返回 `undefined`。

从 [`@chatluna/transform-voice`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/transform/voice/src/codec.ts#L8) 导入 `isSilk()` 和 `silkDurationMs()`。

```ts twoslash
declare namespace Media {
// ---cut---
function isSilk(data: Uint8Array): boolean
function silkDurationMs(data: Uint8Array, frameMs?: number): number
// ---cut-after---
}
```

`isSilk()` 同时支持标准 SILK 文件头和 QQ 语音使用的文件头。确认格式后，可以将完整音频交给 `silkDurationMs()`。它根据帧数估算时长，返回毫秒数，默认每帧按 20 毫秒计算。
