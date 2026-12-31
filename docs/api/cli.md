# 启动器命令 {#cli}

:::info 参考
`chatluna` 是 ChatLuna 的实例启动器。有关项目初始化、插件安装和版本更新，请参阅以下章节。

- [命令行安装](/manual/starter/cli)
- [插件管理命令](./cli-plugins)
- [维护命令](./cli-maintenance)
:::

使用 `npm install -g chatluna@alpha` 安装 v2 启动器后，可以直接运行 `chatluna`。通过 Yarn 在项目中安装时，使用 `yarn chatluna`。聊天窗口中的 `/new` 等指令见[常用指令](/manual/usage/command-reference)。

## 实例选择 {#instance}

1. 指定 `--dir <path>` 时，使用该目录。
2. 省略实例名且当前目录包含 `package.json` 和根清单时，使用当前目录。
3. 其余情况使用 `~/.chatluna/instances/<name>`。省略名称时读取启动器配置中的 `default`，未设置时使用 `default` 实例。

启动器按 `cordis.yml`、`cordis.yaml`、`chatluna.yml`、`chatluna.yaml` 的顺序选择第一个存在的根清单。

## chatluna start {#start}

在监管进程下启动实例。直接运行 `chatluna` 等价于省略实例名的 `chatluna start`。

```sh
chatluna start [name] [--dir <path>] [--detach] [--perf-memory]
```

- `-d`、`--detach`　后台启动，日志写入 `~/.chatluna/logs/<name>.log`。使用 systemd 等进程管理器时以前台方式启动。
- `--perf-memory`　启用 V8 的 `--optimize-for-size` 及较紧凑的内存设置。
- `-v`、`--version`　直接执行 `chatluna --version` 查看启动器版本。

按名称启动尚不存在的受管实例时，启动器会先创建实例。使用 `--dir` 时，目标目录应已完成初始化。同一个实例通过 `.chatluna.lock` 避免重复启动。

## chatluna stop {#stop}

向目标实例的[监管进程](/architecture/supervisor#worker-exit)发送 `SIGTERM`。

```sh
chatluna stop [name] [--dir <path>]
```

## chatluna restart {#restart}

向监管进程发送 `SIGHUP`。后台实例重新启动，在交互式终端前台运行的实例停止。

```sh
chatluna restart [name] [--dir <path>]
```

## chatluna dev {#dev}

以开发模式从源码启动，支持 TypeScript 和热重载。目录默认是当前目录。开发模式关闭自动恢复和安全模式。

```sh
chatluna dev [dir]
```

## npm create chatluna {#create-project}

运行 `create-chatluna`，将模板展开到指定目录，保留开发依赖并安装项目所需的包。省略目录时使用当前目录，已有目录必须为空。

```sh
npm create chatluna@alpha -- my-bot --pm yarn --template github:ChatLunaLab/boilerplate
```

`--` 后的参数由脚手架解析。`--git` 会在目标目录初始化 Git 仓库。`--pm`、`--template`、`--packs` 的含义见下文。下载 GitHub 模板时可以使用已登录的 GitHub CLI。

## chatluna create {#create}

在 `~/.chatluna/instances/<name>/` 创建受管实例。使用 `--dir` 可以指定其他目标目录。展开模板时会移除 `devDependencies` 和 `scripts.dev`。

```sh
chatluna create <name> [--dir <path>] [--template <spec>] [--pm <manager>] [--packs <list>]
```

- `--template`　npm 包名及可选版本范围，或 `github:owner/repo#ref` 形式的模板地址。
- `--pm`　包管理器，可选 `npm`、`pnpm`、`yarn` 或 `bun`。
- `--packs`　预装的扩展包，多个名称用逗号分隔。

省略 `--template` 时，启动器会尝试下载 `@chatluna/boilerplate`，使用 `updateChannel` 指定的标签，默认为 `latest`。下载失败时，`chatluna create` 可以改用启动器内置的清单。显式指定模板时，下载失败会中止创建。

## chatluna init {#init}

为已有实例添加扩展包。`--no-install` 只更新依赖声明，安装工作由调用方完成。

```sh
chatluna init --dir . --packs coding
```

## chatluna list {#list}

列出受管实例的名称、版本、运行进程和目录。使用 `--plugins` 改为显示指定实例的包依赖和本地链接。

```sh
chatluna list
chatluna list --plugins --instance default
```

## 插件管理 {#plugins}

`add`、`remove`、`link`、`unlink` 和 `new` 的选项见[插件管理命令](./cli-plugins)。

## 维护命令 {#维护诊断}

- [同步实例模板](./cli-maintenance#migrate)
- [更新启动器和插件](./cli-maintenance#update)
- [生成诊断报告](./cli-maintenance#repair)
- [导出会话](./cli-maintenance#export)
