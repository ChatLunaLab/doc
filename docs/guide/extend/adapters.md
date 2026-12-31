# 平台适配器 {#platform-adapters}

:::info 参考
ChatLuna 的平台适配器基于 Satori。关于机器人、平台连接和事件对象的完整接口，请参阅以下文档。

- [Satori 适配器](https://satori.chat/zh-CN/sdk/adapter.html)
- [Satori 机器人](https://satori.chat/zh-CN/sdk/bot.html)
- [Satori 会话对象](https://satori.chat/zh-CN/sdk/session.html)
:::

平台适配器将平台消息转换成 `Session`，并将回复发回原来的频道。要为现有适配器补充语音格式或成员查询等功能，请参阅[平台能力](./platform-features)。

要在用户安装插件后显示配置表单，请在包清单中[声明适配器](./platform-features#declaration)。

## 一个本地机器人 {#local-bot}

先把网络连接放到一边。下面的机器人从 `receive()` 接收私聊消息，把回复写到终端。

```ts twoslash [src/index.ts]
import { randomUUID } from 'node:crypto'
import type { Context } from 'cordis'
import type {} from '@cordisjs/logger'
import { Bot, h, type Fragment } from '@satorijs/core'
import { Schema, type InferOutput } from '@chatluna/schema'

export const Config = Schema.object({
  selfId: Schema.string().default('demo')
})

export default class LocalBot extends Bot<Context, InferOutput<typeof Config>> {
  static override name = 'adapter-local'
  static override inject = ['satori', 'std:logger']
  static Config = Config

  constructor(ctx: Context, config: InferOutput<typeof Config>) {
    super(ctx, config, 'local')
    this.user = { id: config.selfId, name: 'Local' }
    this.online()
  }

  receive(userId: string, text: string) {
    const session = this.session({
      type: 'message',
      channel: { id: userId, type: 1 },
      user: { id: userId },
      message: { id: randomUUID(), elements: [h.text(text)] }
    })
    this.dispatch(session)
  }

  override async sendMessage(channelId: string, content: Fragment) {
    const elements = h.normalize(content)
    this.ctx.std.logger.info('%s: %s', channelId, elements.join(''))
    return [randomUUID()]
  }
}
```

`super()` 的第三个参数决定了 `session.platform`。这里平台名是 `local`，机器人的账号 ID 是 `demo`。在这个例子中，机器人创建后就能收发消息，因此构造函数直接调用了 `online()`。实际适配器通常要等登录成功，取得账号资料后才能这样做。

## 接收消息 {#receiving}

在调试器中对这个机器人实例调用 `bot.receive('alice', '/hello')`，相当于 Alice 向它发送了一条私聊消息。`channel.type` 为 `1` 表示私聊。这里约定用对方的用户 ID 作为私聊频道 ID，所以回复会发往 `alice`。

收到群消息时，发言者和频道就不能共用一个 ID 了。例如，同一位 Alice 在天文社发言时，事件中的这几项可以写成这样。

```ts twoslash
const event = {
// ---cut---
channel: { id: 'observations', type: 0 },
guild: { id: 'astronomy', name: '天文社' },
user: { id: 'alice', name: 'Alice' }
// ---cut-after---
}
```

在有子频道的平台上，`guild.id` 和 `channel.id` 可以不同。接入真实事件时还要沿用平台提供的消息 ID，这样引用、撤回和历史记录才能指向同一条消息。上例每次都生成新 ID，因为每次调用都代表一条新消息。

## 发出回复 {#sending}

`h.normalize()` 将字符串、单个元素或消息片段整理成元素数组。终端用 `join('')` 就能看到内容。发送到实际平台时，要把文字、图片和提及等元素转换成平台的消息格式。

`sendMessage()` 返回已发送的消息 ID 数组。一条回复拆成三条消息时，应当按发送顺序返回三个 ID。平台拒绝发送时，让调用方收到失败原因，否则后续的编辑和撤回会尝试使用一个不存在的 ID。

ChatLuna 的网页聊天也实现了一个这样的机器人。可以对照 `packages/platform/web/src/index.ts` 中的 `sessionForConversation()` 和 `sendMessage()` 阅读。
