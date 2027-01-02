# 客户端插槽 {#slots}

:::info 参考
`ctx.slots` 由 `@chatluna/ui-client/client` 提供。关于控制台页面的扩展方式，请参阅以下章节。

- [扩展插槽](/guide/extend/slots)
- [网页聊天插槽](./chat-ui#slots)
- [插槽类型](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/ui/client/client/plugins/slots.ts)
- [文件管理插槽](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/computer/ui/client/exports.ts)
- [自定义会话表单](/guide/extend/routing-webui)
:::

以下方法在客户端入口中调用，`ctx` 是浏览器端的插件上下文。

## ctx.slots.route() {#route}

注册独立页面。`path` 指定访问路径，`group` 指定侧边栏分组，`order` 决定组内顺序。`page` 在打开页面时异步加载组件。

```ts twoslash
// @filename: page.tsx
import type { ReactElement } from 'react'
export declare function ObservatoryPage(): ReactElement
// @filename: index.ts
import type {} from '@chatluna/ui-client/client'
import type { Context } from 'cordis'
declare const ctx: Context
const t = ctx.locale.bind('observatory')
// ---cut---
ctx.slots.route({
  path: '/observatory',
  title: () => t('title'),
  group: 'capabilities',
  order: 40,
  page: async () => (await import('./page')).ObservatoryPage
})
```

`route()`、`widget()` 和 `settings()` 都可以通过 `page` 异步加载组件，也可以通过 `component` 直接传入组件。每次注册只选择一种方式。

## ctx.slots.widget() {#widget}

注册仪表盘小组件。`sizes` 列出支持的尺寸。`optional: true` 允许用户在仪表盘编辑器中自行添加，`link` 指定点击标题时打开的页面。

```ts twoslash
// @filename: widget.tsx
import type { ReactElement } from 'react'
export declare function StatusWidget(): ReactElement
// @filename: index.ts
import type {} from '@chatluna/ui-client/client'
import type { Context } from 'cordis'
declare const ctx: Context
const t = ctx.locale.bind('observatory')
// ---cut---
ctx.slots.widget({
  id: 'observatory.status',
  title: () => t('title'),
  sizes: ['sm', 'md'],
  optional: true,
  link: '/observatory',
  page: async () => (await import('./widget')).StatusWidget
})
```

`size` 指定初始尺寸，默认使用 `sizes` 中的第一项。支持的尺寸有 `sm`、`md`、`lg`、`xl`、`wide` 和 `tall`。渲染时组件会收到当前的 `size`。

## ctx.slots.settings() {#settings}

添加设置区块。`title` 指定标题，`id` 用于在 URL 中定位区块。可以用 `group` 和 `groupTitle` 指定分组。建议用固定的英文标识作为 `id`，这样切换语言后仍能用同一地址打开该区块。

## ctx.slots.register() {#register}

向指定插槽注册组件。第一个参数决定后续元数据和组件参数的类型。完整映射由 `SlotMap` 声明。

```ts twoslash
// @filename: widget.tsx
import type { ReactElement } from 'react'
export declare function StatusWidget(): ReactElement
// @filename: index.ts
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
import { lazySlot } from '@chatluna/ui-client/client'

ctx.slots.register(
  'plugin.config',
  { id: 'observatory.status', plugin: 'chatluna-plugin-observatory', order: -1 },
  lazySlot(async () => (await import('./widget')).StatusWidget)
)
```

- `plugin.config` 在插件配置表单中添加组件。
- `plugin.tab` 在插件详情页添加标签页，组件通过 `entryId` 区分不同实例。
- `routing.tab` 按 ID 匹配命名空间或标签页。匹配已有命名空间时替换默认表单，使用新 ID 和 `label` 可以增加标签页。
- `chat.right.tab` 在[聊天详情面板](/guide/extend/slots#chat-panel)中添加标签页，`chat.header.actions` 在对话标题旁添加操作按钮。
- `trace.stream` 在模型流式输出期间接收 `sessionId`。`trace.input` 接收当前输入对应的 `conversationKey`、`messageIds` 和 `time`。
- `fs.viewer` 注册文件查看器。`extra.match(path, mime)` 决定支持的文件，`extra.mode` 可以是 `'text'` 或 `'raw'`。
- `fs.tab` 在文件管理器中添加侧栏标签页。`fs.entry.actions` 在文件或目录的[操作菜单](/guide/extend/slots#file-actions)中添加菜单项。

## ctx.slots.entries() {#entries}

返回当前生效的插槽条目。列表插槽会保留所有条目。按键注册的插槽中，键相同时后注册的条目优先。结果按 `order` 从小到大排列，默认值为 `100`。

```ts twoslash
import type { StoredEntry } from '@chatluna/ui-client/client'
import type { Disposable } from 'cordis'
interface SlotsService {
// ---cut---
entries(name: string): readonly StoredEntry[]
subscribe(name: string, listener: () => void): Disposable
// ---cut-after---
}
```

同一个插槽没有发生变化时，`entries()` 返回同一个数组。可以用 `subscribe()` 监听变更，并调用它返回的函数取消监听。React 组件可以直接调用 `useSlot(name)`。
