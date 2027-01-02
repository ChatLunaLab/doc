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

**服务**　`ctx.chatluna.adapters`　**来源**　[`@chatluna/platform`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/platform/core/src/service.ts)

## ctx.chatluna.adapters.register() {#register}

在插件的生命周期内注册适配器描述符。`id` 标识描述符，`platform` 是平台名，`entryId` 用于生成插件条目 ID。要在安装后直接出现在平台列表里，可以在包清单中[声明适配器](/guide/extend/platform-features#declaration)。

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

列出可以添加的适配器，或按模板、已配置的账号取得描述符。

```ts twoslash
import type { AdapterDescriptor } from '@chatluna/platform'
interface ChatLunaAdapters {
// ---cut---
list(): readonly AdapterDescriptor[]
descriptor(ref: AdapterRef): AdapterDescriptor

// ---cut-start---
}
// ---cut-end---
type AdapterRef = { adapterId: string } | { entryId: string }
```

`adapterId` 定位添加账号时使用的模板，`entryId` 定位已保存的插件条目。条目位于引入的清单中时，需要传入包含文件前缀的完整 ID。找不到对应的描述符时，`descriptor()` 会抛出错误。

## ctx.chatluna.adapters.catalog() {#catalog}

读取当前平台目录。返回值中的 `templates` 对应「可连接平台」，`instances` 对应「账号」。一个模板可以有多个账号。

```ts twoslash
import type { AdapterBotStatus, AdaptersSnapshot } from '@chatluna/platform'
interface ChatLunaAdapters {
// ---cut---
catalog(): AdaptersSnapshot
bots(entryId: string): readonly AdapterBotStatus[]
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/platform'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const { templates, instances } = ctx.chatluna.adapters.catalog()
const scannable = templates.filter(item => item.login)
const online = instances.flatMap(item => item.bots).filter(bot => bot.status === 'online')
```

`bots()` 按条目 ID 查询运行中的机器人。每个机器人的 `sid` 由 Satori 分配，`selfId` 是平台上的账号 ID。

## ctx.chatluna.adapters.states() {#states}

取得账号的配置表单和脱敏后的配置。`states()` 只读取已配置的实例。编辑单个账号时，调用 `state({ entryId })` 即可。

```ts twoslash
import type { AdapterRef, AdapterState, AdapterStatus } from '@chatluna/platform'
import type { Schema } from '@chatluna/schema'
interface ChatLunaAdapters {
// ---cut---
status(ref: AdapterRef): AdapterStatus & { present: boolean }
state(ref: AdapterRef): Promise<AdapterState>
states(): Promise<AdapterState[]>
schema(ref: AdapterRef): Promise<Schema>
// ---cut-after---
}
```

只需要查看连接状态时，可同步调用 `status()`。`present` 表示条目已保存，`installed` 表示对应的包已安装。卸载适配器后，账号条目仍可能存在。

## ctx.chatluna.adapters.save() {#save}

创建或修改账号。用 `{ adapterId }` 添加账号时，服务会检查所属包、适配器和账号标识。修改指定条目时使用 `{ entryId }`。

```ts twoslash
import type { AdapterRef, AdapterSaveInput, AdapterState } from '@chatluna/platform'
interface ChatLunaAdapters {
// ---cut---
save(ref: AdapterRef, input: AdapterSaveInput, by: string): Promise<AdapterState>
// ---cut-after---
}
```

`input.config` 按配置构型合并到原配置上。需要删除已有字段时，用 `input.unset` 指明要删除的路径。`by` 记录操作者。

## ctx.chatluna.adapters.login {#login}

对于支持扫码的平台，调用 `await login.start({ adapterId }, by, options)` 发起登录。已有账号重新登录时，第一个参数改用 `{ entryId }`。返回值包含这次尝试的执行对象 `runner` 和初始状态 `view`。

每次扫码都有独立的 **`attemptId`**。可以在 `options.attemptId` 中指定，省略时由服务生成。查询进度、提交验证码和取消登录时，都要传入同一个 `attemptId`。这样，即使用户同时打开了同一平台的两个窗口，关闭其中一个也只会取消对应的扫码。

```ts twoslash
import type { AdapterLoginSession } from '@chatluna/platform'
interface AdapterLogins {
// ---cut---
view(attemptId: string): AdapterLoginSession | null
refresh(attemptId: string): Promise<AdapterLoginSession>
verify(attemptId: string, code: string): AdapterLoginSession
setGrantOwner(attemptId: string, grantOwner: boolean): AdapterLoginSession
cancel(attemptId: string): void
// ---cut-after---
}
```

`options.grantOwner` 默认为 `false`。如果用户选择授予扫码人所有者权限，且适配器能识别扫码人，账号连接后才会进入[授权流程](./plugin-events#adapters-before-grant-owner)。

:::tip 类型声明
`@chatluna/platform@2.0.0-alpha.5` 同时包含两份登录声明。编辑器若显示 `start(id: string, …)`，读取的是旧的 `lib/login.d.ts`。本节对应包内的 [`lib/login/index.d.ts` 的源码](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/platform/core/src/login/index.ts)。
:::

## ctx.chatluna.adapters.setEnabled() {#enable}

启停或移除账号。移除条目后返回的状态中，`present` 为 `false`。即便对应的适配器包已经卸载，也可以删除保留的账号条目。

```ts twoslash
import type { AdapterRef, AdapterState } from '@chatluna/platform'
interface ChatLunaAdapters {
// ---cut---
setEnabled(ref: AdapterRef, enabled: boolean, by: string): Promise<AdapterState>
remove(ref: AdapterRef, by: string): Promise<AdapterState>
// ---cut-after---
}
```
