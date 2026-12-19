# 配置项

ChatLuna v2 没有集中式的全局大配置表：引导清单与插件树决定加载哪些插件，每个插件用自己的 Cordis `Schema` 独立校验 `config`，场景规则与预设在各自边界内校验。本页汇总清单结构、目录布局、核心默认值与全部环境变量。

## 清单分层

每个实例由两份 YAML 清单驱动：

- **`cordis.yml`**：轻量引导清单，仅配置 `@cordisjs/plugin-cli`、`@cordisjs/plugin-cli-cordis` 及其 `prelude`（按顺序预加载日志、环境变量、Koishi 兼容层、凭据服务与本地动态模块支持），指向 `./chatluna.yml`。日常使用无需手动编辑。
- **`chatluna.yml`**：完整的插件树，按用途分组（`base`、`runtime`、`models`、`conversation`、`agents`、`storage`、`platforms`、`webui`、`observe`、`extensions`）。WebUI 控制台与 `chatluna_config` 服务直接原子读写这一份文件。

插件条目基本格式：

```yaml
- id: example-greeting
  name: chatluna-plugin-greeting
  disabled: false
  config:
    greeting: Hello from ChatLuna
```

- `id`：条目在树中的持久唯一标识，修改配置时请保持不变。
- `name`：npm 包名或子路径模块名。
- `disabled`：设为 `true` 时跳过加载。
- `group: true`：声明为 `@cordisjs/plugin-group` 分组节点，其 `config` 为子条目列表，可附带 `label`（显示名称）与 `bundle`（所属扩展包名）。

## 目录布局

启动器根目录（`CHATLUNA_HOME`，默认 `~/.chatluna`）与每个实例的业务数据目录（`CHATLUNA_DATA`，默认 `<instance>/data/chatluna`）相互独立。

### 启动器目录（`~/.chatluna/`）

| 路径 | 用途 |
| :--- | :--- |
| `config.yml` | 启动器配置：`default`（默认实例名）、`registry`（npm 镜像）、`update.check`、`repair.agents` / `repair.agent` |
| `desktop.json` | 桌面客户端多实例注册表与窗口外观偏好 |
| `instances/<name>/` | 受管实例根目录（含 `package.json`、`cordis.yml`、`chatluna.yml`、`.env`、`external/`、`data/`） |
| `logs/` | 后台启动日志（`<name>.log`）与 `chatluna repair` 生成的诊断包（`repair-<name>-<时间戳>/`） |
| `cache/` | 更新检查缓存（`updates.json`）、模板缓存与 V8 编译缓存（`v8-compile-cache/`） |
| `runtime/node/` | 桌面端下载缓存的便携版 Node.js 运行时与 `last-node.json` 探测缓存 |
| `desktop-backgrounds/` | 桌面客户端用户选取的本地自定义壁纸文件 |

### 实例数据目录（`<instance>/data/`）

| 路径 | 用途 |
| :--- | :--- |
| `data/chatluna.db` | 默认 SQLite 主数据库（可替换为外部 PostgreSQL） |
| `data/chatluna/auth.json` | 文件模式下的访问令牌加盐哈希（`scrypt`）与会话签名密钥（权限 `0600`） |
| `data/chatluna/.secret-key` | 凭据加密主密钥（**丢失后无法解密数据库中保存的平台与机器凭据**） |
| `data/chatluna/presets/` | Markdown 预设文件目录 |
| `data/chatluna/blobs/` | 大对象外置存储目录（默认超过 64 KiB 的二进制内容落盘于此） |
| `data/chatluna/config-snapshots/` | 每次配置写入自动生成的快照（默认保留 10 份）与故障恢复前备份 |
| `data/chatluna/update-snapshots/` | `chatluna update` 更新前的 `package.json` 与锁文件快照 |
| `data/chatluna/safe-mode.yml` | 连续启动失败时由 supervisor 生成的安全模式最小清单 |
| `data/chatluna/launcher-migrations.json` | 启动器已执行的包布局与清单迁移记录 |

## HTTP 认证配置

整个插件树共用单个 `@cordisjs/plugin-server`（条目 ID `chatluna-http-server`，默认 `host: 127.0.0.1`、`port: 5028`），WebUI、`/api`、`/cordis` 与平台 Webhook 均在同一端口提供服务。

**`chatluna-http-server` 的 `host` 是唯一的远程访问开关**：`127.0.0.1` 仅允许本机回环访问，`0.0.0.0` 或指定网卡地址允许局域网或远程连接。无论绑定到哪个地址，访问令牌与登录会话校验始终生效。

| `@chatluna/server` 字段 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `protectedPrefixes` | `string[]` | `['/api']` | 需要认证的路由前缀（默认实例 `chatluna.yml` 中配置为 `['/api', '/console']`） |
| `publicPaths` | `string[]` | `['/api/auth/login', '/api/health']` | 免认证的公开路径 |
| `token` | `string` | `''` | 固定访问令牌；优先级为 `config.token` > `CHATLUNA_TOKEN` > `auth.json` 文件模式 |
| `sessionTtl` | `number` | `2592000` | 登录会话有效期（单位：秒，默认 30 天） |

- 固定令牌（`config.token` 或 `CHATLUNA_TOKEN`）按原值生效；若强度不足（少于 12 位、含空白或少于 3 类字符），服务端仅打印警告日志并在 WebUI 提示。
- 文件模式下，首次启动会随机生成强令牌并在日志中打印一次；通过 WebUI 修改令牌时强制要求强口令，修改后会立即使所有旧会话失效。
- 同一来源 IP 在 10 分钟内登录失败满 10 次将触发 `RATE_LIMITED`。

## 子系统默认值

### Agent 会话模型默认值

| 服务 / 配置项 | 默认值 | 说明 |
| :--- | :--- | :--- |
| Agent `staleLimit` | `8` | 保留的历史旧工具名上限 |
| Agent `maxStepsPerTurn` | `60` | 单轮对话内模型最大推理步数 |
| Agent `maxParallelToolCalls` | `10` | 单步并发工具调用上限 |
| `conversations.cacheSize` | `1000` | 会话头（session head）LRU 缓存上限 |
| `conversations.flushDelay` | `1` 秒 | 目录元数据合并写盘延迟 |
| `conversations.pageSize` | `50` | 会话目录默认分页条数 |
| `conversations.maxLiveSessions` | `64` | 内存中活跃会话上限 |
| `conversations.idleEvictMinutes` | `10` 分钟 | 活跃会话空闲淘汰时长 |
| `ai.firstTimeout` / `ai.idleTimeout` | `90` 秒 / `60` 秒 | 流式首包超时与块间空闲超时（`0` 表示关闭） |
| `prompt.immutableWindow` | `30` 分钟 | 系统提示词变量快照冻结窗口 |
| `subagent.depthLimit` / `defaultModel` | `4` / `@medium` | 子代理最大嵌套深度与默认模型角色 |
| `storage-files.tempCacheHours` / `cleanupInterval` | `24` 小时 / `600` 秒 | 去重临时文件过期时间与清理间隔 |

### 权限工具搜索默认值

- **权限（`@chatluna/permission`）**：`authority` 默认 `1`，`askTimeout` 默认 `180` 秒；平台角色默认映射 `owner = 4`、`admin = 3`、`member = 1`；所有者等级为 `5`。
- **工具搜索（`@chatluna/tool-search`）**：默认在总工具数超过 `20` 时自动按需检索，单次返回上限 `limit: 5`（范围 1–20），默认延迟规则 `autoDefer: ['mcp__*']`。
- **执行机器（`@chatluna/computer`）**：支持 `local`（默认 `data/chatluna/agents-work`）、`ssh` 与 `e2b`（默认 `template: 'base'`、`root: '/tmp/chatluna-work'`、`idle: 600` 秒）。

### 长期记忆（场景规则 `memory` 命名空间）

| 字段 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `backends` | `['md']` | 记忆后端列表，读取合并全部，写入第一个 |
| `isolation` | `'preset'` | 自动索引隔离粒度：`preset` 或 `conversation` |
| `enabled` / `gate` | `false` / `false` | 自动提取开关与写入前 `@decide` 准入开关 |
| `indexBudget` / `extractWindow` | `1500` / `30` | 注入提示词的记忆索引 Token 预算与触发提取的消息条数 |
| `recall.enabled` / `recall.interval` | `false` / `10` | 自动召回开关与检测间隔条数 |
| `dream.enabled` / `dream.idleAfter` | `true` / `30` 分钟 | 空闲整理开关与静默等待时间 |
| `dream.nightly` / `dream.cron` / `dream.maxActive` | `true` / `0 4 * * *` / `300` | 每日定时深度整理开关、Cron 表达式与活跃条目阈值 |

### 定时任务（`@chatluna/schedule`）

| 字段 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `minIntervalMinutes` | `5` 分钟 | 周期任务免审批最小间隔（低于此值需 `schedule:fast` 权限） |
| `maxJobsPerConversation` / `maxWakeupsPerConversation` / `maxFiresPerDay` | `20` / `5` / `100` | 单会话任务上限、唤醒订阅上限与每日触发上限 |
| `judgeModel` / `judgeMinInterval` / `judgeDailyBudget` | `@decide` / `30` 秒 / `200` | 关注条件判定模型、最短间隔与每日总预算 |
| `maxArmMinutes` / `graceMinutes` / `keepDoneDays` | `1440` 分钟 / `60` 分钟 / `7` 天 | 最长定时时长、错过触发补发宽限与已完成记录保留天数 |

## 环境变量

| 环境变量 | 生效范围 | 说明 |
| :--- | :--- | :--- |
| `CHATLUNA_HOME` | 启动器 / 桌面端 / Docker | 覆盖启动器根目录（默认 `~/.chatluna`，容器内默认 `/data`） |
| `CHATLUNA_DATA` | 实例运行时 | 覆盖实例业务数据根目录（默认 `data/chatluna`） |
| `CHATLUNA_HOST` | 启动器 / Docker | 覆盖 `chatluna-http-server` 监听地址（如 `0.0.0.0`），同时禁用自动打开浏览器 |
| `CHATLUNA_PORT` | 启动器 / Docker Compose | 覆盖 `chatluna-http-server` 监听端口（默认 `5028`）；Compose 中同时控制宿主机映射端口 |
| `CHATLUNA_TOKEN` | `@chatluna/server` | 指定固定访问令牌（优先级低于 `config.token`，高于 `auth.json`） |
| `CHATLUNA_PACKS` | Docker 首次初始化 | 逗号分隔的额外扩展包列表（如 `coding`），用于首次初始化时自动应用 |
| `CHATLUNA_NO_OPEN` | 启动器 | 设为任意值即可禁止前台交互启动时自动打开浏览器 |
| `CHATLUNA_DB_PATH` | `chatluna export` | 临时指定会话导出读取的 SQLite 数据库路径（默认 `data/chatluna.db`） |
| `CHATLUNA_SEED_DIR` | Docker / 桌面端 | 指向镜像或安装包内置的只读种子模板目录 |
| `CHATLUNA_NODE_MIRROR` | 桌面客户端 | 覆盖便携版 Node.js 下载镜像地址（默认优先 `npmmirror`，失败回退 `nodejs.org`） |
| `CHATLUNA_TAG` | Docker Compose | 指定拉取的官方镜像标签（默认 `edge` / 公测后 `latest`） |
| `TZ` | Docker 容器 | 容器时区（Compose 默认 `Asia/Shanghai`） |

## 相关页面

- [公网部署](/manual/ops/deployment)：配置 Nginx / Caddy / Cloudflare Tunnel 反向代理与数据备份。
- [命令行](./cli)：查看启动器与实例管理命令。
