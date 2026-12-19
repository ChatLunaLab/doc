# 术语表

控制台和开发文档中，同一个中文词可能对应不同的内部概念。排查故障、编写插件或调用接口时，以本表的界定为准。

## 运行时配置

| 术语 | 含义 | 不等于 |
| :--- | :--- | :--- |
| **instance / 实例** | 独立的运行环境，拥有自己的 `package.json`、`cordis.yml`、`chatluna.yml` 与 `data/` | 单个机器人账号或浏览器标签页 |
| **launcher / 启动器** | 全局 `chatluna` 命令，负责实例选择、Supervisor 托管、依赖安装与故障恢复 | 业务服务本身 |
| **manifest / 清单** | Cordis 加载的插件配置树（`cordis.yml` 与 `chatluna.yml`） | 环境变量集合或运行时数据库 |
| **entry / 配置条目** | 清单中带持久 `id` 的插件或分组节点 | 会话日志中的 `SessionEntry` |
| **fiber** | Cordis 中一次插件挂载的生命周期与资源归属边界 | 系统线程或容器隔离 |
| **inject** | 插件声明必需服务依赖、并按依赖就绪挂载子树的机制 | 运行时轮询探测服务 |
| **HMR** | `chatluna dev` 下的热重载，卸载受影响插件并重建生命周期 | 保留所有内存状态的不中断替换 |
| **safe mode / 安全模式** | Supervisor 连续启动失败后写入 `safe-mode.yml` 的最小恢复环境 | 抵御恶意插件的沙箱 |

## 对话执行

| 术语 | 含义 |
| :--- | :--- |
| **conversation** | 面向路由或用户的逻辑会话，索引、头指针切换与活跃缓存由 `conversations` 服务管理 |
| **head** | 当前逻辑会话指向的 `SessionId` 与预设引用 |
| **Session** | 有序、仅追加的会话日志（`@chatluna/session`），持久化与溢出落盘由 `session_store` 负责 |
| **SessionEntry** | `Session` 中的条目，分为 `message`、`cut`、`mark` 三类；`n` 为递增序号 |
| **cut** | 压缩截断点与摘要指针，只改变后续构建上下文的起点，不删除原始条目 |
| **mark** | 仅在系统内部流转的状态标记（如路由、机器绑定、跳过原因），不发给模型 |
| **Agent** | 持有独立状态、收件箱队列与多步循环的执行体（`ctx.agents`），不同于只读存储的 `Session` |
| **turn / step** | `turn` 为 Agent 的一轮完整响应循环；`step` 为单次模型推理请求及该步工具执行 |
| **Run** | 通过 `ctx.chatluna.*` 发起的单次模型推理流与结果封装，不包含自动工具循环 |
| **receive next / now / quiet** | `next` 下一轮处理；`now` 在当前 turn 的下一 step 边界合入；`quiet` 仅入队记录不主动唤醒 |
| **branch / fork** | 从给定日志序号 `n` 派生新 `Session`，需由上层切换 `head` 才会成为当前对话 |
| **lane** | 路由层划分同一聊天目标下独立对话通道的标识，不同于 `Session.branch` |
| **compaction** | 生成摘要并写入 `cut` 以收窄上下文（由 `compaction-default` / `auto` / `cache` 协作触发） |

## 模型调度

| 术语 | 含义 |
| :--- | :--- |
| **provider** | 模型服务驱动（如 AI SDK、Composite 或 Group），配好凭据仅代表本地保存成功，不代表远端连通 |
| **model address** | 精确地址写作 `provider:model`；路由组写作 `group:<id>` |
| **role / 模型角色** | `@chat`、`@small`、`@medium`、`@large`、`@decide` 等用途别名，需映射到具体可用模型 |
| **modality / 模态** | `chat`、`embed`、`rerank`、`draw`、`speak`、`listen`、`decide` 七种契约 |
| **circuit breaker / 熔断** | `@chatluna/ai-group` 按成员连续失败次数触发指数冷却的故障转移机制 |
| **generation** | `ctx.ai` 注册表变更时递增的内部拓扑代数，不同于提示词 `prefixEpoch` |

## 上下文缓存

| 术语 | 含义 |
| :--- | :--- |
| **preset / 预设** | 由 `ctx.presets` 管理的 Markdown 源文件（含 Frontmatter 元数据与世界书条目）或兼容预设 |
| **prompt zones** | `system`（稳定前缀，参与缓存）、`context`（动态每轮注入）与 `input`（用户输入变换）三区 |
| **mutable variable** | 声明 `mutable: true` 的动态变量；在 `system` 区引用会在装配期直接抛错 |
| **immutableWindow** | `system` 区变量快照在会话期间保持冻结的时间窗口（默认 `30` 分钟），变动以增量说明写入 `context` |
| **prefixEpoch / cache break** | 系统前缀变更后的周期标记与缓存断点，用于轨迹排查及 `compaction-cache` 统计缓存寿命 |
| **memory scope** | 长期记忆作用域（含全局、预设、群、用户与对话）；自动提取索引隔离支持 `preset` 与 `conversation` |

## 能力权限

| 术语 | 含义 |
| :--- | :--- |
| **tool** | 注册在 `ctx.tools` 上的可执行动作；模型可见其 Schema 不代表执行已被放行 |
| **tool search** | `@chatluna/tool-search` 在工具超阈值时通过 BM25 按需加载完整参数结构，不绕过权限 |
| **MCP** | Model Context Protocol，通过 `stdio` / `http` 桥接外部工具（`mcp__<id>__`）与 `ui://` 资源 |
| **skill** | 渐进式加载的领域操作指南与脚本目录，读取不自动授予额外执行权限 |
| **permission mode** | 权限求值策略：`read-only`、`files`、`auto`、`allow`（取更严格者，且 `allow` 仅对 `5` 级有效） |
| **machine** | `ctx.computer` 托管的执行后端，支持 `local`、`ssh` 与 `e2b` |
| **subagent** | 父 Agent 派生的独立子执行体，支持内置会话模型与外部 CLI 后端（`claude` / `codex` / `opencode` / `pi`） |

## 诊断协议

| 术语 | 含义 |
| :--- | :--- |
| **trace / 轨迹** | `ctx.trace` 记录的因果 Span 树与脱敏请求载荷，回放查看不重跑模型 |
| **reconstruct / 请求重建** | 根据日志与内容寻址 `blobs/` 在本地还原当时的请求快照，不调用模型 |
| **durable SSE / live SSE** | `/events` 推送已提交条目并支持 `sessionId:n` 断线续传；`/live` 推送未落盘实时生成帧 |
| **access token / 访问令牌** | 实例登录口令（`CHATLUNA_TOKEN` 或 `auth.json`），不同于模型提供商 API Key |
| **owner / 所有者** | 拥有最高权限（`5` 级）的绑定平台身份（通过 `chatluna.bind` 等方式确认） |
| **idempotency / 幂等** | HTTP 与 Action RPC 基于请求头 `Idempotency-Key` 的内存去重窗口，重启后清空 |
