# WebUI 扩展 {#webui-extensions}

[问候插件](../develop/first-plugin)中的输入框是控制台根据 `Config` 自动生成的。如果我们想在侧边栏里加一个页面，还需要给插件添加一个客户端入口。

下面我们来写一个「观测室」页面，显示观测室是否开放。

一个包含 WebUI 的插件有两个入口。`src/index.ts` 运行在 Node.js 中，`client/index.ts` 运行在浏览器里。两边都有一个名为 `ctx` 的上下文，各自提供不同的服务。例如，服务器能访问数据库，浏览器能添加侧边栏导航。

## 创建项目 {#scaffolding}

在[开发项目](../develop/setup)的根目录中运行以下命令。

```sh
yarn chatluna new plugin observatory --webui --dir .
```

打开 `external/observatory/`，和[之前的目录](../develop/first-plugin#creating-a-plugin)比较一下。这里多了 `client/` 目录和 `tsconfig.client.json`。控制台使用 React，下面我们还会新建一个 `client/page.tsx` 来编写页面组件。

```text
observatory/
├─ src/
│  └─ index.ts
├─ client/
│  ├─ index.ts
│  ├─ page.tsx
│  └─ locales/
│     ├─ zh.yml
│     └─ en.yml
├─ package.json
├─ tsconfig.json
└─ tsconfig.client.json
```

在 `devDependencies` 中保留脚手架添加的 `@chatluna/ui-client`、`react` 和 `react-dom`，并添加 `@chatluna/ui-server` 的类型依赖。使用 JSX 时还需要安装对应的 React 类型声明。以下示例的包版本与开发实例保持一致。

## 服务端入口 {#server}

```ts [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/ui-server'

export const name = 'observatory'
export const inject = ['chatluna_webui']

export function apply(ctx: Context) {
  ctx.chatluna_webui.addEntry({
    baseUrl: import.meta.url,
    source: '../client/index.ts',
    bundle: '../dist/client.js'
  })
}
```

`source` 是开发时使用的入口，`bundle` 是构建后的入口。两条路径都从 `baseUrl` 开始解析。这里的 `import.meta.url` 指向当前模块，因此无论它位于 `src/` 还是 `lib/`，都可以用 `../client/` 找到同一份客户端代码。

## 客户端入口 {#client}

先在两个语言文件里写上页面标题和初始状态。

::: code-group

```yaml [client/locales/zh.yml]
title: 观测室
open: 开放中
closed: 已关闭
```

```yaml [client/locales/en.yml]
title: Observatory
open: Open
closed: Closed
```

:::

在浏览器中加载插件时，先注册这些文字，再用 `ctx.slots.route()` 添加页面。

```ts [client/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/ui-client/client'
import zh from './locales/zh.yml'
import en from './locales/en.yml'

export default function apply(ctx: Context) {
  ctx.locale.register('observatory', { zh, en })
  const t = ctx.locale.bind('observatory')
  ctx.slots.route({
    path: '/observatory',
    title: () => t('title'),
    group: 'capabilities',
    order: 40,
    page: async () => (await import('./page')).ObservatoryPage
  })
}
```

注意 `page` 接收的是一个函数。控制台加载时只需要知道页面的路径和标题，等用户打开页面才需要加载对应的组件。

## 页面组件 {#page}

```tsx [client/page.tsx]
import { useTranslate } from '@chatluna/ui-client/client'

export function ObservatoryPage() {
  const t = useTranslate('observatory')
  return <main className="space-y-4 p-(--page-gutter)">
    <h1>{t('title')}</h1>
    <p>{t('closed')}</p>
  </main>
}
```

在已完成[首次构建](../develop/setup#source-workspace)的 ChatLuna 源码仓库里，运行 `yarn dev`，打开控制台。在「能力」一组中应该能找到「观测室」。切换控制台语言，侧边栏和页面内的标题也会一起变化。

这个页面现在总是显示「已关闭」。要让打开同一页面的两个人看到一致的状态，我们需要[从服务端读取数据](./webui-data)。

:::details 客户端入口的构建
源码仓库的 `yarn build` 会在构建服务端后执行 WebUI 构建。它会查找依赖 `@chatluna/ui-client` 的包，默认从 `client/index.ts` 开始打包。在这种项目中，即使组件使用了 JSX，入口文件也应当保留为 `index.ts`，把组件放进单独的 `.tsx` 文件。

发布前检查 `dist/client.js` 是否存在，以及 `client` 和 `dist` 是否都包含在[发布包](../develop/publish#inspect-package)里。单独运行 `tsc` 只会编译 TypeScript。
:::
