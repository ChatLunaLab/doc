# 开发指南 {#developer-guide}

ChatLuna 通过**插件**扩展功能。例如，内置的 `@chatluna/chat-commands` 插件注册了 `/new` 等会话指令。

下面是一个完整的插件。它注册了 `/hello` 指令，收到指令时回复「你好，世界！」。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from 'koishi'

export const name = 'hello'
export const inject = ['koishi']

export function apply(ctx: Context) {
  ctx.command('hello', '打个招呼').action(() => '你好，世界！')
}
```

将鼠标悬停在示例中的 `ctx` 或 `command` 上，就能查看类型和方法签名。在触摸屏上，轻点相应的名称即可。

ChatLuna 基于 [Cordis](https://cordis.dev/) 构建。Cordis 加载插件时会调用它的 `apply` 函数，并传入一个**上下文** (Context)。这里的 `ctx.command()` 就是通过上下文访问指令系统的一种方式。

`apply` 在插件启动时执行一次，调用 `ctx.command()` 注册指令。每当用户发送 `/hello` 时，指令系统都会调用传给 `action()` 的回调，并将其返回值发送给用户。

## 开发环境 {#getting-started}

[环境搭建](./develop/setup)介绍了如何创建项目并启动本地实例。示例使用 TypeScript，假设你熟悉函数、模块和基本的类型声明。

如果已有运行中的项目，可以直接从[第一个插件](./develop/first-plugin)开始，为 `/hello` 添加参数和配置项。

## 插件依赖 {#working-together}

示例中的 `inject` 声明了 `hello` 对 `koishi` 服务的依赖。Cordis 会等到服务可用后再执行 `apply`。服务被移除或插件停用时，Cordis 会一并注销 `hello` 指令。详见[服务注入](./plugin/service)和[生命周期](./plugin/lifecycle)。

插件也可以[定义事件](./plugin/events#custom-events)，允许其他插件在发送前修改问候语。通过[配置构型](./plugin/schema)声明的选项可以直接在控制台中编辑。

## 插件分发 {#distributing-plugins}

写好一个插件后，你可以把它[发布到 npm](./develop/publish)。如果同一个包里有几个可以独立启用的功能，可以给它们[分别导出入口](./develop/entries)。需要独立发布时，可以把服务和使用它的指令[拆到不同的包中](./develop/dependencies)。

经常一起使用的插件可以组成一个[插件包](./develop/bundles)，方便用户在[插件市场](/manual/usage/plugins#installing-a-pack)中一次选好要安装的成员。

如果你正在维护早期版本的插件，可以阅读[更新已有插件](./develop/updating)，了解依赖版本、异步方法和事件返回值的变化。

## 扩展 ChatLuna {#extending-chatluna}

要给不同的群设置不同的问候语，可以将问候语注册到[路由命名空间](./extend/routing)。管理员可以在「对话设置」中为每个群指定问候语，也可以[在插件详情页中编辑](./extend/routing-webui#plugin-tab)。

- **对话开发**　了解[消息处理](./extend/messages)流程和[提示词分区](./extend/prompts)，为[执行引擎](./extend/engines)配置可用的工具，或[实现自己的运行时](./extend/agent-runtime)。
- **工具**　将一个查词函数[注册为工具](./extend/tools)，并根据传入的参数[检查权限](./extend/tool-permissions)。
- **模型**　在指令里[调用模型](./extend/models)，或[接入新的提供商](./extend/provider)。
- **聊天平台**　编写[平台适配器](./extend/adapters)，声明平台支持的[消息能力](./extend/platform-features)。
- **存储**　将数据[写入数据库](./extend/storage)，也可以[导出为临时文件](./extend/files)。
- **控制台**　[添加页面](./extend/webui)，让多个窗口[共享状态](./extend/webui-data)。

想跟着一条消息了解这些插件的调用顺序，可以阅读[消息管线](/architecture/chat-pipeline)。查找具体的服务或方法时，请参阅 [API 参考](/api/)。
