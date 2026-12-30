# 自定义会话表单 {#custom-conversation-settings}

`@chatluna/routing-ui/client` 提供会话配置组件和 React Hooks。内置的[路由配置视图](./routing-views)适用于常规表单。需要在插件详情页切换会话、预览继承值或自定义字段交互时，可以直接复用这些组件。

## 插件详情页 {#plugin-tab}

以下示例在[问候插件](./routing#registering-settings)的详情页中注册「问候」标签页。用户可以在同一页面切换会话、编辑配置和查看各条规则的覆盖项。

![插件详情中的问候标签页，包含切换会话、问候语、句末标点和会话覆盖项](/webui/dev-route-embedded.png)

保留问候插件中注册命名空间和指令的代码。在 `inject` 中加上 `chatluna:webui`，并在 `apply` 中按[服务端入口](./webui#server)的示例调用 `ctx.chatluna.webui.addEntry()`。

在客户端添加 `@chatluna/routing-ui` 依赖。`ConversationSettings` 提供会话选择器、表单和保存操作。通过 `ns` 指定要编辑的命名空间。

```tsx twoslash [client/editor.tsx]
import { ConversationSettings } from '@chatluna/routing-ui/client'

export function GreetingsEditor() {
  return <ConversationSettings ns="greetings" />
}
```

在[客户端入口](./webui#client)注册 `plugin.tab` 插槽。下面的例子使用 `client/locales/zh.yml` 中的 `title: 问候` 和 `client/locales/en.yml` 中的 `title: Greetings`。

```ts twoslash [client/index.ts]
// @filename: editor.tsx
import type { ReactElement } from 'react'
export declare function GreetingsEditor(): ReactElement
// @filename: index.ts
// ---cut---
import type { Context } from 'cordis'
import { lazySlot } from '@chatluna/ui-client/client'
import zh from './locales/zh.yml'
import en from './locales/en.yml'

export default function apply(ctx: Context) {
  ctx.locale.register('greetings', { zh, en })
  const t = ctx.locale.bind('greetings')
  ctx.slots.register(
    'plugin.tab',
    { id: 'greetings', plugin: 'chatluna-plugin-hello', label: () => t('title') },
    lazySlot(async () => (await import('./editor')).GreetingsEditor)
  )
}
```

`plugin` 指定插件树中实际加载的包名。省略它时，所有插件的详情页都会显示这个标签页。同一个包有多个实例时，`plugin.tab` 可以通过 `entryId` 区分实例。`ns` 决定编辑哪个路由命名空间。

会话选择器旁的「保存」将改动写入当前规则。对全局问候语的修改也会出现在「对话设置 → 插件」中。插件页顶部的「保存」只负责当前插件条目的 `Config`。

### 嵌入默认设置页 {#plugin-config}

使用 `plugin.config` 可以把编辑器放入已有的「设置」标签页。`order` 小于零时，区块排在插件配置表单之前。

```ts twoslash
// @filename: editor.tsx
import type { ReactElement } from 'react'
export declare function GreetingsEditor(): ReactElement
// @filename: index.ts
import { lazySlot } from '@chatluna/ui-client/client'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.slots.register(
  'plugin.config',
  { id: 'greetings', plugin: 'chatluna-plugin-hello', order: -1 },
  lazySlot(async () => (await import('./editor')).GreetingsEditor)
)
```

## 独立配置页 {#custom-page}

同一个组件也可以作为页面。将服务端声明中的 `ui.place` 设为 `'/club'`，并在客户端入口中注册这个路径。

```ts twoslash
// @filename: editor.tsx
import type { ReactElement } from 'react'
export declare function GreetingsEditor(): ReactElement
// @filename: index.ts
import type {} from '@chatluna/ui-client/client'
import type { Context } from 'cordis'
declare const ctx: Context
const t = ctx.locale.bind('greetings')
// ---cut---
ctx.slots.route({
  path: '/club',
  title: () => t('title'),
  group: 'config',
  page: async () => (await import('./editor')).GreetingsEditor
})
```

### 读取会话配置 {#use-conversation-settings}

已有页面可以通过 `useConversationSettings()` 访问配置草稿、继承值和保存状态。以下 Hook 返回当前会话的问候语预览。

```ts twoslash
import { useConversationParam, useConversationSettings } from '@chatluna/routing-ui/client'

export function useGreetingPreview() {
  const [conversation] = useConversationParam()
  const settings = useConversationSettings('greetings', conversation)
  if (settings.status !== 'ready') return undefined
  const greeting = settings.value['greeting'] ?? settings.inherited['greeting']
  return typeof greeting === 'string' ? greeting : undefined
}
```

`value` 是这条规则自己填过的值，`inherited` 是从下层规则继承的值。将两者合并后全部写回会让原本继承的设置也变成当前规则的覆盖项。编辑时应该只修改 `value`，例如 `settings.set({ ...settings.value, greeting: '晚上好' })`，再由用户点击保存时调用 `settings.save()`。

`status` 为 `ready` 时，可以将 `settings.form` 传给 `SchemaForm`。`loading` 表示还在加载，`excluded` 表示当前会话不适用这份设置，`unavailable` 则表示暂时无法取得表单。需要列出其他规则时，可以单独使用 `ConversationOverrides`。

## 自定义配置区块 {#routing-slot}

`routing.tab` 插槽可以替换「对话设置」中的默认表单。例如，内置工具插件为 `chat.tools` 注册了专用组件，用于同时显示工具和对应的权限选项。

保留[默认表单声明](./routing-views#default-form)，在客户端入口中为 `greetings` 注册一个带快捷操作的编辑器。

```ts twoslash
// @filename: shortcut.tsx
import type { ReactElement } from 'react'
export declare function GreetingShortcut(): ReactElement
// @filename: index.ts
import type {} from '@chatluna/routing-ui/client'
import { lazySlot } from '@chatluna/ui-client/client'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.slots.register(
  'routing.tab',
  { id: 'greetings' },
  lazySlot(async () => (await import('./shortcut')).GreetingShortcut)
)
```

当 `id` 对应一个命名空间时，组件会取代这个区块原来的自动表单。如果要保留原来的字段，可以在组件中再渲染一次 `SchemaForm`。

```tsx twoslash [client/shortcut.tsx]
import { type RoutingTabOwner, useTranslate } from '@chatluna/ui-client/client'
import { Button } from '@chatluna/ui-kit'
import { SchemaForm } from '@chatluna/ui-schema-form/client'
import { isPlainObject } from '@chatluna/utils/object'

export function GreetingShortcut(owner: RoutingTabOwner) {
  const t = useTranslate('greetings')
  const schema = owner.schemaOf('greetings')
  if (!schema) return null
  const draft = owner.valueOf('greetings')
  const value = isPlainObject(draft) ? draft : {}
  return <>
    <Button onClick={() => owner.onChange('greetings', { ...value, greeting: '晚上好' })}>
      {t('evening')}
    </Button>
    <SchemaForm
      schema={schema}
      formId="routing:greetings"
      value={value}
      initial={owner.initialOf('greetings') ?? {}}
      fallback={owner.inheritedOf('greetings') ?? {}}
      fallbackLabel={owner.inheritedLabel}
      onChange={next => owner.onChange('greetings', next)}
      validation={owner.validation}
      locale={owner.locale}
    />
  </>
}
```

给两个语言文件分别加上 `evening: 使用晚间问候` 和 `evening: Use evening greeting`。点击按钮只会改动当前草稿。你还可以继续修改标点，最后一起点击「对话设置」的「保存」。

## 从客户端添加标签页 {#client-tab}

使用尚未被命名空间或标签页占用的 `id`，可以从客户端添加一个独立标签页。`label` 提供标签页标题。

```ts{3} twoslash
// @filename: shortcut.tsx
import type { ReactElement } from 'react'
export declare function GreetingShortcut(): ReactElement
// @filename: index.ts
import type {} from '@chatluna/routing-ui/client'
import { lazySlot } from '@chatluna/ui-client/client'
import type { Context } from 'cordis'
declare const ctx: Context
const t = ctx.locale.bind('greetings')
// ---cut---
ctx.slots.register(
  'routing.tab',
  { id: 'evening', label: () => t('title'), order: 55 },
  lazySlot(async () => (await import('./shortcut')).GreetingShortcut)
)
```

控制台会同时显示新增的「问候」标签页和「插件」下的默认表单。

![客户端添加的「问候」标签页，点击「使用晚间问候」后，问候语一栏显示尚未保存的改动](/webui/dev-route-tab.png)

点击「使用晚间问候」后，`owner.onChange()` 将新值写入 `greetings` 的草稿。切换到「插件」标签页时，默认表单会读取同一份草稿。点击「保存」后，改动才会写入场景规则。

如果 `id` 和[服务端声明的标签页](./routing-views#tabs)相同，组件会替换那个标签页的内嵌内容。通过 `place` 链接到独立页面的设置仍然保留各自的入口。
