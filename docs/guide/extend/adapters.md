# 平台适配器

扩展已有 Satori 聊天平台的能力，或编写新的适配器接入 ChatLuna 消息管线。

## 接入方式选择

ChatLuna 基于 Satori 协议收发消息。优先复用现有的 Satori / Koishi 适配器，只有在目标平台完全没有可用适配器时，才需要自行继承 `Bot`：

1. **增强现有平台**：通过 `ctx.chat.platform(names, plugin)`、`satori/capabilities` 与 `satori/normalize-request` 补充平台特有的富消息解析与能力声明。
2. **接入新平台**：实现 `@satorijs/core` 的 `Bot` / `Adapter`，并向 `ctx.chatluna_adapters.register()` 注册控制台配置描述符。

## 增强现有平台

参考内置平台插件（如 `@chatluna/telegram`）的模式，仅在目标平台上线时挂载增强逻辑：

```ts
import type { Context } from 'cordis'
import type {} from '@chatluna/chat'
import type {} from '@chatluna/satori'

export const name = 'my-platform-extras'
export const inject = ['chat'] as const

export function apply(ctx: Context) {
  ctx.on('satori/capabilities', ({ target }, caps) => {
    if (target.platform !== 'telegram') return
    caps.voice = (el) =>
      el.attrs['voice'] === true || el.attrs['voice'] === 'true' ? { format: 'ogg' } : undefined
  })

  ctx.chat.platform('telegram', (subCtx) => {
    subCtx.logger.info('telegram platform extension mounted')
  })
}
```

## 自定义适配器

自行对接新平台时，继承 `@satorijs/core` 的 `Bot` 并实现登录上线（`this.online()`）、会话分发（`this.dispatch(session)`）与消息发送（`sendMessage`）：

```ts
import type { Context } from 'cordis'
import { Bot, type Fragment } from '@satorijs/core'
import { Schema } from '@chatluna/schema'

export interface MyAdapterConfig {
  selfId: string
  token: string
}

export class MyBot extends Bot<Context, MyAdapterConfig> {
  static override name = 'adapter-myplatform'
  static inject = ['satori'] as const

  static Config = Schema.object({
    selfId: Schema.string().required().label('机器人 ID'),
    token: Schema.string().role('secret').required().label('访问令牌')
  })

  constructor(ctx: Context, config: MyAdapterConfig) {
    super(ctx, config, 'myplatform')
    this.user = { id: config.selfId, name: 'ChatLuna' }
    this.online()
  }

  override async sendMessage(channelId: string, content: Fragment): Promise<string[]> {
    const messageId = await postToPlatform(this.config.token, channelId, content)
    return [messageId]
  }
}

async function postToPlatform(_token: string, _channelId: string, _content: Fragment): Promise<string> {
  return 'msg-1'
}
```

接收到外部平台推送的消息时，构造会话并交给管线处理：

```ts
const session = this.session({
  type: 'message',
  channel: { id: channelId, type: 0 },
  user: { id: userId, name: userName },
  message: { id: messageId, elements }
})
session.content = text
this.dispatch(session)
```

## 注册控制台描述符

为了让自定义适配器出现在控制台「聊天平台」的配置列表中，依赖 `chatluna_adapters` 服务并注册 `AdapterDescriptor`：

```ts
import type { Context } from 'cordis'
import '@chatluna/platform'

export const inject = ['chatluna_adapters'] as const

export function apply(ctx: Context) {
  ctx.chatluna_adapters.register({
    id: 'myplatform',
    displayName: 'MyPlatform',
    platform: 'myplatform',
    packageName: 'chatluna-plugin-adapter-myplatform',
    entryId: 'adapter-myplatform',
    config: MyBot.Config
  })
}
```

## 注意事项

- 所有平台密钥与令牌字段必须标记 `.role('secret')`，以便凭据服务脱敏和加密保存。
- 平台能力声明（编辑、撤回、引用、语音等）必须与实际接口一致；不要用「撤回后重发」伪造编辑能力，否则会破坏流式输出与消息顺序。
- 遇到高并发消息或断线重连，注意在适配器内部去重同一事件 ID，防止重复触发 `this.dispatch(session)`。

## 下一步

- [消息管线](/architecture/chat-pipeline)
- [事件系统](../plugin/events)
- [配置文件](../develop/config)
