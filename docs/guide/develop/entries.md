# 多入口插件 {#multiple-entries}

一个 npm 包可以导出多个插件。比如，`@chatluna/session-reference` 提供了访问其他会话的服务，`@chatluna/session-reference/tool` 则把这个服务提供给模型作为工具使用。安装一次就能得到两个入口，你可以在实例中分别启用它们。

## 添加一个入口 {#adding-an-entry}

在[第一个插件](./first-plugin#adding-configuration)中，我们把 `/hello` 指令写在了 `src/index.ts` 里。现在我们想再加一条 `/goodbye` 指令，并允许用户单独停用它。

在 `external/hello/src/` 下新建一个 `goodbye.ts` 文件。

```ts twoslash [src/goodbye.ts]
import type { Context } from 'cordis'
import type {} from 'koishi'

export const name = 'goodbye'
export const inject = ['koishi']

export function apply(ctx: Context) {
  ctx.command('goodbye [target:string]', '道别')
    .action((_, target = '世界') => '再见，' + target + '！')
}
```

和 `index.ts` 一样，`goodbye.ts` 本身就是一个完整的插件。它有自己的 `inject` 和 `apply`，也可以导出自己的[配置构型](../plugin/schema)。

打开 `external/hello/package.json`，在 `exports` 中加上高亮的部分。

```json{7-10} [package.json]
{
  "exports": {
    ".": {
      "types": "./lib/index.d.ts",
      "default": "./lib/index.js"
    },
    "./goodbye": {
      "types": "./lib/goodbye.d.ts",
      "default": "./lib/goodbye.js"
    },
    "./package.json": "./package.json"
  }
}
```

`.` 对应包名本身，即 `chatluna-plugin-hello`。`./goodbye` 则对应 `chatluna-plugin-hello/goodbye`。这里的 `./goodbye` 称为**子路径**，它决定了其他模块可以用什么名字导入这个文件。

## 分别加载两个插件 {#loading-entries}

回到项目根目录，重新编译 `hello`。

```sh
yarn tsc -p external/hello --emitDeclarationOnly false
```

打开 `chatluna.yml`，在原来的 `hello` 条目旁添加第二个条目。

```yaml{5-6} [chatluna.yml]
- id: hello
  name: chatluna-plugin-hello
  config:
    greeting: 早上好
- id: goodbye
  name: chatluna-plugin-hello/goodbye
```

运行 `yarn chatluna start --dir .`。现在，两条指令都可以使用了。

```text
/hello 小明
早上好，小明！

/goodbye 小明
再见，小明！
```

试着在[插件设置](/manual/usage/plugin-settings)中停用 `goodbye`，再发送一次 `/hello 小明`。你仍然会收到「早上好，小明！」。两个条目各自管理自己的配置和生命周期。

如果两条指令总是一起启用，在原来的 `apply` 中注册它们就足够了。你也可以用 [`ctx.use()`](../plugin/lifecycle#child-plugins) 在父插件中加载子插件。父插件停用时，子插件也会一并卸载。

## 发布多个入口 {#publishing-entries}

两个入口共用 `package.json` 里的版本号。运行 [`yarn pack --dry-run`](./publish#inspect-package) 时，你应该能看到 `lib/index.js` 和 `lib/goodbye.js` 以及各自的类型声明文件。发布后，只要安装 `chatluna-plugin-hello`，就可以在配置中使用上面的两个名字。

如果你希望用户能单独安装其中一个插件，或者需要单独给它发布新版本，可以[把插件拆成多个包](./dependencies)。
