# 控制台服务 {#webui}

:::info 参考
`ctx.chatluna.webui` 由 [`@chatluna/ui-server`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/ui/server/src/index.ts) 提供。

- [共享状态](/guide/extend/webui-data)
- [控制台客户端](./webui-client)
- [控制台事件](./webui-events)
- [状态订阅的实现](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/ui/server/src/live.ts)
:::

WebUI 插件通过 `ctx.chatluna.webui` 提供静态入口、可订阅的状态和操作。客户端通过 [ctx.slots](./slots) 注册页面组件。

## ctx.chatluna.webui.addEntry() {#add-entry}

声明插件客户端入口文件，返回注册的入口对象。`id` 用于区分同一插件的多个入口。

**类型**

```ts twoslash
import type { ThemeDefinition } from '@chatluna/ui-client/client'
import type { Entry } from '@chatluna/ui-server'
interface ChatLunaWebUI {
// ---cut---
addEntry(files: EntryFiles, id?: string): Entry

// ---cut-start---
}
// ---cut-end---
type EntryFiles = {
  baseUrl: string
  source?: string
  bundle?: string
  theme?: ThemeDefinition
  themes?: readonly ThemeDefinition[]
}
```

**详细信息**

`baseUrl` 通常取 `import.meta.url`。`source` 和 `bundle` 都相对于这个模块所在的目录解析。开发模式使用 `source`，生产模式使用 `bundle` 及其同名样式表。插件也可以只通过 `theme` 或 `themes` 注册主题。

省略 `id` 时，服务端根据 `baseUrl`、`source` 和 `bundle` 生成一个稳定的标识。卸载插件时会自动移除入口，也可以调用返回对象的 `dispose()` 提前移除。

**参考** [指南 · 服务端入口](/guide/extend/webui#server)

## ctx.chatluna.webui.state() {#state}

注册状态数据源。`get` 读取快照，`params` 校验订阅参数，`refreshOn` 列出触发刷新的事件。

**类型**

```ts twoslash
import type { States } from '@chatluna/ui-client/client'
import type { StateOptions } from '@chatluna/ui-server'
import type { Disposable } from 'cordis'
interface ChatLunaWebUI {
// ---cut---
state<K extends keyof States>(key: K, options: StateOptions<K>): Disposable
// ---cut-after---
}
```

**选项**

- `get(params, context)` 返回当前值或一个兑现为当前值的 Promise。`params` 是通过构型校验后的订阅参数。
- `principalScoped` 默认为 `false`。设为 `true` 时，服务端会按登录身份分别计算快照，并通过 `context.user` 传入订阅者标识。共享数据源的 `context` 为 `undefined`。
- `throttle` 指定合并刷新请求的时间窗口，默认值为 `100` 毫秒。
- `hash(value)` 返回表示当前快照的字符串。前后两次的值一致时跳过推送。默认根据 JSON 序列化的结果计算。
- `diff(previous, next)` 返回本次要推送的增量。返回 `undefined` 时发送完整快照。使用增量的组件需要处理 [`delta` 标记](./webui-client#use-live)。

## ctx.chatluna.webui.refresh() {#refresh}

重新读取已订阅的状态。`match` 接收订阅时传入的原始参数，返回 `true` 时刷新这个订阅。

**类型**

```ts twoslash
import type { States } from '@chatluna/ui-client/client'
interface ChatLunaWebUI {
// ---cut---
refresh(key: keyof States, match?: (params: unknown) => boolean): void
// ---cut-after---
}
```

**示例** [只刷新指定房间的订阅](/guide/extend/webui-data#subscription-parameters)

## ctx.chatluna.webui.hasSubscribers() {#has-subscribers}

检查是否有人订阅了指定状态。例如，需要定期采样的数据可以在有订阅者时才开始收集。

```ts twoslash
import type { States } from '@chatluna/ui-client/client'
interface ChatLunaWebUI {
// ---cut---
hasSubscribers(key: keyof States): boolean
// ---cut-after---
}
```

## ctx.chatluna.webui.append() {#append}

向数组状态的所有订阅者推送新增的条目。空数组会被忽略。首次订阅和恢复连接时，服务端仍会调用 `get()`，因此应当先保存新增条目，再调用 `append()`。

:::tip 订阅范围
`append()` 只按状态名广播。如果不同参数或不同登录身份能看到的记录各不相同，请使用 [`refresh()`](#refresh) 重新读取各自的结果。
:::

```ts twoslash
import type { States } from '@chatluna/ui-client/client'
interface ChatLunaWebUI {
// ---cut---
append<K extends keyof States>(
  key: K,
  items: States[K] extends readonly (infer T)[] ? T[] : never
): void
// ---cut-after---
}
```

## ctx.chatluna.webui.action() {#action}

注册由客户端发起的操作。使用模块增强声明 `Actions` 后，`name` 决定处理函数的参数和返回类型。操作处理函数负责检查调用权限。

**类型**

```ts twoslash
import type { Actions } from '@chatluna/ui-client/client'
import type { ActionHandler, ActionOptions } from '@chatluna/ui-server'
import type { Disposable } from 'cordis'
interface ChatLunaWebUI {
// ---cut---
action<K extends keyof Actions>(
  name: K,
  options: ActionOptions,
  fn: ActionHandler<K>
): Disposable
// ---cut-after---
}
```

`options.input` 指定请求体的构型。服务端在调用 `fn(input, context)` 前完成认证和输入校验。`context.user` 是调用者在控制台中的标识。

对于修改数据的操作，客户端会在重试时沿用相同的幂等键。查询操作可以设置 `readOnly: true`，服务端会忽略这个键。处理函数返回 `undefined` 时，[HTTP 接口](./http-plugins#action)返回 `204`。

## requireActionLevel() {#require-action-level}

检查发起操作的用户是否达到指定的权限等级。该函数由 `@chatluna/ui-server` 导出。

```ts twoslash
import type { ActionContext } from '@chatluna/ui-server'
import type { Context } from 'cordis'
declare namespace Webui {
// ---cut---
function requireActionLevel(
  ctx: Context,
  action: ActionContext,
  level: number
): Promise<void>
// ---cut-after---
}
```

使用前需要注入 `permissions` 服务。调用时会以 `webui` 为平台，用 `action.user` 查询[当前等级](./permissions#level-of)。等级不足时抛出 `FORBIDDEN` 错误。

**示例** [限制修改观测室状态的权限](/guide/extend/webui-data#server)

## 控制台通知 {#notifications}

[`@chatluna/notify`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/notify/core/src/service.ts) 提供 `ctx.chatluna.notify`。例如，开放观测室后，可以从服务端向控制台发送一条通知。

```ts twoslash
import type {} from '@chatluna/notify'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.chatluna.notify.push({
  level: 'success',
  source: 'observatory',
  key: 'observatory.status',
  title: '观测室已开放',
  action: { label: '查看', to: '/observatory' }
})
```

**类型**

```ts twoslash
import type { Diagnostic, Notice, NoticeInput, NoticeSnapshot } from '@chatluna/notify'
import type { Disposable } from 'cordis'
interface ChatLunaNotify {
// ---cut---
push(input: NoticeInput): Notice
stored(): readonly Notice[]
snapshot(): Promise<NoticeSnapshot>
markRead(id?: string): number
dismiss(id: string): boolean
clear(): number
registerDiagnostic(diagnostic: Diagnostic): Disposable
// ---cut-after---
}
```

- `push()` 将通知放到列表开头。`level` 可以是 `info`、`success`、`warning` 或 `error`。再次使用相同的 `key` 时，新通知会替换旧通知。
- `stored()` 返回直接写入的通知，默认最多保留 200 条。`dismiss()` 移除指定通知。`clear()` 清空这些通知，返回移除数量。
- `registerDiagnostic()` 注册一个返回通知数组或其 Promise 的函数。每次调用 `snapshot()` 时会重新执行这些函数，将仍然存在的问题列在普通通知之前。返回结果包含 `notices` 和未读数 `unread`。
- `markRead()` 将指定通知标为已读，省略 `id` 时标记全部，返回实际修改的数量。诊断结果可以标为已读，问题解决后会从下一次快照中消失。

**参考** [`notice/changed`](./webui-events#notice-changed)
