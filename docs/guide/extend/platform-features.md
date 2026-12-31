# 平台能力 {#platform-features}

平台插件通过 `satori/capabilities` 为当前消息指定平台支持的操作和媒体格式。例如，Telegram 可以将同一段录音作为音频附件或语音消息发送。

## 语音格式 {#voice}

以下代码摘自内置的 Telegram 平台插件。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/satori'

export function apply(ctx: Context) {
  ctx.on('satori/capabilities', ({ target }, caps) => {
    if (target.platform !== 'telegram') return
    caps.voice = (element) => {
      const voice: unknown = element.attrs['voice']
      return voice === true || voice === 'true' ? { format: 'ogg' } : undefined
    }
  })
}
```

当 `voice` 属性为真时，回调会要求使用 Ogg 格式。普通音频附件没有这个标记，回调返回 `undefined`。这样，在同一个平台上，我们仍然可以发送两种不同的音频消息。

`satori/capabilities` 是一个同步事件。路由中带有当前的 `bot`、目标 `target` 和可选的入站消息 `inbound`。要查询群成员时，可以在这里提供异步的 `caps.member(id, signal)` 函数，等到真的需要成员信息时再发起请求。

## 平台插件的生命周期 {#platform-plugin}

对于某个平台专用的解析器，可以用 `ctx.chat.platform()` 管理它的生命周期。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/chat'
import type {} from '@cordisjs/logger'

export const inject = ['chat', 'std:logger']

export function apply(ctx: Context) {
  ctx.chat.platform('telegram', (sub) => {
    sub.on('chat/before-receive', (session) => {
      if (session.platform !== 'telegram') return
      sub.std.logger.debug('telegram message received')
    })
  })
}
```

添加第一个 Telegram 账号时，子插件会被挂载。再添加第二个账号，监听器仍然只有一个。移除最后一个账号时，它才会被清理。

`ctx.chat.platform()` 管理子插件的挂载和卸载。子插件注册的 `chat/before-receive` 监听器仍会接收其他平台的消息，因此回调中需要检查 `session.platform`。

## 在包清单中声明适配器 {#declaration}

要让[本地机器人](./adapters#local-bot)出现在「聊天平台」的可连接平台列表中，在适配器的 `package.json` 中添加以下声明。

```json [package.json]
{
  "chatluna": {
    "adapter": {
      "id": "local",
      "displayName": "Local",
      "accountField": "selfId",
      "configExport": "Config"
    }
  }
}
```

安装后，先前定义的 `LocalBot.Config` 用于生成表单。`accountField` 指定用哪个字段识别账号。用同一适配器添加第二个机器人时，填写另一个 `selfId` 即可。

- `id` 标识这个适配器。平台名 `platform` 默认与它相同。多个适配器接入同一平台时，可以显式填写 `platform`。
- `entryId` 默认为 `adapter-<id>`。它是生成新账号条目 ID 的前缀。修改已有账号时，请传入[完整的条目 ID](/api/adapters#catalog)。
- `configExport` 可以是具名导出，也可以是 `./config` 这样的包子路径。`icon` 支持 HTTPS 地址和包内的 SVG、PNG 图标，文件大小上限为 128 KiB。
- 支持扫码登录的适配器可以用 `login` 指定子路径，例如 `./login`。这个模块在[发起扫码](/api/adapters#login)时加载，导出带有 `start()` 方法的 `flow` 或默认对象。

一个包提供多个适配器时，将 `chatluna.adapter` 写成数组，逐项声明即可。服务使用安装时的包名定位代码，使用 `id` 区分包里的不同定义。

## 适配器描述符 {#descriptor}

如果你要在一个已加载的插件里动态添加平台，可以用 [`register()`](/api/adapters#register) 注册适配器描述符。卸载这个插件时，注册也会随之撤销。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/platform'
import { Schema } from '@chatluna/schema'

export const inject = ['chatluna:adapters']

export function apply(ctx: Context) {
  ctx.chatluna.adapters.register({
    id: 'local',
    platform: 'local',
    displayName: 'Local',
    entryId: 'adapter-local',
    packageName: 'chatluna-plugin-adapter-local',
    config: Schema.object({ selfId: Schema.string().default('demo') })
  })
}
```

`packageName` 要和实际安装的适配器包名一致，`entryId` 是创建配置条目时使用的基础 ID。上例把表单构型就地写了出来。实际开发时，可以让描述符和机器人共用一份构型，以免两边的默认值不同。
