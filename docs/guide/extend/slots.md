# 扩展插槽 {#extension-slots}

WebUI 通过**插槽** (Slot) 允许插件向已有页面添加组件。页面决定组件的渲染位置，并向组件传递该位置可用的数据。

例如，可以在仪表盘上添加一个显示观测室开放状态的小组件。

## 仪表盘小组件 {#widgets}

在[客户端入口](./webui#client)中，紧接着 `ctx.slots.route()` 加上下面的代码。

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

`optional: true` 会让它出现在小组件列表中，用户可以自己决定是否把它放在仪表盘上。点击小组件标题时，`link` 会打开前面注册的观测室页面。

```tsx twoslash [client/widget.tsx]
// @filename: src/types.ts
import type {} from '@chatluna/ui-client/client'

declare module '@chatluna/ui-client/client' {
  interface States {
    'observatory.status': { open: boolean }
  }
  interface Actions {
    'observatory.setOpen'(input: { open: boolean }): void
  }
}
// @filename: client/page.tsx
// ---cut---
import { useLive, useTranslate } from '@chatluna/ui-client/client'
import type {} from '../src/types'

export function StatusWidget() {
  const t = useTranslate('observatory')
  const { data, status } = useLive('observatory.status')
  if (!data || status !== 'ready') return <p>{t('unavailable')}</p>
  return <p>{t(data.open ? 'open' : 'closed')}</p>
}
```

[重新构建并启动实例](./webui#running-the-plugin)，打开「仪表盘 → 编辑 → 添加小组件」，在「观测室」旁点击「添加」，然后点击「完成」。

![仪表盘右下角的观测室小组件显示「开放中」](/webui/dev-observatory-widget.png)

小组件和[观测室页面](./webui-data#use-live)订阅了同一份状态。在观测室页面修改开放状态后，仪表盘上的小组件也会更新。

## 注册插槽组件 {#registering}

`ctx.slots.route()` 和 `ctx.slots.widget()` 都是针对特定插槽提供的简写。更一般的写法是调用 `ctx.slots.register()`。

例如，要在插件详情页的设置表单上方显示同一个状态，可以这样写。

```ts twoslash
// @filename: widget.tsx
import type { ReactElement } from 'react'
export declare function StatusWidget(): ReactElement
// @filename: index.ts
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
import { lazySlot } from '@chatluna/ui-client/client'

// 在客户端的 apply 中注册
ctx.slots.register(
  'plugin.config',
  { id: 'observatory.status', plugin: 'chatluna-plugin-observatory', order: -1 },
  lazySlot(async () => (await import('./widget')).StatusWidget)
)
```

第一个参数指定插槽，第二个参数描述这次注册，第三个参数提供要渲染的组件。`lazySlot()` 会在插槽需要显示时加载组件。

如果想在详情页中增加独立的标签页，改用 `plugin.tab`，再提供 `label`。要让使用者在这里按群聊修改设置，可以直接[嵌入会话表单](./routing-webui#plugin-tab)。

## 插槽参数 {#slot-props}

`StatusWidget` 只读取全局状态，可以省略组件参数。如果同一个包在插件树中有多个实例，`plugin.tab` 中的组件可以通过 `entryId` 区分当前选中的实例。

```tsx twoslash
function EntryId({ entryId }: { entryId: string }) {
  return <code>{entryId}</code>
}
```

在插件页中，`entryId` 就是插件树里当前条目的 `id`。同样地，`dashboard.widget` 会传入 `size`，`routing.tab` 会传入当前规则的草稿、继承值和修改方法。这些插槽的参数类型都可以在 [`SlotMap`](/api/slots#register) 中找到。

当你停用提供这个界面的插件时，框架会移除这次注册。若组件自己订阅了浏览器事件，还要在 React 的 `useEffect` 清理函数里取消订阅。

## 聊天详情面板 {#chat-panel}

在网页聊天中整理活动通知时，我们也希望能随时查看观测室的开放状态。我们可以在[详情面板](/manual/usage/chat#details-panel)中加一个标签页，直接复用[观测室页面](./webui-data#use-live)。

先安装提供聊天插槽和组件的包。

```sh
yarn workspace chatluna-plugin-observatory add -D @chatluna/chat-ui@alpha
```

在 `client/index.ts` 中引入插槽的类型声明，然后在 `apply` 中注册标签页。

```ts twoslash
// @filename: page.tsx
import type { ReactElement } from 'react'
export declare function ObservatoryPage(): ReactElement
// @filename: index.ts
import { lazySlot } from '@chatluna/ui-client/client'
import type { Context } from 'cordis'
declare const ctx: Context
const t = ctx.locale.bind('observatory')
// ---cut---
import type {} from '@chatluna/chat-ui/client'

// 在 apply 中注册
ctx.slots.register(
  'chat.right.tab',
  { id: 'observatory', icon: 'moon', label: () => t('title') },
  lazySlot(async () => (await import('./page')).ObservatoryPage)
)
```

现在就能从详情面板里打开「观测室」了。如果经常要用到它，还可以在对话标题旁边放一个按钮。

```tsx twoslash [client/shortcut.tsx]
import { useChatPanel } from '@chatluna/chat-ui/client'
import { useTranslate } from '@chatluna/ui-client/client'
import { Button } from '@chatluna/ui-kit'

export function Shortcut() {
  const panel = useChatPanel()
//      ^?
  const t = useTranslate('observatory')
  if (!panel) return null

  return (
    <Button variant="outline" size="sm" onClick={() => panel.openSlotTab('observatory')}>
      {t('title')}
    </Button>
  )
}
```

回到 `client/index.ts`，将这个按钮注册到 `chat.header.actions`。

```ts twoslash
// @filename: shortcut.tsx
import type { ReactElement } from 'react'
export declare function Shortcut(): ReactElement
// @filename: index.ts
import type {} from '@chatluna/chat-ui/client'
import { lazySlot } from '@chatluna/ui-client/client'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.slots.register(
  'chat.header.actions',
  { id: 'observatory.open' },
  lazySlot(async () => (await import('./shortcut')).Shortcut)
)
```

[重新构建](./webui#running-the-plugin)后，打开一段已有的对话，点击标题旁边的「观测室」。[`openSlotTab()`](/api/chat-ui#panel) 接收的是标签页的 `id`。如果这个标签页已经打开了，再次点击按钮会切换到它。

![点击对话标题旁的「观测室」，详情面板中会显示开放状态和操作按钮](/webui/dev-chat-panel.png)

## 渲染聊天中的代码块 {#markdown-code}

[网页聊天](/manual/usage/chat#diagrams)会将 `mermaid` 代码块渲染为图表。我们也可以用同一个插槽，为一种新的代码块指定显示方式。

例如，让模型将观测目标写在 `targets` 代码块中，每行写一个天体。下面的组件会将这些名称显示为有序列表。

```tsx twoslash
import type {} from '@chatluna/ui-client/client'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
import type { CodeRendererProps } from '@chatluna/chat-ui/client'

function Targets({ code }: CodeRendererProps) {
  const names = code.trim().split(/\r?\n/).filter(Boolean)
  return <ol>{names.map((name, i) => <li key={i}>{name}</li>)}</ol>
}

// 在客户端的 apply 中注册
ctx.slots.register('chat.markdown.code', { key: 'targets' }, Targets)
```

`key` 对应代码块开头的语言标记，查找组件前会转成小写。组件接收代码块的正文 `code` 和语言标记 `lang`。流式回复还没有写完这个代码块时，聊天窗口会先显示源码。代码块结束后，如果有匹配的组件，就会用它替换源码预览。

## 文件操作菜单 {#file-actions}

其他插件也可以扩展 `SlotMap`。例如，文件管理器通过 `@chatluna/computer-ui/client` 声明了 `fs.entry.actions` 插槽。向这个插槽注册的组件可以同时出现在文件树的右键菜单和已打开文件的操作菜单中。

我们可以为观测笔记加上「复制 Markdown 链接」菜单项。先将 `@chatluna/computer-ui` 加入开发依赖。在[前面注册的语言文件](./webui#client)里分别加上 `copyLink: 复制 Markdown 链接` 和 `copyLink: Copy Markdown link`。

接下来，在 `client/index.ts` 的 `apply` 中注册组件。这里仍然使用上面导入的 `lazySlot`。

```ts twoslash
// @filename: file-action.tsx
import type { FileEntryActionContext } from '@chatluna/computer-ui/client'
import type { ReactElement } from 'react'
export declare function FileAction(props: FileEntryActionContext): ReactElement
// @filename: index.ts
import type {} from '@chatluna/computer-ui/client'
import { lazySlot } from '@chatluna/ui-client/client'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.slots.register(
  'fs.entry.actions',
  { id: 'observatory.file' },
  lazySlot(async () => (await import('./file-action')).FileAction)
)
```

在文件树中，用户也可以右键点击目录。假设我们只想为 Markdown 文件提供操作，就可以根据 `type` 和 `path` 决定是否显示菜单项。`surface` 表示当前打开的是哪一种菜单。

```tsx twoslash [client/file-action.tsx]
import type { FileEntryActionContext } from '@chatluna/computer-ui/client'
import { resolveIcon, useIcons, useTranslate } from '@chatluna/ui-client/client'
import { ContextMenuItem, DropdownMenuItem, copyText } from '@chatluna/ui-kit'

export function FileAction({ type, path, surface }: FileEntryActionContext) {
  const t = useTranslate('observatory')
  useIcons()
  if (type !== 'file' || !path.endsWith('.md')) return null
  const Icon = resolveIcon('link')

  const Item = surface === 'context' ? ContextMenuItem : DropdownMenuItem
  const name = path.slice(path.lastIndexOf('/') + 1)
  const label = name.replace(/[\\[\]]/g, '\\$&')
  const url = path.split('/').map(encodeURIComponent).join('/')
  const link = `[${label}](<${url}>)`
  return (
    <Item onClick={() => copyText(link)}>
      {Icon && <Icon className="size-3.5" />}
      {t('copyLink')}
    </Item>
  )
}
```

[`useIcons()`](/api/webui-client#icons) 会在图标加载完成后通知组件重新渲染。这样，菜单可以先显示文字，再显示链接图标。

![右键点击 moon.md，在文件菜单中可以看到「复制 Markdown 链接」](/webui/dev-file-action.png)

例如，选中 `notes/moon.md`，点击这个菜单项，剪贴板中就会出现 `[moon.md](<notes/moon.md>)`。将它粘贴到工作区根目录下的 `README.md` 中，就能链接到这篇笔记。逐段编码路径可以保留目录分隔符，同时避免文件名中的 `#` 被当作锚点。

这里的 `path` 相对于工作区根目录。若操作还需要读取文件，请通过 `target` 确定文件所在的环境和会话。
