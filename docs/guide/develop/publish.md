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
    "chatluna": "^2.0.0-alpha.4",
    "cordis": "^4.0.0-rc.16"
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

`chatluna new plugin` 和 `chatluna new bundle` 都会根据启动器的版本生成 `peerDependencies.chatluna`。例如，使用 `2.0.0-alpha.4` 版启动器时，生成的版本范围是 `^2.0.0-alpha.4`。

ChatLuna 会结合这项声明和包名或 `cordis` 元数据识别插件。如果你声明了 `peerDependencies.cordis`，插件市场还会检查当前实例的 Cordis 版本是否在这个范围内。

Cordis 的不同候选版本之间可能有不兼容的改动。对于候选版本，匹配的版本范围的下限还必须等于当前版本。例如，实例使用 `4.0.0-rc.16` 时，`^4.0.0-rc.16` 符合要求，`^4.0.0-rc.12` 会被过滤。如果用 `||` 列出多个范围，只要其中一个满足这两个条件即可。

如果你的插件运行时要调用另一个可安装插件提供的服务，请在 `peerDependencies` 中声明相应的包，并在插件入口[声明所需服务](../plugin/service#using-a-service)。前者供包管理器检查版本，后者决定什么时候可以运行插件。

### 适配平台 {#platforms}

问候插件只使用了通用的指令接口，因此可以在不同的聊天平台上使用。如果你的插件还要调用某个平台特有的接口，可以在 `chatluna.platforms` 中列出支持的平台。

```json [package.json]
{
  "chatluna": {
    "platforms": ["qq", "telegram"]
  }
}
```

开启[只看当前可用](/manual/usage/plugins#filtering-by-platform)时，只要有一个在线的机器人使用 QQ 或 Telegram，市场就会显示这个插件。可以用 `["*"]` 明确声明支持所有平台。省略这个字段时，插件也会通过「只看当前可用」的筛选。

这项声明用于搜索和筛选。插件处理消息时，仍需根据当前平台提供的能力决定能否调用相应的接口。

### 声明提供商或适配器 {#declarations}

如果用户需要在「提供商」或「聊天平台」中配置插件，可以在 `package.json` 中声明[模型提供商](../extend/provider#declaration)或[平台适配器](../extend/platform-features#declaration)。安装后，对应页面即可列出模板。用户创建实例或添加账号时，再按填写的配置加载插件。

`chatluna.provider` 和 `chatluna.adapter` 都接受单个对象或数组。注册表按声明的 `id` 区分模板。使用包内图标或独立的表单入口时，记得将对应文件包含在发布包中。

### 发布更新日志 {#changelog}

假设我们在 `0.2.0` 中为问候指令添加了 `--formal` 选项。在插件根目录新建 `CHANGELOG.md`，以版本号作为标题。

```md [CHANGELOG.md]
## 0.2.0

新增 `--formal` 选项。输入 `/hello --formal 小明` 会收到「您好，小明！」。

## 0.1.0

添加 `/hello` 指令，支持自定义问候语。
```

市场会按版本拆分这些记录。把文件名加到 `package.json` 的 `files` 里，打包时就能一起发布。如果已经在其他地方维护了更新日志，也可以把 `chatluna.changelog` 设为包内的相对路径或指向发布页的 URL。

:::details 提供不同语言的更新说明
只需要为当前版本写一段说明时，可以直接在 `package.json` 中按语言填写 Markdown。市场会把它和当前包的 `version` 关联起来。

```json [package.json]
{
  "version": "0.2.0",
  "chatluna": {
    "changelog": {
      "zh": "问候指令新增 --formal 选项。",
      "en": "Added the --formal option to the greeting command."
    }
  }
}
```
:::

## 构建插件 {#building}

以[第一个插件](./first-plugin)为例，在项目根目录运行以下命令。

```sh
yarn tsc -p external/hello --emitDeclarationOnly false
```

这个命令足以编译上面的单文件插件。拆分模块后，如果直接用 `tsc` 输出 Node.js 要加载的 ES 模块，请在相对导入中写出编译后的文件扩展名，例如 `import { greet } from './greet.js'`。

如果插件包含 YAML 翻译文件或浏览器端代码，可以在项目根目录运行 `yarn build`。当前模板和源码仓库都通过 Yakumo 6 依次生成类型声明、打包服务端代码并构建 [WebUI](../extend/webui)。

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

用 `--webui` 创建的插件还会发布 `client/` 和 `dist/`。以[观测室插件](../extend/webui#build-output)为例，`client/` 中包含入口、页面组件和翻译文件。`dist/` 中应该能找到以下构建产物。

- `client.js` 是浏览器加载的入口，`client.css` 包含插件使用的样式。
- `assets/` 包含动态导入的页面组件和单独输出的图片等资源。
- `.vite/manifest.json` 列出了这些资源的路径。服务端通过这份清单查找插件的静态文件。

如果使用自己的发布脚本，请检查压缩包中是否包含以 `.` 开头的目录。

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

发布成功后，其他人就能用完整的包名安装这个版本了。如果插件用到了预发布版的 `@chatluna/*` 包，请在依赖中写明兼容的预发布版本。比如，[问候插件](./first-plugin#dependencies)使用的 `@chatluna/schema` 版本是 `2.0.0-alpha.4`。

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
