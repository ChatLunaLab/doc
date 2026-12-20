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
  "cordis": {
    "description": {
      "zh": "添加一条可以自定义问候语的指令。",
      "en": "Adds a command with a configurable greeting."
    }
  }
}
```

### 声明兼容的版本 {#peer-dependencies}

打开脚手架生成的 `peerDependencies`。这里的 `chatluna` 和 `cordis` 表示插件期望宿主提供哪些版本。请根据实际测试过的环境填写范围，尤其要留意内测版本号中的 `alpha` 和 `rc`。

插件市场会结合 `chatluna` 这一项、包名或 `cordis` 元数据识别 ChatLuna 插件，并根据 `cordis` 的版本范围筛选兼容版本。请保留脚手架生成的声明。只添加一个 `chatluna-plugin` 关键词还不足以声明兼容性。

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

:::details 如果只想一起分发几个插件呢？
可以用 `yarn chatluna new bundle` 创建一个扩展包。例如，在项目根目录中执行以下命令，把两个已有插件列为成员。

```sh
yarn chatluna new bundle greetings --dir . --members chatluna-plugin-hello,chatluna-plugin-goodbye
```

扩展包用 `package.json` 中的 `chatluna.bundle` 记录成员，并将 `cordis.exports["."]` 设为 `null`。它自身没有 `apply` 入口，也无需编译 `src/index.ts`。安装时，插件市场会把成员放在同一个分组中。详见[安装扩展包](/manual/usage/plugins#installing-a-pack)。
:::
