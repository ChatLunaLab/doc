# 扩展插槽 {#extension-slots}

WebUI 通过**插槽** (Slot) 允许插件向已有页面添加组件。页面决定组件的渲染位置，并向组件传递该位置可用的数据。

例如，可以在仪表盘上添加一个显示观测室开放状态的小组件。

## 仪表盘小组件 {#widgets}

在[客户端入口](./webui#client)中，紧接着 `ctx.slots.route()` 加上下面的代码。

```ts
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

```tsx [client/widget.tsx]
import { useLive, useTranslate } from '@chatluna/ui-client/client'
import type {} from '../src/types'

export function StatusWidget() {
  const t = useTranslate('observatory')
  const { data, status } = useLive('observatory.status')
  if (!data || status !== 'ready') return <p>{t('unavailable')}</p>
  return <p>{t(data.open ? 'open' : 'closed')}</p>
}
```

重新加载插件，打开「仪表盘 → 编辑 → 添加小组件」，在「观测室」旁点击「添加」，然后点击「完成」。

![仪表盘右下角的观测室小组件显示「开放中」](/webui/dev-observatory-widget.png)

小组件和[观测室页面](./webui-data#use-live)订阅了同一份状态。在观测室页面修改开放状态后，仪表盘上的小组件也会更新。

## 注册插槽组件 {#registering}

`ctx.slots.route()` 和 `ctx.slots.widget()` 都是针对特定插槽提供的简写。更一般的写法是调用 `ctx.slots.register()`。

例如，要在插件详情页的设置表单上方显示同一个状态，可以这样写。

```ts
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

```tsx
function EntryId({ entryId }: { entryId: string }) {
  return <code>{entryId}</code>
}
```

在插件页中，`entryId` 就是插件树里当前条目的 `id`。同样地，`dashboard.widget` 会传入 `size`，`routing.tab` 会传入当前规则的草稿、继承值和修改方法。具体类型在 `@chatluna/ui-client/client` 导出的 `SlotMap` 中声明。

当你停用提供这个界面的插件时，框架会移除这次注册。若组件自己订阅了浏览器事件，还要在 React 的 `useEffect` 清理函数里取消订阅。
