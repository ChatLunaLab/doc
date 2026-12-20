# 环境搭建 {#environment-setup}

开发插件时，我们需要一个能随时启动和停止的 ChatLuna 实例。最方便的做法是用项目模板创建一个本地实例，把插件放在它的 `external/` 目录里。

:::tip 前提条件

- 已安装 [Node.js](https://nodejs.org/) 24 或更高版本、Git 和 Yarn。项目自带 Yarn 4.18.1。
- 内测期间，请先[申请访问权限](https://wj.qq.com/s2/28498345/j60d/)，确认你能打开 [ChatLuna 项目模板](https://github.com/ChatLunaLab/boilerplate)。
:::

## 在实例中开发插件 {#实例外挂插件}

如果你已经按[命令行安装指南](/manual/starter/cli)创建了一个项目，可以直接进入它的根目录。否则，在终端中运行以下命令。

```sh
git clone https://github.com/ChatLunaLab/boilerplate.git my-bot
cd my-bot
yarn install
```

安装完成后，试着启动这个实例。

```sh
yarn chatluna start --dir .
```

`--dir .` 告诉启动器使用当前目录。打开终端里显示的控制台地址，用访问令牌登录。如果打算在网页里测试指令，请先跟着[快速上手](/manual/quickstart#configure-a-model)配置一个对话模型。创建网页会话时会用到它。你也可以用已经接入的机器人私聊测试。

回到终端，按 `Ctrl+C` 停止实例。后面的示例都在 `my-bot` 目录下运行，除非另有说明。

## 项目结构 {#project-structure}

在编辑器中打开 `my-bot`，可以看到以下文件和目录。

```text
my-bot/
├─ cordis.yml
├─ chatluna.yml
├─ package.json
├─ tsconfig.base.json
├─ external/
└─ vendor/
```

`cordis.yml` 负责引导启动，`chatluna.yml` 列出了这个实例要加载的插件。你在[插件设置](/manual/usage/plugin-settings)里看到的分组和条目就来自这里。

打开 `package.json`，你会看到 `workspaces` 中有一项 `external/*`。这意味着我们可以在 `external/hello/` 下放一个带有自己 `package.json` 的插件。Yarn 安装依赖时会为它建立链接，这样 ChatLuna 就能按包名找到它。

模板还在 `vendor/` 下附带了内测版本的包。安装依赖时，Yarn 会按照项目里的 `resolutions` 从这里读取相应版本。自己编写的插件放在 `external/` 下即可。

## 在源码仓库中开发 {#source-workspace}

如果你打算修改 ChatLuna 本身，例如调整指令的分发过程，可以按[从源码构建](/manual/starter/source#clone)中的步骤克隆仓库，并在仓库根目录运行以下命令。

```sh
yarn install
yarn build
yarn dev
```

源码仓库的 `packages/` 下是内核和内置服务，`plugins/` 下是可选插件。例如，`/new` 的实现就在 `plugins/chat/chat-commands/src/index.ts` 中。这里也有一个 `external/` 目录，可以用来试验自己的插件。

后面我们会用到 `yarn chatluna`。在源码仓库中，可以直接用 `node packages/cli/launcher/lib/bin.js` 调用刚构建的启动器。例如，`yarn dev` 就会用它运行 `dev` 命令。

接下来，让我们打开[配置文件](./config)，看看 ChatLuna 怎样决定要加载哪些插件。
