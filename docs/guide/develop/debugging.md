# 本地调试 {#local-development}

给[问候插件](./first-plugin#adding-configuration)加两条日志，一条记录插件何时加载，另一条记录指令何时执行。保留原来的 `Config` 声明，在 `inject` 中加上 `std:logger`。

```ts{1,3,6,9} twoslash
import type { Context } from 'cordis'
import type {} from 'koishi'
interface Config { greeting: string }
// ---cut---
import type {} from '@cordisjs/logger'

export const inject = ['koishi', 'std:logger']

export function apply(ctx: Context, config: Config) {
  ctx.std.logger.info('hello loaded')
  ctx.command('hello [target:string]', '打个招呼')
    .action((_, target = '世界') => {
      ctx.std.logger.info('hello called')
      return `${config.greeting}，${target}！`
    })
}
```

将 `@cordisjs/logger` 加入开发依赖，再重新编译并启动插件。即使还没有人发消息，你也能在终端里看到 `hello loaded`。接连发两次 `/hello`，就会看到两条 `hello called`。在控制台中选中插件，打开「日志」也可以看到这些记录。

## 插件入口 {#entry-point}

如果你改了 `src/index.ts`，重启后却始终看不到新日志，可以先看看 `external/hello/package.json` 中的 `exports`。

```json{5}
{
  "exports": {
    ".": {
      "types": "./lib/index.d.ts",
      "default": "./lib/index.js"
    },
    "./package.json": "./package.json"
  }
}
```

`yarn chatluna start --dir .` 会按照这里的声明加载 `lib/index.js`。编辑器里的类型提示则来自 `lib/index.d.ts`。要确认这两个文件都能生成，请在项目根目录中运行以下命令。

```sh
yarn tsc -p external/hello --emitDeclarationOnly false
```

如果只想在编辑器之外再检查一次类型，可以使用 `yarn tsc -p external/hello --noEmit`。

## 开发模式 {#development-mode}

先按 `Ctrl+C` 停止当前实例。保留上一步生成的入口文件，接着在项目根目录中运行以下命令。

::: code-group

```sh [项目模板]
yarn chatluna dev
```

```sh [源码仓库]
yarn dev
```

:::

开发模式会先解析包的入口。如果入口指向工作区中的 `lib/index.js`，并且存在对应的 `src/index.ts`，启动器就会加载这份 TypeScript 源码。重启开发实例后，你就能看到刚改过的日志。开发模式的转译过程会跳过类型检查。

### 自动重载 {#reloading}

**修改插件配置**时，打开「插件设置」，把 `greeting` 换成另一个值并保存。对上面的插件来说，你会再次看到 `hello loaded`，下一次执行指令时就会用到新值。直接编辑 `chatluna.yml` 时，`@chatluna/runtime-config` 通过 `ctx.std.fs.watch()` 监听文件变化。它的 `hotReload` 选项默认开启。如果新配置加载失败，原来的插件会继续运行。修正文件并再次保存即可。

**修改 TypeScript 源码**时，自动重载由 `@cordisjs/hmr` 负责。源码仓库的默认清单在 `dev` 分组里配置了这个插件，监听 `packages/`、`plugins/` 和 `external/`。`dev` 命令会临时启用该分组。

项目模板可能没有这个分组。此时可以直接重启 `yarn chatluna dev` 来读取新源码。

:::tip 构建 WebUI
模板通过 npm 安装已构建的控制台。要使用它，先按 `Ctrl+C` 停止开发实例，再按[第一个插件](./first-plugin#try-it)中的方式编译插件并运行 `yarn chatluna start --dir .`。如果你正在修改控制台本身，可以在[源码仓库](./setup#source-workspace)中启动开发模式。
:::

停用再启用插件时，之前注册的指令会随插件一起移除。如果你发现每次重载之后都会多出一个计时器，可以看看[如何清理副作用](../plugin/lifecycle#cleanup)。

## 在另一个实例中试用 {#linking}

假设你在 `my-bot/external/hello/` 下开发插件，还有一个同级的 `test-bot/` 项目。在原项目中编译好插件后，进入 `test-bot/`，运行以下命令。

```sh
yarn chatluna link ../my-bot/external/hello --dir .
```

`link` 会读取插件的包名，把本地依赖写入 `test-bot/package.json`，并运行包管理器。接着，在 `test-bot/chatluna.yml` 的「扩展」分组下添加[插件条目](./config#plugin-tree)，再启动这个实例。

```yaml
- id: hello
  name: chatluna-plugin-hello
```

试用结束后，从测试实例中移除该条目，再按**包名**解除链接。

```sh
yarn chatluna unlink chatluna-plugin-hello --dir .
```

链接时，两个项目都能访问原来的插件目录。要检查用户从 npm 安装时实际能拿到哪些文件，还需要[检查发布包](./publish#inspect-package)。
