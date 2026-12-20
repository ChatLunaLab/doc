# 发布插件 {#publishing-a-plugin}

在自己的实例上使用 `hello` 时，Yarn 会把包名链接到本地的 `external/hello/`。其他人安装插件时，拿到的则是你发布到 npm 的文件。我们可以先在本地打一个包，看看其中包含了什么。

## 包名和版本 {#name-and-version}

打开 `external/hello/package.json`，检查 `name` 和 `version`。脚手架生成的初始版本是 `0.0.0`。第一次发布时，可以把它改为 `0.1.0`。以后再发布时，每次都需要使用一个新的版本号。

`chatluna-plugin-hello` 是本指南使用的示例名。请为自己的插件选一个可用的包名。你也可以在自己的 npm 作用域下发布，例如 `@my-org/chatluna-plugin-hello`。如果修改了包名，请同时修改 `chatluna.yml` 中对应的 `name` 并重新运行 `yarn install`。

下面是包信息的一部分。`description` 用于介绍这个包，`cordis.description` 可以为插件提供不同语言的说明。

```json [package.json]
{
  "name": "@my-org/chatluna-plugin-hello",
  "version": "0.1.0",
  "description": "Adds a greeting command to ChatLuna",
  "keywords": ["chatluna-plugin"],
  "peerDependencies": {
    "chatluna": "^2.0.0-alpha.0",
    "cordis": "^4.0.0-rc.12"
  },
  "cordis": {
    "description": {
      "zh": "添加一条可以自定义问候语的指令。",
      "en": "Adds a command with a configurable greeting."
    }
  }
}
```

### 声明兼容的版本 {#peer-dependencies}

`chatluna new plugin` 和 `chatluna new bundle` 都会根据启动器的版本生成 `peerDependencies.chatluna`。例如，使用 `2.0.0-alpha.0` 版启动器时，生成的版本范围是 `^2.0.0-alpha.0`。

ChatLuna 会结合这项声明和包名或 `cordis` 元数据识别插件。插件市场还会根据 `peerDependencies.cordis` 筛选与当前实例兼容的版本。

如果你的插件运行时要调用另一个可安装插件提供的服务，请在 `peerDependencies` 中声明相应的包，并在插件入口[声明所需服务](../plugin/service#using-a-service)。前者供包管理器检查版本，后者决定什么时候可以运行插件。

## 构建插件 {#building}

以[第一个插件](./first-plugin)为例，在项目根目录运行以下命令。

```sh
yarn tsc -p external/hello --emitDeclarationOnly false
```

这个命令足以编译上面的单文件插件。拆分模块后，如果直接用 `tsc` 输出 Node.js 要加载的 ES 模块，请在相对导入中写出编译后的文件扩展名，例如 `import { greet } from './greet.js'`。

如果项目包含 YAML 翻译文件或浏览器端代码，还需要使用对应的打包工具。在 ChatLuna 源码仓库里，`yarn build` 会依次生成类型声明、打包服务端代码并构建 [WebUI](../extend/webui)。

## 检查发布包 {#inspect-package}

接下来的命令都在**插件目录**里运行。

```sh
cd external/hello
yarn pack --dry-run
```

查看输出的文件列表。对于 `hello`，至少应该能找到下面这几个文件。

```text
package.json
README.md
lib/index.js
lib/index.d.ts
```

如果构建后在硬盘上能看到 `lib/index.js`，这里却找不到它，请检查 `files` 中是否包含 `lib`，再核对 [`exports` 中声明的入口](./debugging#entry-point)。脚手架还会导出 `./package.json`，便于其他程序读取包信息。

用 `--webui` 创建的插件还会发布 `client/` 和 `dist/`。前者包含浏览器端源码，后者包含构建后的资源。可以在这个阶段检查有没有漏掉翻译文件、样式或图片。

### 在本地试装 {#installing-locally}

要试装即将发布的内容，可以在插件目录中运行以下命令，生成一个压缩包。

```sh
yarn pack --out hello.tgz
```

把 `hello.tgz` 复制到另一个测试项目的根目录，在那个目录中运行以下命令。`@file:` 前面要写上插件的完整包名。这里仍以脚手架生成的 `chatluna-plugin-hello` 为例。

```sh
yarn add chatluna-plugin-hello@file:./hello.tgz
```

用同一个包名[添加插件条目](./config#plugin-entries)，启动测试实例，再试一次 `/hello`。这样就能发现只在开发目录中存在的依赖或资源。

## 发布到 npm {#publishing-to-npm}

确认当前登录的 npm 账号有权发布这个包，回到 `external/hello/` 目录执行以下命令。

```sh
yarn npm whoami
yarn npm publish --access public
```

发布成功后，其他人就能用完整的包名安装这个版本了。内测期间，如果插件使用了模板附带的 `@chatluna/*` 包，安装它的项目也需要能解析这些依赖。

## 发布插件包 {#publishing-a-bundle}

[问候插件包](./bundles)里有四个成员。`hello` 和 `hello/goodbye` 共用一个包，所以我们只需要先发布三个 npm 包。可以先发布 `chatluna-plugin-hello` 和 `chatluna-plugin-greeter`，再发布依赖问候服务的 `chatluna-plugin-welcome`。

确认这三个包都能安装后，进入 `external/greetings/`，在 `chatluna.bundle` 中为需要限定版本的成员指定 `version`。比如，下面的声明允许使用 `0.1.0` 及同一系列后续的补丁版本。

```json
{
  "name": "chatluna-plugin-greeter",
  "optional": true,
  "version": "^0.1.0"
}
```

这里的 `version` 是成员的版本范围。`external/greetings/package.json` 顶层的 `version` 则是插件包自己的版本号。修改成员列表和默认配置后，即使各个成员的代码都没有变化，也需要给插件包发布一个新版本。

如果为成员添加了 npm 作用域，记得同步修改 `bundle` 中的名字，包括 `@my-org/chatluna-plugin-hello/goodbye` 这样的子路径。最后，在 `external/greetings/` 中运行 `yarn npm publish --access public` 发布插件包。

### 更新已有的安装 {#updating-a-bundle}

假设最初的插件包为 `hello` 设置了 `greeting: 早上好`。用户把它改为「晚上好」后，即使新版插件包把问候语改成「你好」，用户发送 `/hello 小明` 时收到的仍然是「晚上好，小明！」。

市场更新已有成员时，只会用 `config` 补充尚未设置的字段。对于嵌套对象，ChatLuna 会逐层查找缺少的字段。已经保存的 `false`、`0`、空字符串和数组都会保留。

更新时，安装窗口会选中原来已安装的成员和新版标为必装的成员。其他新增成员由用户自行勾选。

## 在插件市场中查找 {#finding-your-plugin}

ChatLuna 会定期从 npm 收录公开发布的插件。请沿用脚手架的包名格式 `chatluna-plugin-*` 或 `@my-org/chatluna-plugin-*`，并保留 `chatluna-plugin` 关键词。

收录后，打开[插件市场](/manual/usage/plugins#finding-a-plugin)，点击刷新，搜索完整包名即可。如果你只发布了带 `next` 标签的版本，市场收录的仍是 `latest` 指向的版本。
