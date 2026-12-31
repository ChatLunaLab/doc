# 维护命令 {#cli-maintenance}

:::info 参考
启动器负责更新和修复实例。会话导出由实例内的 `@chatluna/cli` 执行。具体操作见以下章节。

- [启动器命令](./cli)
- [更新实例](/manual/ops/updates)
- [实例备份](/manual/ops/backup)
:::

`migrate`、`update`、`repair` 和 `report` 使用位置参数 `[name]` 选择实例。要操作指定目录中的实例，使用 `--dir <path>`。导出命令的第一个参数是日志 ID，实例名通过 `--instance` 指定。

## chatluna migrate {#migrate}

将已有实例同步到指定模板，执行待处理的配置迁移。需要 alpha.4 或更高版本的启动器。

```sh
chatluna migrate [name] [--dir <path>] [--from <source>] [--dry-run] [--no-verify] [-y]
```

- `--from`　指定模板目录、`github:owner/repo#ref` 或 npm 包名及版本。省略时优先使用 [`CHATLUNA_SEED_DIR`](./environment#distribution) 指向的有效模板，再使用启动器内置的模板。
- `--dry-run`　显示依赖、补丁和配置变更，保留实例当前的文件和运行状态。
- `--no-verify`　跳过迁移后的启动检查。容器启动时会使用这个选项，随即启动实际的工作进程。
- `-y`、`--yes`　跳过确认提示。

例如，查看当前实例和另一个本地模板的差异。

```sh
chatluna migrate --dir . --from ../my-template --dry-run
```

迁移前会在实例的 `data/chatluna/update-snapshots/migrate-<时间戳>/` 下保存快照。迁移时会同步模板管理的依赖、版本解析规则和 `.patchbay/`，保留用户添加的插件。如果依赖中有 `workspace:` 声明，启动器只执行配置迁移，项目依赖由工作区管理。

迁移失败时，启动器会尝试还原快照。已停止的实例需要[重新启动](/manual/ops/updates#migrate)。

## chatluna update {#update}

更新全局启动器和实例依赖。使用预发布版本时，启动器会比较 npm 上的 `latest` 和当前预发布渠道（如 `alpha`），选择其中较新的版本。

```sh
chatluna update [name] [--dir <path>] [--self] [--plugins] [--to <specs>] [--dry-run] [-y]
```

- `--self`　仅更新全局启动器。
- `--plugins`　只处理实例的模板迁移和依赖更新。
- `--to`　指定包的确切版本，例如 `--to chatluna-plugin-hello@1.2.0`。多个声明用逗号分隔。指定版本时跳过自动模板迁移，其他依赖仍会检查可用更新。
- `--dry-run`　预览变更。
- `-y`、`--yes`　跳过确认提示。

```sh
chatluna update --dir . --plugins --dry-run
```

默认情况下，全局启动器更新后会由新版启动器继续处理实例。在更新插件前，启动器会先检查是否需要[同步模板](#migrate)。插件更新会单独保存包清单和锁文件的快照。安装完成后，临时工作进程需要在 60 秒内就绪。详见[更新失败时的处理方式](/manual/ops/updates#rollback)。

## chatluna repair {#repair}

为启动失败的实例收集版本、清单和配置差异，生成诊断报告和问题描述草稿。报告目录位于启动器根目录的 `logs/` 下。交互模式下可根据提示使用本地编程助手尝试修复。

```sh
chatluna repair [name] [--dir <path>]
```

## chatluna report {#report}

显示目标实例最近一次修复报告和问题描述草稿。

```sh
chatluna report [name] [--dir <path>]
```

## chatluna export {#export}

委托实例内的 `@chatluna/cli` 按日志 ID 导出 JSONL。每行是一个 `SessionEntry`，包括消息、状态标记和压缩边界。

```sh
chatluna export <id> [--instance <name>] [--dir <path>]
```

默认读取实例下的 `data/chatluna.db`。自定义 SQLite 路径可以通过 [CHATLUNA_DB_PATH](./environment#db-path) 指定。
