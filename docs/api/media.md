# 媒体处理 {#media}

:::info 参考
`@chatluna/transform-voice` 提供语音转码函数。`@chatluna/tool-image-compress` 是可选的工具图片压缩插件。这些接口都在服务端使用。

- [消息转换器](./transform)
- [读取附件](/guide/extend/files#attachments)
- [语音转码实现](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/transform/voice/src/voice.ts)
- [工具图片压缩插件](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/transform/tool-image-compress/src/index.ts)
:::

## voiceForModel() {#voice-for-model}

把一段语音转换为单声道、16 kHz、16 位 PCM 的 WAV 文件，返回包含文件头的 `Buffer`。

**类型**

```ts twoslash
declare namespace Media {
// ---cut---
function voiceForModel(
  input: Buffer,
  signal?: AbortSignal,
  options?: { maxDurationSeconds?: number }
): Promise<Buffer>
// ---cut-after---
}
```

**示例**

下面的函数接收一个音频[文件块](./message)，将处理时长限制为 60 秒。它使用 [`ctx.chatluna.transform.readFileBytes()`](./transform#file-size-of) 读取内联数据或 `storage://` 引用。使用这个函数的插件需要在 `inject` 中声明 `chatluna:transform` 服务。

```ts twoslash
import type { Context } from 'cordis'
import type { ChatFileBlock } from '@chatluna/message'
import type {} from '@chatluna/transform'
import { voiceForModel } from '@chatluna/transform-voice'

export async function readVoice(ctx: Context, block: ChatFileBlock, signal: AbortSignal) {
  const audio = await ctx.chatluna.transform.readFileBytes(block.data)
  if (!audio) return
  return voiceForModel(audio, signal, { maxDurationSeconds: 60 })
}
```

`maxDurationSeconds` 默认为 `600`。SILK 音频超过限制时，函数会在解码前抛出错误。其他格式通过 FFmpeg 转码，输出会截取到指定的时长。传入的 `signal` 可以取消处理。

## transcodeVoice() {#transcode-voice}

按目标平台的要求转换语音。`'ogg'` 使用 Opus 编码，`'silk'` 使用 24 kHz 的单声道输入。转换需要可执行的 `ffmpeg` 命令。

```ts twoslash
declare namespace Media {
// ---cut---
function transcodeVoice(
  input: Buffer,
  format: 'silk' | 'ogg',
  signal?: AbortSignal
): Promise<{ data: Buffer; mediaType: string; filename: string }>

function hasFfmpeg(): Promise<boolean>
function isVoiceIn(format: 'silk' | 'ogg', data: Buffer, mediaType: string): Promise<boolean>
// ---cut-after---
}
```

`hasFfmpeg()` 会复用第一次检查的结果。发送语音前，可以先用 `isVoiceIn()` 判断数据是否已经符合目标格式。例如，发送到 Telegram 时，已有的 Ogg/Opus 音频就可以直接使用。

## ToolImageCompressor {#tool-image-compressor}

启用 `@chatluna/tool-image-compress` 后，插件会自动检查成功的[工具返回值](/guide/extend/tool-results#rendering)中的图片。要在自己的插件里处理图片，可以从同一个包导入 `ToolImageCompressor`。

**类型**

```ts twoslash
declare namespace Media {
// ---cut---
class ToolImageCompressor {
  constructor(idleMs?: number, maxQueueBytes?: number)
  compress(buffer: Uint8Array, options: CompressOptions): Promise<CompressedImage | undefined>
  close(): Promise<void>
}

interface CompressOptions {
  readonly maxSide: number
  readonly quality: number
  readonly minBytes: number
}

interface CompressedImage {
  readonly bytes: Uint8Array
  readonly width: number
  readonly height: number
}
// ---cut-after---
}
```

**详细信息**

`compress()` 按原始比例缩放图片，返回 JPEG 数据和实际尺寸。无需转换时返回 `undefined`，此时可以继续使用原图。直接调用时需要传入全部三个选项。内置的工具中间件使用以下默认值。

- `maxSide`　最长边为 1,024 像素。
- `quality`　JPEG 质量为 `80`，取值范围为 1 到 100。
- `minBytes`　200 KiB。JPEG、PNG 和 WebP 图片小于这个值且最长边未超限时会跳过压缩。

压缩在子进程中进行。`idleMs` 默认是 10,000 毫秒，`maxQueueBytes` 默认为 32 MiB。加入本次请求后待处理的图片总大小超过限制时，`compress()` 返回的 Promise 会被拒绝。内置插件会保留原来的图片块。自己创建的压缩器应在[插件卸载](/guide/plugin/lifecycle#async-cleanup)时调用 `close()`。示例见[更新已有插件](/guide/develop/updating#tool-images)。

## 读取文件头 {#headers}

以下函数它们只检查传入的字节，适合在解码前判断是否需要继续处理。

从 [`@chatluna/utils/media-sniff`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/core/utils/src/media-sniff.ts) 导入 `sniffMediaType()` 和 `probeImageDimensions()`。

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

从 [`@chatluna/transform-voice`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/transform/voice/src/voice.ts#L55) 导入 `isSilk()` 和 `silkDurationMs()`。

```ts twoslash
declare namespace Media {
// ---cut---
function isSilk(data: Uint8Array): boolean
function silkDurationMs(data: Uint8Array, frameMs?: number): number
// ---cut-after---
}
```

`isSilk()` 同时支持标准 SILK 文件头和 QQ 语音使用的文件头。确认格式后，可以将完整音频交给 `silkDurationMs()`。它根据帧数估算时长，返回毫秒数，默认每帧按 20 毫秒计算。
