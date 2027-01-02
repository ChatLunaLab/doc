# 第一个插件 {#your-first-plugin}

让我们给 ChatLuna 加一条 `/hello` 指令。如果你直接发送 `/hello`，机器人就回复「你好，世界！」。如果你在后面加上一个名字，比如 `/hello 小明`，它就会向小明打招呼。

## 创建插件 {#creating-a-plugin}

进入[上一节准备好的项目](./setup#实例外挂插件)，运行以下命令。

```sh
yarn chatluna new plugin hello --dir .
```

打开 `external/hello/`，你会看到以下文件。

```text
hello/
├─ src/
│  └─ index.ts
├─ package.json
├─ tsconfig.json
└─ README.md
```

再打开 `chatluna.yml`，找到「扩展」分组。脚手架已经在这个分组的 `config` 列表末尾添加了一个[插件条目](./config#plugin-entries)。

```yaml
- id: hello
  name: chatluna-plugin-hello
```

终端里的 `created` 表示插件目录创建成功，`added to chatluna.yml` 表示找到了分组。如果你改过项目结构，只有第一行输出，请把上面的条目加到要使用的分组中。

:::details 插件分组
创建时可以传入 `--group`，指定已有顶层分组的 `id` 或 `label`。省略时，脚手架查找 `id` 为 `extensions` 或 `label` 为「扩展」的分组。

如果准备发布到自己的 npm 作用域，创建时还可以加上 `--scope my-org`。这样，插件目录仍是 `external/hello/`，包名则是 `@my-org/chatluna-plugin-hello`。
:::

## 注册一条指令 {#registering-a-command}

打开 `external/hello/src/index.ts`。生成的插件只会在启动时打印一条日志。用下面的代码替换文件内容。

```ts{7-9} twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from 'koishi'

export const name = 'hello'
export const inject = ['koishi']

export function apply(ctx: Context) {
  ctx.command('hello', '打个招呼').action(() => '你好，世界！')
}
```

`ctx.command()` 的第一个参数是指令名，第二个参数是它在帮助中显示的说明。我们把一个函数传给 `action()`，告诉 ChatLuna 收到指令时应该做什么。这个函数返回的字符串就是用户看到的回复。

你可能注意到了，`koishi` 在这里出现了两次。

- `import type {} from 'koishi'` 让 TypeScript 读到 `ctx.command()` 的类型声明。编译成 JavaScript 之后，这一行就消失了。
- `inject = ['koishi']` 告诉 Cordis，等指令服务准备好后再调用 `apply`。这是[服务注入](../plugin/service)的一种用法。

### 声明依赖 {#dependencies}

打开 `external/hello/package.json`。脚手架已经在 `peerDependencies` 中声明了 `chatluna` 和 `cordis`，这两个包由运行插件的实例提供。保留脚手架生成的版本范围。

接下来，我们要用 `@chatluna/schema` 定义配置，并引入 `koishi` 的类型声明。将脚手架生成的 `schemastery` 依赖换成 `@chatluna/schema`，再把 `koishi` 加到开发依赖里。示例用指令替换了原先的日志输出，`cordis.service.required` 也需要跟着 `inject` 一起改。

```json{3,11,15} [external/hello/package.json]
{
  "dependencies": {
    "@chatluna/schema": "2.0.0-alpha.5"
  },
  "peerDependencies": {
    "chatluna": "^2.0.0-alpha.5",
    "cordis": "^4.0.0-rc.16"
  },
  "devDependencies": {
    "cordis": "^4.0.0-rc.16",
    "koishi": "npm:@koishijs/core@4.18.11",
    "typescript": "*"
  },
  "cordis": {
    "service": { "required": ["koishi"] }
  }
}
```

`@chatluna/schema` 会在运行时被导入，因此放在 `dependencies` 中。`koishi` 只用于类型检查，放在 `devDependencies` 中即可。它的包别名可以在项目根目录的 `package.json` 中找到。

这里使用的是 `2.0.0-alpha.5` 的[项目模板](./setup#project-structure)。如果你使用的是其他版本，请在项目根目录运行 `yarn why @chatluna/schema` 查看已经安装的版本。

### 验证指令 {#try-it}

回到项目根目录，安装依赖，编译并启动实例。

```sh
yarn install
yarn tsc -p external/hello --emitDeclarationOnly false
yarn chatluna start --dir .
```

模板的 TypeScript 配置默认只输出类型声明。这里让 `tsc` 同时生成 `lib/index.js`，这样启动器就能从插件的 `package.json` 找到入口。这个简单的插件只有一个源文件，用 `tsc` 就可以完成构建。

在[聊天窗口](/manual/usage/chat)中发送 `/hello`，你应该会看到「你好，世界！」。如果你已经修改过聊天平台的指令前缀，在那个平台上测试时请使用自己的前缀。

## 指令参数 {#accepting-an-argument}

现在，把 `apply` 中的指令定义替换为下面的代码。

```ts{1,2} twoslash
import type { Context } from 'cordis'
import type {} from 'koishi'
declare const ctx: Context
// ---cut---
ctx.command('hello [target:string]', '打个招呼')
  .action((_, target = '世界') => `你好，${target}！`)
//            ^?
```

方括号表示 `target` 可以省略。`action` 的第一个参数包含本次指令调用的信息，这里暂时用不到它，所以写成 `_`。从第二个参数开始，我们就能依次拿到用户输入的参数了。

按 `Ctrl+C` 停止刚才的实例，重新执行上面的编译和启动命令。现在发送 `/hello 小明`，你会收到「你好，小明！」。如果只发送 `/hello`，`target` 就会使用默认值 `'世界'`。

## 插件配置 {#adding-configuration}

如果想把「你好」换成「早上好」，每次都要改代码就有点麻烦了。我们可以导出一个名为 `Config` 的配置构型。下面是完整的插件代码。

```ts{3,7-11,14,16} twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from 'koishi'
import { Schema, type InferOutput } from '@chatluna/schema'

export const name = 'hello'

export const Config = Schema.object({
  greeting: Schema.string().default('你好').description('问候语')
})

export type Config = InferOutput<typeof Config>
export const inject = ['koishi']

export function apply(ctx: Context, config: Config) {
  ctx.command('hello [target:string]', '打个招呼')
    .action((_, target = '世界') => `${config.greeting}，${target}！`)
}
```

`Config` 描述了插件接受哪些设置。Cordis 会先用它校验配置，补上默认值，再把结果作为第二个参数传给 `apply`。`InferOutput` 让 TypeScript 也知道 `config.greeting` 是一个字符串。

重新编译并启动实例。在控制台中打开「插件 → 插件设置」，搜索 `hello`，选中 `chatluna-plugin-hello`。将 `greeting` 改为「早上好」，点击「保存」。

![hello 插件的设置页，问候语已改成早上好](/webui/dev-hello.png)

再次发送 `/hello 小明`，插件会回复「早上好，小明！」。控制台将修改后的配置写入 `chatluna.yml` 中的 `hello` 条目。

接下来，我们可以给这条指令[添加别名和选项](./commands)，也可以先了解[如何在开发时加载源码](./debugging)。
