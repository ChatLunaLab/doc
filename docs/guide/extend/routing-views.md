# 路由配置视图 {#routing-views}

注册[路由命名空间](./routing)时，ChatLuna 会根据 `schema` 在「对话设置」中生成表单。通过 `ui` 选项可以指定表单所在的标签页、显示顺序和适用范围。一个命名空间还可以注册多个**视图**，分别编辑其中的部分字段。

## 默认表单 {#default-form}

以下示例使用[问候插件](./routing#registering-settings)中的 `Greetings` 构型。只需在服务端声明一次命名空间。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/routing'
import { Schema } from '@chatluna/schema'
const Greetings = Schema.object({
  greeting: Schema.string().default('你好'),
  punctuation: Schema.enum(['！', '。']).default('！')
})
declare const ctx: Context
// ---cut---
ctx.chatluna.routing.define('greetings', { schema: Greetings })
```

省略 `ui.tab` 时，表单位于「对话设置 → 插件」中。控制台使用构型的根标签作为表单标题，默认顺序为 `100`。

![对话设置中由 Greetings 生成的问候表单](/webui/dev-route-form.png)

图中选中的是全局规则。保存后，问候语写入 `values.greetings.greeting`。句末标点没有单独设置，继续使用构型的默认值。

### 插件详情页 {#plugin-link}

插件的 `Config` 保存在插件树条目中，同一实例的所有会话共用这份配置。路由命名空间的值则由[场景规则](./predicates)提供。一个插件可以同时使用这两种配置，例如在 `Config` 中声明词典服务的地址，在场景规则中指定各个群使用的词典。

![插件设置页中指向「问候」表单的链接](/webui/dev-route-link.png)

上例只声明了路由命名空间，因此插件页没有 `Config` 表单。控制台根据插件包名查找可见的命名空间，在「按会话设置」中生成对应的链接。点击「问候」会打开全局规则下的问候表单。

要在插件详情页直接编辑路由配置，请参阅[嵌入会话表单](./routing-webui#plugin-tab)。

## 内置标签页 {#built-in-tabs}

设置 `ui.tab` 可以将整个表单移到已有的标签页。例如，将问候表单移到「回复」中，并将排列顺序设为 `30`。

```ts{3} twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/routing'
import { Schema } from '@chatluna/schema'
const Greetings = Schema.object({
  greeting: Schema.string().default('你好'),
  punctuation: Schema.enum(['！', '。']).default('！')
})
declare const ctx: Context
// ---cut---
ctx.chatluna.routing.define('greetings', {
  schema: Greetings,
  ui: { tab: 'rules.reply', order: 30 }
})
```

:::tip
以下示例分别演示同一个命名空间的几种配置方式。使用时请替换原来的 `define()` 调用。重复注册同名的命名空间会抛出错误。
:::

## 自定义标签页 {#tabs}

`ctx.chatluna.routing.tab()` 注册一个标签页。将多个命名空间的 `ui.tab` 设为同一个 ID，可以在该标签页中集中显示它们的表单。

```ts{2,9} twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/routing'
import { Schema } from '@chatluna/schema'
const Greetings = Schema.object({
  greeting: Schema.string().default('你好'),
  punctuation: Schema.enum(['！', '。']).default('！')
})
declare const ctx: Context
// ---cut---
ctx.chatluna.routing.tab({
  id: 'club',
  label: { zh: '社团', en: 'Club' },
  order: 55
})

ctx.chatluna.routing.define('greetings', {
  schema: Greetings,
  ui: { tab: 'club', order: 10 }
})
```

`tab()` 中的 `order` 控制标签页之间的顺序。内置的「插件」和「高级」分别为 `50` 和 `60`，因此「社团」位于两者之间。`ui.order` 只控制同一标签页中各个表单的顺序。

## 同一命名空间的多个视图 {#views}

`ctx.chatluna.routing.view()` 为已有的命名空间注册一个视图。每个视图可以使用不同的构型选取要编辑的字段。比如，在「回复」中编辑问候语，在「高级」中编辑句末标点。

```ts twoslash
import type {} from '@chatluna/routing'
import { Schema } from '@chatluna/schema'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const greeting = Schema.string().default('你好').label('问候语')
const punctuation = Schema.enum(['！', '。']).default('！').label('句末标点')

ctx.chatluna.routing.define('greetings', {
  schema: Schema.object({ greeting, punctuation }),
  ui: { hidden: true }
})

ctx.chatluna.routing.view('greetings', {
  schema: Schema.object({ greeting }).label('问候'),
  ui: { tab: 'rules.reply', viewId: 'text' }
})

ctx.chatluna.routing.view('greetings', {
  schema: Schema.object({ punctuation }).label('问候格式'),
  ui: { tab: 'rules.advanced', viewId: 'format' }
})
```

这里的 `define()` 声明完整构型，`ui.hidden` 隐藏默认表单。两个 `view()` 复用相应的字段定义。修改任意视图后，插件仍通过 `ctx.chatluna.routing.get(session, 'greetings')` 读取完整的配置。

同一标签页中的多个视图应使用不同的 `viewId`，以便控制台定位搜索结果。插件详情页的「按会话设置」仅列出可见的命名空间主声明，不会为每个视图重复生成链接。

内置的 `render` 命名空间使用了相同的方式。`format`、`delivery` 和 `progress` 三个视图位于「显示」中，`effort` 视图位于「高级」中。

### 条件显示 {#visibility}

`ui.platforms`、`ui.engines` 和 `ui.features` 可以限制表单的显示范围。例如，`ui: { platforms: ['qq'] }` 适合只在 QQ 上有意义的字段。如果不同引擎还需要不同的构型，可以在 `schema` 旁提供 `vary(engine)`，返回该引擎使用的构型。返回 `undefined` 时沿用基础构型。

这些选项控制表单的可见范围。运行时仍需根据实际的[平台能力](./platform-features)和[权限](./tool-permissions)处理请求。

## 独立页面 {#standalone-page}

将 `ui.place` 设为 `'page'`，控制台会为当前命名空间生成独立的编辑页面。

```ts{3} twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/routing'
import { Schema } from '@chatluna/schema'
const Greetings = Schema.object({
  greeting: Schema.string().default('你好'),
  punctuation: Schema.enum(['！', '。']).default('！')
})
declare const ctx: Context
// ---cut---
ctx.chatluna.routing.define('greetings', {
  schema: Greetings,
  ui: { place: 'page' }
})
```

「插件」标签页中的链接指向 `/routing/greetings`。页面包含会话选择器、配置表单和会话覆盖项。从「对话设置」进入时，页面会保留当前选择的会话。

把 `place` 改成 `'/club'`，就可以跳转到[插件自己注册的页面](./routing-webui#custom-page)。如果没有匹配的页面，控制台会回到自动生成的 `/routing/greetings`。
