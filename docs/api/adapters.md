# 平台适配器 {#adapters}

:::info 参考
ChatLuna 的聊天平台适配器基于 Satori。关于建立连接、管理机器人账号和收发消息，请参阅以下文档。

- [Satori 适配器](https://satori.chat/zh-CN/sdk/adapter.html)
- [Satori 机器人](https://satori.chat/zh-CN/sdk/bot.html)
- [Koishi 适配器](https://koishi.chat/zh-CN/api/core/adapter.html)
- [编写平台适配器](/guide/extend/adapters)
- [平台能力](/guide/extend/platform-features)
:::

ChatLuna 的 `ctx.chatluna.adapters` 管理控制台中的适配器描述符和账号配置。描述符声明平台标识、配置构型和插件包名。一个插件包可以对应多个账号条目。

**服务**　`ctx.chatluna.adapters`　**来源**　[`@chatluna/platform`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/platform/core/src/service.ts)

## ctx.chatluna.adapters.register() {#register}

注册适配器描述符。`id` 标识描述符，`platform` 是平台名，`entryId` 用于生成插件条目 ID。

**类型**

```ts twoslash
import type { AdapterDescriptor } from '@chatluna/platform'
import type { Disposable } from 'cordis'
interface ChatLunaAdapters {
// ---cut---
register(descriptor: AdapterDescriptor): Disposable
// ---cut-after---
}
```

## ctx.chatluna.adapters.list() {#list}

列出可供配置的适配器，或按 ID 取得描述符。

**类型**

```ts twoslash
import type { AdapterDescriptor } from '@chatluna/platform'
interface ChatLunaAdapters {
// ---cut---
list(): readonly AdapterDescriptor[]
descriptor(id: string): AdapterDescriptor
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/platform'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const names = ctx.chatluna.adapters.list().map(item => item.platform)
```

## ctx.chatluna.adapters.states() {#states}

`states()` 列出已配置账号的状态，`statuses()` 还包含控制台显示的信息。`bots()` 按插件条目 ID 查询机器人。一个适配器包可以对应多个账号。

**类型**

```ts twoslash
import type { AdapterState } from '@chatluna/platform'
import type { AdapterBotStatus, AdapterStatus } from '@chatluna/platform-ui'
interface ChatLunaAdapters {
// ---cut---
states(): readonly AdapterState[]
statuses(): AdapterStatus[]
bots(entryId: string): readonly AdapterBotStatus[]
// ---cut-after---
}
```

## ctx.chatluna.adapters.login {#login}

支持扫码登录的适配器可以通过 `login.start()` 发起登录。`id` 指定适配器或账号条目，`by` 记录操作者。针对同一条目再次发起登录时，上一次尝试会被取消。

```ts twoslash
import type { AdapterLoginSession } from '@chatluna/platform'
interface AdapterLogins {
// ---cut---
start(
  id: string,
  by: string,
  options?: { grantOwner?: boolean }
): Promise<AdapterLoginSession>
// ---cut-after---
}
```

`grantOwner` 默认为 `false`。如果用户选择授予扫码人所有者权限，且适配器能识别扫码人，账号连接后才会进入[授权流程](./plugin-events#adapters-before-grant-owner)。

## ctx.chatluna.adapters.enable() {#enable}

启停指定条目。`by` 记录操作者，返回变更后的状态。

**类型**

```ts twoslash
import type { AdapterState } from '@chatluna/platform'
interface ChatLunaAdapters {
// ---cut---
enable(id: string, by: string): Promise<AdapterState>
disable(id: string, by: string): Promise<AdapterState>
// ---cut-after---
}
```
