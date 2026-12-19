# 能力体系

ChatLuna v2 把模型自身文本生成以外的外部交互全部收口为可插拔的能力子系统。模型只发出结构化调用意图，实际的参数校验、可见性过滤、权限审批、执行隔离与结果回写均由运行时统一托管。

## 能力全景

```mermaid
flowchart TB
    Agent["Agent 循环 (ctx.agents)"] --> Tools["ctx.tools (@chatluna/tool)<br/>五阶过滤 · 中间件 · 输出转存"]
    Tools --> Search["@chatluna/tool-search<br/>BM25 按需发现 (阈值 20)"]
    Tools --> MCP["ctx.mcp (@chatluna/mcp)<br/>stdio / http · mcp__&lt;id&gt;__ · MCP Apps"]
    Tools --> Skills["ctx.skills (@chatluna/skill)<br/>Host / Workspace 目录 · 渐进读取"]
    Tools --> Memory["ctx.memory (@chatluna/memory)<br/>@chatluna/luna-vdb + BM25 + Dream 整理"]
    Tools --> Subagent["ctx.subagents (@chatluna/subagent)<br/>隔离会话 · 外部 CLI 后端"]
    Tools --> Computer["ctx.computer (@chatluna/computer)<br/>Local / SSH / E2B · 快照回滚"]
    Agent <--> Auto["ctx.schedule / ctx.background<br/>定时触发 · 异步长任务托管"]
```

## 工具管线

`ctx.tools`（`@chatluna/tool`）是所有可执行动作的统一入口。每个工具通过 `@chatluna/schema` 声明 `args`，并通过 `traits` 标注并发性（`parallel`）、副作用分类（`effect: 'read' | 'write' | 'exec'`）、同步超时与转后台策略：

- **五阶可见性过滤**：工具从注册到送入模型，必须依次通过「插件定义 → 引擎声明 → 场景规则 → 全局工具策略（`auto` / `ask` / `off`） → 技能或 MCP 服务启停状态」五层筛选。每一层只能在上一层的基础上继续收窄，下层无法恢复上层已隐藏的工具。
- **延迟发现（`@chatluna/tool-search`）**：当启用工具超过阈值（默认 `20` 个）时，为避免大量参数 Schema 撑爆提示词并破坏前缀缓存，系统自动将匹配的非常驻工具（默认规则 `autoDefer: ['mcp__*']`）转为延迟加载，仅向模型暴露工具清单与检索工具；模型通过 `@chatluna/search-text`（CJK 感知 BM25 算法）检出命中工具的完整参数结构（单次上限 `5` 个）。
- **中间件与输出转存**：插件可通过 `ctx.tools.use()` 与 `chatluna/tool-before` / `tool-after` 拦截参数、阻断调用或追加附注；`@chatluna/tool-spill` 在文件读取或命令输出超过阈值时将完整结果落盘至工作区文件，仅返回头部摘要与路径。

## 外部集成

| 子系统 | 所属包与服务 | 关键设计 |
| :--- | :--- | :--- |
| **MCP 桥接** | `@chatluna/mcp`（`ctx.mcp`） | 托管 `stdio` 子进程与 `http` 端点连接池（插件卸载或重载时自动清理子进程，防止孤儿进程残留）；远端工具自动映射为 `mcp__<serverId>__<name>` 前缀，并桥接 `ui://` 资源供 MCP Apps 沙箱微件交互 |
| **技能目录** | `@chatluna/skill`（`ctx.skills`） | 按优先级合并当前工作区技能与宿主目录技能（工作区覆盖宿主）；模型先检索目录再按需读取正文与脚本（渐进式加载），读取摘要会记录防重复读；敏感环境变量（`skill:secrets`）须经独立授权才能注入执行环境 |

## 长期记忆

`ctx.memory`（`@chatluna/memory`）在插件层面实现了「可读 Markdown 主题存储 + 混合检索引擎 + 异步整理」：

- **混合检索**：词法侧依托 `@chatluna/search-text` 执行 BM25 评分与近重复检测；语义侧通过抽象接缝 `ctx.vector`（`@chatluna/vector`）挂载默认后端 `@chatluna/vector-luna`，由独立 Node Worker 线程运行 Rust/Wasm 驱动的 `@chatluna/luna-vdb` 执行余弦相似度检索，避免多插件共享 Wasm 实例相互阻塞。
- **提取与 Dream 整理**：按场景规则的 `isolation`（`preset` 或 `conversation`）决定提示词记忆索引的隔离粒度；达到新消息窗口（`extractWindow: 30`）时评估提取新条目；当会话静默（`dream.idleAfter: 30` 分钟）、活跃条目超限（`300`）或到达夜间 Cron（`0 4 * * *`）时启动 `dream` 后台整理，完成合并、归档与冲突修剪。

## 子代理系统

`ctx.subagents`（`@chatluna/subagent`）用于把独立或耗时的子任务派发到隔离会话，只将最终结论回传主对话：

- **上下文继承与生命周期**：通过 `inherit`（`history` / `tools` / `none`）控制子代理是否继承父对话历史或工具集，最大委派深度默认 `4` 层（`depthLimit`）；支持一次性任务（`once`）与可连续追问的持久运行体（`session`）。
- **外部 CLI 后端**：除内置模型驱动（`local`）外，还支持挂接 `subagent-claude`、`subagent-codex`、`subagent-opencode` 与 `subagent-pi`，直接在工作区调度本机外部编程 Agent CLI 并回收结果。

## 执行工作区

`ctx.computer`（`@chatluna/computer`）统一抽象文件读写、目录遍历与进程执行边界，屏蔽底层环境差异：

| 后端 | 包名 | 适用场景与特性 |
| :--- | :--- | :--- |
| `local` | `@chatluna/computer-local` | 本机隔离工作目录（默认 `data/chatluna/agents-work`），路径守卫限制越界访问 |
| `ssh` | `@chatluna/computer-ssh` | 通过加密保存的凭据连接远程 Linux/Unix 主机执行操作 |
| `e2b` | `@chatluna/computer-e2b` | 按会话生命周期托管的云端沙箱（支持空闲暂停 `pause` 与恢复 `resume`，默认空闲 `600` 秒） |

每次通过工作区工具修改或写入文件前，`@chatluna/computer-history` 会自动记录文件快照，支持用户通过 `/undo` 按步或按整轮次（`--turn`）安全撤销变更。

## 定时后台任务

- **定时唤醒（`ctx.schedule`）**：支持 `at`（定点）、`every`（间隔）与 `cron`（周期）任务及关注条件触发（`wakeup`）；单会话默认上限 `20` 个任务、`5` 个唤醒订阅、每日 `100` 次触发；周期短于 `5` 分钟需 `schedule:fast` 权限。
- **后台作业（`ctx.background`）**：当工具同步等待超时且允许转后台时，作业移交 `ctx.background` 托管并向模型返回占位句柄；输出流（`out` / `log`）缓冲保留并在结束后通过系统通知注入原会话。宿主退出时统一取消未完成作业。

## 相关页面

- [权限系统](./permissions)：了解工具、MCP、工作区命令与定时任务在执行前如何经过统一裁决。
- [扩展服务](/api/extension-services)：查看上述七个服务的方法与事件签名。
