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

脚手架已经声明了 React 和客户端的依赖。我们还需要服务端的类型声明，以及编写 JSX 时会用到的 React 类型。在项目根目录执行以下命令。

```sh
yarn workspace chatluna-plugin-observatory add -D @chatluna/ui-client@alpha @types/react@19 @types/react-dom@19
yarn workspace chatluna-plugin-observatory add @chatluna/ui-server@alpha
```

这里的 `@chatluna/ui-client` 使用和实例相同的预发布版本。我们先从 `@chatluna/ui-server` 引入类型，下一节还会用到它导出的权限检查函数，因此直接把它放进 `dependencies`。

## 服务端入口 {#server}

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/ui-server'

export const name = 'observatory'
export const inject = ['chatluna:webui']

export function apply(ctx: Context) {
  ctx.chatluna.webui.addEntry({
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

```ts twoslash [client/index.ts]
// @filename: page.tsx
import type { ReactElement } from 'react'
export declare function ObservatoryPage(): ReactElement
// @filename: index.ts
// ---cut---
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

这里的 `page` 接收一个加载函数。`import('./page')` 会返回一个 Promise。构建时，Vite 会把页面组件放进单独的文件，这样浏览器就可以先显示导航，在需要时再加载页面。

## 页面组件 {#page}

```tsx twoslash [client/page.tsx]
import { useTranslate } from '@chatluna/ui-client/client'

export function ObservatoryPage() {
  const t = useTranslate('observatory')
  return <main className="space-y-4 p-(--page-gutter)">
    <h1>{t('title')}</h1>
    <p>{t('closed')}</p>
  </main>
}
```

## 运行插件 {#running-the-plugin}

回到项目根目录，[构建插件](../develop/publish#building)并启动实例。

```sh
yarn build
yarn chatluna start --dir .
```

打开控制台，点击「能力」分组下的「观测室」，你会看到「已关闭」。试着切换控制台的语言，侧边栏和页面中的标题也会随之变化。

在 [ChatLuna 源码仓库](../develop/setup#source-workspace)中开发时，还可以在首次构建后运行 `yarn dev`。这时控制台会从 `source` 加载客户端入口，修改页面组件后就能直接看到效果。

## 构建产物 {#build-output}

打开 `external/observatory/dist/`。除了 `client.js` 和 `client.css` 外，`assets/` 下还有一个以 `page-` 开头的文件。它就是上面通过 `import()` 引入的页面组件。

Vite 将这些文件的相对路径写入 `dist/.vite/manifest.json`。如果只复制了 `client.js` 和 `client.css`，控制台仍能显示「观测室」这个导航项，但点击它时，浏览器请求的页面组件会返回 `404`。因此，[发布插件](../develop/publish#inspect-package)时要包含整个 `dist/` 目录。

只修改了客户端代码时，可以在项目根目录单独运行 `yarn yakumo chatluna-webui`。构建器会复用输入和产物都没有变化的构建结果。要重新构建所有客户端，使用 `--force`。

```sh
yarn yakumo chatluna-webui --force --concurrency 2
```

这里的 `2` 表示最多同时运行两个构建任务。`--concurrency` 也可以写成百分比，如 `50%`。

:::details 自定义构建
模板中的 Yakumo 任务会为依赖 `@chatluna/ui-client` 的包构建客户端。默认入口是 `client/index.ts`，使用 JSX 的组件可以放在单独的 `.tsx` 文件里。

如果需要调整 Vite 的选项，可以在插件的 `package.json` 中将 `yakumo.client` 设为相对于插件目录的配置文件路径。配置文件默认导出一个 Vite 配置对象。如果这个包只引用了客户端类型，可以将 `yakumo.client` 设为 `false`，跳过客户端构建。
:::

现在，页面总是显示「已关闭」。接下来，我们来给它加一个按钮，并让不同窗口[共享观测室的开放状态](./webui-data)。
