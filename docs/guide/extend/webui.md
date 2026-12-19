# WebUI 扩展

构建同时包含 Node.js 服务端与浏览器客户端的双面插件，向控制台注册页面路由、界面插槽与实时状态。

## 双面插件结构

使用 `--webui` 参数创建脚手架，生成服务端 `src/` 与浏览器端 `client/` 目录：

```sh
chatluna new plugin my-panel --webui
```

生成的典型结构如下：

```text
my-panel/
  package.json
  tsconfig.json
  tsconfig.client.json
  src/index.ts            # 服务端：注册 state / action 与 WebUI 入口
  client/
    index.ts              # 客户端：注册语言包、路由与插槽
    locales/zh.yml
    locales/en.yml
```

构建时框架会把 `client/` 打包到 `dist/`（发布时 `package.json` 的 `files` 需包含 `client` 与 `dist`）。

## 服务端入口

在 `src/index.ts` 中注入 `chatluna_webui`，注册供前端订阅的 `state`、调用的 `action`，并挂载前端模块入口：

```ts
import type { Context } from 'cordis'
import { Schema } from '@chatluna/schema'
import type {} from '@chatluna/ui-server'

export const name = 'my-panel'
export const inject = ['chatluna_webui'] as const

export function apply(ctx: Context) {
  ctx.chatluna_webui.state('my_panel.status', {
    get: () => ({ ready: true })
  })

  ctx.chatluna_webui.action(
    'my_panel.ping',
    { input: Schema.object({ text: Schema.string().required() }) },
    ({ text }) => ({ echo: text })
  )

  ctx.chatluna_webui.addEntry({
    baseUrl: import.meta.url,
    source: '../client/index.ts',
    bundle: '../dist/client.js'
  })
}
```

若插件只需在「设置」页面渲染配置表单，无需编写前端 React 组件，注入 `schemas` 后调用 `ctx.schemas.section({ surface: 'settings', id: 'my-panel', schema })` 即可。

## 客户端插槽

在 `client/index.ts` 中注册多语言资源、页面路由或扩展插槽（如 `plugin.tab`、`settings`、`dashboard.widget`）：

```ts
import type { Context } from 'cordis'
import { lazyPage } from '@chatluna/ui-client/client'
import zh from './locales/zh.yml'
import en from './locales/en.yml'

export default function apply(ctx: Context) {
  ctx.locale.register('myPanel', { zh, en })
  const t = ctx.locale.bind('myPanel')

  ctx.slots.route({
    path: '/my-panel',
    page: async () => (await import('./page')).MyPanelPage,
    title: () => t('title'),
    icon: 'puzzle',
    group: 'capabilities',
    order: 40
  })

  ctx.slots.register(
    'plugin.tab',
    { id: 'my-tab', order: 20, label: () => t('tabTitle') },
    lazyPage(async () => (await import('./tab')).MyPluginTab).component
  )
}
```

## 注意事项

- 页面控件优先复用 `@chatluna/ui-kit` 与 `@chatluna/ui-schema-form/client` 的 `SchemaForm`，不要手写重复样式与表单控件。
- 浏览器端本地偏好设置统一使用 `@chatluna/ui-storage` 读写，禁止直接调用 `window.localStorage`。
- 请务必同时提供 `locales/zh.yml` 与 `locales/en.yml`，不要在组件中硬编码文案。

## 下一步

- [配置构型](../plugin/schema)
- [发布插件](../develop/publish)
- [桌面客户端架构](/architecture/desktop)
