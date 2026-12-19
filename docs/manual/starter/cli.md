# 命令行（CLI）

命令行启动器 `chatluna` 用于在本机或服务器上直接运行和管理多个独立实例。它内置守护进程（Supervisor），提供崩溃自动恢复、配置快照回滚、安全模式降级、带验证的更新和脱敏故障报告。

## 环境要求

- **Node.js 24** 及以上版本（推荐 **Node.js 26 LTS**）
- **Git** 与 **Yarn 4**（内测模板仓库自带固定版本的 Yarn `4.18.1`，直接执行 `yarn` 即可）

## 内测安装

封闭内测期间，`npm i -g chatluna` 与 `npm create chatluna` 尚未发布至 npm 公开源。请先通过[内测报名问卷](https://wj.qq.com/s2/28498345/j60d/)获取仓库访问权限，再使用官方模板仓库 `ChatLunaLab/boilerplate` 启动：

```sh
git clone https://github.com/ChatLunaLab/boilerplate.git my-bot
cd my-bot
yarn install
yarn chatluna start --dir .
```

启动后，终端会打印访问地址（默认 `http://127.0.0.1:5028`）和首次生成的访问令牌。

::: details 公测后开放的全局安装命令
公测发布至 npm 后，可直接全局安装启动器或在当前目录初始化新项目：

::: code-group

```sh [全局安装（npm）]
npm i -g chatluna
chatluna
```

```sh [全局安装（pnpm）]
pnpm add -g chatluna
chatluna
```

```sh [项目脚手架]
npm create chatluna my-bot
```

:::

不带子命令直接执行 `chatluna` 等同于 `chatluna start`；如果 `~/.chatluna/instances/` 下还没有默认实例，会自动创建并启动。
:::

## 守护进程

使用 `chatluna start` 启动时，前台进程是轻量守护进程（Supervisor），真正运行 ChatLuna 的工作进程作为子进程受其监管。工作进程持续上报心跳；当启动失败、进程崩溃或心跳超时无响应时，守护进程按以下流程自动处置：

```mermaid
flowchart TD
    S["启动工作进程"] --> H{"就绪并正常响应心跳？"}
    H -- "是" --> R["持续运行并监控心跳"]
    R -- "崩溃或无响应" --> B["指数退避重启<br/>（默认最多 3 次）"]
    H -- "启动失败 / 超时" --> B
    B --> B2{"重试预算耗尽？"}
    B2 -- "否" --> S
    B2 -- "是" --> K{"存在健康配置快照？"}
    K -- "是" --> Roll["恢复最近一次健康配置快照"]
    Roll --> S2{"恢复后能否正常启动？"}
    S2 -- "是" --> R
    S2 -- "否" --> Safe["进入安全模式（Safe Mode）<br/>仅加载诊断模块与平台适配器"]
    K -- "否" --> Safe
    Safe --> Rep["查看故障原因或执行 chatluna repair"]
```

- **正常运维**：运行稳定后，重试计数会自动清零。
- **后台与系统服务**：`-d` / `--detach` 仅把进程转入后台并将日志写入 `~/.chatluna/logs/<名称>.log`，不会注册系统开机自启。

::: warning 配合 systemd / launchd 运行时请保持前台
在 Linux `systemd` 或 macOS `launchd` 服务配置中，请直接前台执行 `chatluna start`（**不要**加 `-d` / `--detach`），让系统服务管理器直接托管守护进程，避免双层后台化导致进程状态误判或重启循环。
:::

## 安全更新

`chatluna update` 支持同时或分别更新启动器与实例插件：

```sh
# 预览将要更新的包版本，不执行写入
chatluna update --dry-run

# 仅更新当前实例的插件依赖
chatluna update --plugins

# 仅更新全局启动器（公测后适用）
chatluna update --self

# 固定升级到指定版本
chatluna update --plugins --to @chatluna/tool-fs@2.1.0
```

更新插件时，启动器会先对 `package.json` 及包管理器锁文件创建快照，安装依赖后启动候选进程，并在 **60 秒** 健康检查窗口内验证实例是否就绪。若候选进程启动失败或超时，系统会自动还原快照并回退依赖，确保原实例可继续运行。

## 故障报告

实例无法启动或出现异常时，可使用内置维护命令收集诊断信息并尝试恢复：

- **生成脱敏故障报告**：`chatluna report [name]` 汇总环境信息、依赖版本、守护进程启动时间线、脱敏配置与错误日志。所有密钥、API Key、访问令牌及 `$credential` 引用均会自动替换为 `[secret]`，可直接附在 GitHub Issue 中提交。
- **引导修复**：`chatluna repair [name]` 先生成故障报告并备份配置与依赖快照；如果本机已安装本地编程 Agent CLI（按顺序检测 `codex`、`claude`、`opencode`、`pi`），会在你确认后调用其执行一次受控修复，并在修改完成后自动重新验证实例能否正常启动。

## 常用命令一览

| 命令 | 说明 |
| :--- | :--- |
| `chatluna start [name]` | 启动指定实例（支持 `--dir <路径>`、`-d` 后台运行）。 |
| `chatluna stop [name]` / `restart [name]` | 停止或重启运行中的实例。 |
| `chatluna list` | 列出 `~/.chatluna/instances/` 下的所有托管实例及状态。 |
| `chatluna create <name>` | 创建新实例，支持 `--pm`、`--template`、`--packs`。 |
| `chatluna dev [dir]` | 开发模式启动，支持 TypeScript 热重载（不启用崩溃恢复）。 |
| `chatluna add <pkg>` / `remove <pkg>` | 为实例安装或卸载插件包。 |
| `chatluna link <path>` / `unlink <pkg>` | 将本地插件目录链接到实例进行调试。 |
| `chatluna update [name]` | 带快照、60 秒健康校验与自动回滚的更新。 |
| `chatluna repair [name]` / `report [name]` | 生成脱敏故障报告或执行受控修复。 |
| `chatluna export <id>` | 导出指定会话日志。 |

完整参数与环境变量见 [CLI 参考](/api/cli) 与 [排错](/manual/ops/troubleshooting#命令行诊断)。

## 数据目录

- `~/.chatluna/config.yml`：启动器全局配置（默认实例、包源地址、更新通道等）。
- `~/.chatluna/instances/`：托管实例目录，与桌面客户端共用。
- `~/.chatluna/logs/`：后台运行日志目录。
- 可通过环境变量 `CHATLUNA_HOME` 修改上述根目录路径。

## 下一步

- [快速上手](../quickstart)：完成 4 步初始化向导并发送第一条消息。
- [排错](/manual/ops/troubleshooting#命令行诊断)：深入了解安全模式、快照恢复与排错流程。
- [CLI 参考](/api/cli)：查阅全部子命令参数与环境变量。
