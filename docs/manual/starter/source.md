# 从源码构建 {#building-from-source}

如果你打算修改 ChatLuna 的内核、内置插件或桌面客户端，最方便的方式是直接在源码仓库中开发。这样，修改一个插件后，就可以在同一个项目里运行 ChatLuna 来试用它。

如果你只是想编写自己的插件，也可以在[现有的实例中开发插件](/guide/develop/setup#实例外挂插件)。

## 克隆仓库 {#clone}

内测期间，访问 [ChatLunaLab/v2](https://github.com/ChatLunaLab/v2) 需要先[申请仓库权限](https://wj.qq.com/s2/28498345/j60d/)。确保你已经安装了 Git，然后在准备存放源码的目录中运行以下命令。

```sh
git clone https://github.com/ChatLunaLab/v2.git chatluna
cd chatluna
```

这里我们将仓库克隆到了 `chatluna` 目录中。接下来的命令都在这个目录下执行。

## 安装依赖并构建 {#build}

请确保你已经安装了 [Node.js](https://nodejs.org/) 24 或更高版本，并且可以在终端中运行 `yarn`。仓库中已经包含了项目使用的 Yarn 4.18.1。

```sh
yarn install
yarn build
```

请保留仓库的 `.git/` 目录。构建控制台时会从 Git 读取提交号和日期，写入发布信息。

第一次执行 `yarn install` 时，安装脚本会将 `chatluna.template.yml` 复制为 `chatluna.yml`。如果你已经有了自己的配置，安装脚本就会跳过这一步。

ChatLuna 的内核、插件和控制台分布在不同的包中。`yarn build` 会构建这些包，包括启动器本身。因此，即使你打算使用开发模式，也需要先完成一次构建。

### 单独构建 WebUI {#webui-build}

`yarn build` 通过 Yakumo 6 依次生成类型声明、打包服务端代码并构建 WebUI。如果只修改了插件的 `client/` 目录，可以单独执行最后一步。

```sh
yarn yakumo chatluna-webui
```

构建结果会标明哪些包重新构建了 (`rebuilt`)，哪些包复用了上次的结果 (`cached`)。构建缓存保存在 `node_modules/.cache/chatluna-webui/`。要忽略缓存重新构建，可以加上 `--force`。

默认的并发数为可用 CPU 数的一半，向下取整，最少为 1。内存有限时，可以用 `--concurrency 1` 逐项构建，也可以用 `--concurrency 25%` 指定比例。

## 启动 ChatLuna {#start}

现在就可以用 `yarn start` 启动刚刚构建好的 ChatLuna 了。

```sh
yarn start
```

启动后，在浏览器中打开终端里显示的地址，默认为 `http://127.0.0.1:5028`。如果你没有设置 `CHATLUNA_TOKEN`，首次启动时终端还会显示自动生成的访问令牌。用它登录后，就可以跟着[快速上手](../quickstart)完成初始配置。

### 开发模式 {#development}

修改插件时，每次保存文件后都要重新构建再启动会很麻烦。开发模式提供了热重载，可以帮我们省去这一步。

先按 `Ctrl+C` 停止刚才启动的实例，再根据你要修改的部分，选择下面的一条命令运行。

::: code-group

```sh [服务端和 WebUI]
yarn dev
```

```sh [桌面客户端]
yarn desktop:dev
```

:::

比如，运行 `yarn dev` 后，修改并保存一个已加载的插件，开发服务器就会重新加载它。为了让你直接看到启动错误，开发模式会关闭自动恢复和安全模式。

如果想在桌面客户端里试用构建后的版本，运行 `yarn desktop:start` 即可。

## 检查改动 {#checking-your-changes}

准备提交改动时，在仓库根目录运行以下检查。如果改动涉及包之间的依赖或导出，请在运行单元测试前重新执行 `yarn build`。

```sh
yarn lint
yarn lint:repo
yarn typecheck
yarn test:unit
```

`yarn lint:repo` 通过 Yakumo 执行仓库检查。开发一个包时，可以单独运行 `yarn yakumo verify refs` 检查包依赖和 TypeScript 项目引用，或用 `yarn yakumo verify locales` 检查语言文件。完整列表见 `yarn yakumo verify --help`。

关于各个包的职责以及它们之间的关系，请参考[系统架构](/architecture/)。仓库根目录下的 `AGENTS.md` 和 `.agents/notes/` 中还记录了项目的开发约定和设计决策。
