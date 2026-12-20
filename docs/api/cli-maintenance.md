# 维护命令 {#cli-maintenance}

:::info 参考
启动器负责更新和修复实例。会话导出由实例内的 `@chatluna/cli` 执行。具体操作见以下章节。

- [启动器命令](./cli)
- [更新实例](/manual/ops/updates)
- [实例备份](/manual/ops/backup)
:::

更新、修复和报告命令使用位置参数 `[name]` 选择实例。导出命令的第一个参数是日志 ID，实例名通过 `--instance` 指定。

## chatluna update {#update}

更新启动器和实例依赖。`--dry-run` 只显示版本计划。

```sh
chatluna update [name] [--dir <path>] [--self] [--plugins] [--to <specs>] [--dry-run]
```

- `--self`　仅更新全局启动器。
- `--plugins`　仅更新实例插件依赖。
- `--to`　指定包和版本。多个版本声明用逗号分隔。

```sh
chatluna update --dir . --plugins --dry-run
```

实例更新前会保存 `package.json` 和锁文件的快照。更新后启动临时进程检查实例能否就绪，默认等待 60 秒。依赖快照用于回滚安装文件。数据库、预设等运行数据的备份方式见[实例备份](/manual/ops/backup)。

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
