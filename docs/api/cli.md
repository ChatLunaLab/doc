# 命令行

来源包：全局启动器 `chatluna`（`packages/cli/launcher`）、实例内命令行 `@chatluna/cli`（`packages/cli/core`）与脚手架创建器 `create-chatluna`（`packages/cli/create`）。实际参数以 `chatluna --help` 输出为准。

## 实例解析顺序

接受实例参数的命令按以下优先级确定目标目录：

1. **`--dir <path>`**：直接使用指定目录。
2. **当前工作目录**：未传入实例名，且当前目录同时存在 `package.json` 与受支持的根清单时，使用当前目录。
3. **受管实例**：按命令行传入的实例名，或 `~/.chatluna/config.yml` 中的 `default`（未设置时默认为 `default`），定位到 `~/.chatluna/instances/<name>`。

`CHATLUNA_HOME` 可覆盖启动器根目录（默认 `~/.chatluna`）。目标目录内依次查找 `cordis.yml`、`cordis.yaml`、`chatluna.yml`、`chatluna.yaml`，取第一个存在的文件作为根清单。

## 生命周期命令

| 命令 | 说明 | 关键参数 |
| :--- | :--- | :--- |
| `chatluna` | 等同于 `chatluna start` 启动默认实例 | `-v, --version`、`--dir <path>`、`-d, --detach`、`--perf-memory` |
| `chatluna start [name]` | 在 supervisor 监管下启动实例 | `--dir <path>`、`-d, --detach`、`--perf-memory` |
| `chatluna stop [name]` | 向运行中的 supervisor 发送 `SIGTERM` 停止实例 | `--dir <path>` |
| `chatluna restart [name]` | 向运行中的 supervisor 发送 `SIGHUP`（后台实例重启，前台 TTY 停止） | `--dir <path>` |
| `chatluna dev [dir]` | 开发模式启动（`oxc-node` + `unyaml` + HMR，关闭恢复与安全模式） | `[dir]`（默认 `.`） |

参数说明：

- **`-d, --detach`**：以后台守护方式运行 supervisor，日志输出至 `~/.chatluna/logs/<name>.log`，自动禁用浏览器打开。不会注册系统开机自启；在 `systemd` / `launchd` 中托管时不要使用此参数。
- **`--perf-memory`**：在任意内存规格的机器上启用 V8 `--optimize-for-size` 与紧凑堆上限（< 1.5 GB 机器默认 256 MB，< 3 GB 默认 384 MB）。
- 启动受管实例时若目标尚不存在会自动创建；但 `--dir` 指向未初始化目录时不会自动创建。
- 同一实例目录通过 `.chatluna.lock` 互斥锁保护，防止 CLI 与桌面端重复启动。

## 实例管理

| 命令 | 说明 | 关键参数 |
| :--- | :--- | :--- |
| `chatluna create <name>` | 在 `~/.chatluna/instances/<name>` 创建受管实例 | `--template <spec>`、`--pm <npm\|pnpm\|yarn\|bun>`、`--dir <path>`、`--packs <list>` |
| `chatluna init` | 在启动前为已有实例应用额外扩展包（如 `coding`） | `--packs <list>`、`--no-install`、`--instance <name>`、`--dir <path>` |
| `chatluna list` | 列出所有受管实例、运行 PID、版本与目录 | `--plugins`、`--instance <name>`、`--dir <path>` |

- `chatluna list --plugins` 会列出目标实例 `package.json` 的所有依赖，并通过链接标记出通过 `link` 挂载的本地插件路径。
- `--template` 支持 npm 包规格（`name[@range]`）或 GitHub 规格（`github:owner/repo[#ref]`）。
- `create-chatluna [dir]` 同样支持 `--pm`、`--template`、`--packs`、`--git`、`--help` 参数。

## 依赖脚手架

| 命令 | 说明 | 关键参数 |
| :--- | :--- | :--- |
| `chatluna add <pkg...>` | 使用实例锁定的包管理器安装依赖 | `--instance <name>`、`--dir <path>` |
| `chatluna remove <pkg...>` | 卸载指定依赖 | `--instance <name>`、`--dir <path>` |
| `chatluna link <path>` | 将本地插件目录软链接到实例并重新安装 | `--instance <name>`、`--dir <path>` |
| `chatluna unlink <name>` | 解除已链接的本地依赖 | `--instance <name>`、`--dir <path>` |
| `chatluna new <kind> <name>` | 在 `external/<name>` 生成插件（`plugin`）或插件包（`bundle`）脚手架 | `--instance`、`--dir`、`--scope`、`--webui`、`--service`、`--group`、`--description`、`--icon`、`--members` |

最小开发示例：

```sh
chatluna new plugin greeting --webui --service --dir .
chatluna link ./external/greeting --dir .
chatluna dev .
```

## 维护诊断

| 命令 | 说明 | 关键参数 |
| :--- | :--- | :--- |
| `chatluna update [name]` | 更新全局启动器与实例插件（停机 → 快照 → 安装 → 60 秒健康检查 → 失败回滚） | `--dir <path>`、`--self`、`--plugins`、`--to <pkg@ver,...>`、`--dry-run` |
| `chatluna repair [name]` | 生成脱敏崩溃诊断包，并在交互式终端提供一次可回滚的本地 Agent 修复尝试 | `--dir <path>` |
| `chatluna report [name]` | 输出最近一次生成的脱敏 `issue.md` 草稿；归因为 `chatluna` 时可选经 `gh` 上报 | `--dir <path>` |
| `chatluna export <id>` | 委托给实例内 `@chatluna/cli` 导出指定会话的完整 JSONL 日志 | `--instance <name>`、`--dir <path>` |

- `chatluna update` 的文件快照保存在 `<instance>/data/chatluna/update-snapshots/<时间戳>/`，涵盖 `package.json` 及全部常见锁文件；`verifyBoot` 默认等待 60 秒 IPC `ready`。
- `chatluna repair` 生成的诊断包位于 `~/.chatluna/logs/repair-<name>-<时间戳>/`，内含 `report.md`、`versions.json`、脱敏清单、`config.diff`、`.env.redacted` 与 `issue.md`。本地 Agent 默认探测顺序为 `codex`、`claude`、`opencode`、`pi`（可在 `~/.chatluna/config.yml` 中配置 `repair.agents` 或设置 `repair.agent: off` 禁用）。
- `chatluna export <id>` 默认读取 `data/chatluna.db`，可通过环境变量 `CHATLUNA_DB_PATH` 覆盖数据库路径。

## 聊天指令

以下指令在聊天平台或 WebChat 中发送（是否需要 `/` 前缀由 `koishi` 插件的 `prefix` 配置决定，完整实时列表可通过 `GET /api/commands` 查询）：

| 指令 | 别名 | 最低权限 | 说明 |
| :--- | :--- | :--- | :--- |
| `chatluna.status` | — | 1 | 查看当前会话 ID、运行状态、消息数与生效模型 |
| `chatluna.model [ref]` | — | 3 | 查看当前模型，或传入 `provider:model` 切换本会话模型 |
| `chatluna.session.fork` | — | 3 | 从当前会话分叉创建新会话 |
| `chatluna.btw [question]` | — | 1 | 在不打断主对话的前提下发起旁路提问 |
| `chatluna.stop` | `stop` | 1 | 中止当前正在生成的回复或取消延迟唤醒（无法撤销已执行的工具副作用） |
| `chatluna.new` | `new`, `clear`, `chatluna.clear` | 3 | 开启新对话，保留旧会话记录；`-c` 清空历史上下文，`-g <id>`（需权限 5）重置指定共享群聊 |
| `chatluna.archive` | `归档` | 3 | 重置当前会话并将旧会话归档 |
| `chatluna.compact` | `compact` | 3 | 手动触发一次历史压缩（需要加载压缩服务） |
| `chatluna.ban <user>` | `封禁` | 4 | 封禁指定用户；`-g` 仅限当前群，`-t <duration>` 设置限时封禁 |
| `chatluna.unban <user>` | `解封` | 4 | 解除指定用户的封禁；`-g` 仅限当前群 |
| `chatluna.routes` | — | 5 | 隐藏指令，列出当前活跃会话与引擎映射 |

扩展插件还会注册常用指令，例如：

- `chatluna.bind <code>`（别名 `bind`）：在真实聊天平台私聊中认领绑定码成为所有者。
- `chatluna.setup`：在所有者私聊中启动人设访谈。
- `chatluna.schedule [action] [arg]`：管理定时与关注任务（`list` / `add` / `remove` / `pause` / `resume` / `fire`）。
- `chatluna.undo`：撤销工作区最近一次文件修改（`--turn` 撤销整轮，`--force` 忽略哈希校验）。

## 相关页面

- [排错](/manual/ops/troubleshooting)：查看安全模式、快照恢复与常见启动报错排查。
- [配置项](./configuration)：查看 `~/.chatluna/` 结构与环境变量参考。
