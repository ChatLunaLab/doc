# 架构总览

ChatLuna v2 是运行在 Cordis 4 上的 Agent Harness 框架，通过 Satori 生态与内置网页工作台接入各类聊天场景。实例由 `cordis.yml` 引导启动，由 `chatluna.yml` 装配插件树，所有模块在单进程内共享同一个 HTTP 服务（默认 `127.0.0.1:5028`）。

## 系统分层

```mermaid
flowchart TB
    subgraph Entry["入口与托管"]
        Desktop["桌面客户端 (Electron + Cordis)"]
        CLI["启动器 (chatluna CLI + Supervisor)"]
        WebUI["WebUI / HTTP / SSE (5028)"]
    end

    subgraph Ingress["消息与路由"]
        Adapter["平台适配器 (@chatluna/platform)"]
        Chat["ctx.chat (去重 · 激活 · 合并 · 审核 · 投递)"]
        Routing["ctx.routing (分层命名空间解析)"]
        Adapter --> Chat <--> Routing
    end

    subgraph Kernel["会话与推理"]
        Conv["ctx.conversations (会话索引 · 活跃 LRU)"]
        Session["ctx.sessions (append-only 日志 · blobs)"]
        Agent["ctx.agents (Turn 循环 · 4 类引擎)"]
        Prompt["ctx.prompt / ctx.presets (分区 · 压缩)"]
        AI["ctx.ai (7 模态 · 路由组 · 降级)"]
        Chat --> Conv --> Agent
        Agent <--> Prompt
        Agent <--> AI
        Agent --> Session
    end

    subgraph Governance["能力与观测"]
        Perm["ctx.permissions (0–5 级 · 审批)"]
        Caps["能力插件 (tools · skills · mcp · memory · subagents · computer · schedule)"]
        Observe["存储与观测 (Minato DB · ctx.trace · 用量账本)"]
        Agent <--> Perm <--> Caps
        Agent -.-> Observe
    end

    Desktop -.->|"UDS / Named Pipe"| CLI
    CLI --> WebUI
    Chat --> WebUI
```

| 层次 | 核心服务 | 职责边界 |
| :--- | :--- | :--- |
| 引导托管 | `launcher`、`chatluna_config` | 清单装配、Supervisor 监管、安全模式与热重载 |
| 消息路由 | `chat`、`routing`、`chatluna_adapters` | 平台接入、激活判定、连发合并、规则解析与渲染投递 |
| 会话引擎 | `conversations`、`sessions`、`agents`、`engines` | 追加式日志、会话指针、Agent 执行循环与四类引擎 |
| 上下文推理 | `prompt`、`presets`、`compaction`、`ai` | 提示词分区与前缀缓存、历史压缩、多模态模型调度 |
| 能力治理 | `tools`、`permissions`、`mcp`、`skills`、`memory`、`computer`、`subagents`、`schedule` | 工具发现与过滤、权限审批、外部环境与长程任务 |
| 存储观测 | `database`、`chatluna_storage`、`trace`、`usage`、`chatluna_server`、`chatluna_webui` | SQLite WAL / PostgreSQL、外置大对象、因果轨迹与双面控制台 |

## 核心设计原则

1. **日志是唯一事实源**：`ctx.sessions` 采用只追加不改写的设计，压缩 `cut` 与状态 `mark` 均以条目形式记录，支持不重跑模型与工具的本地请求重建。
2. **前缀缓存优先**：提示词严格隔离稳定的 `system` 前缀与动态 `context`，并通过 `immutableWindow` 冻结与缓存生命周期学习，避免无关变更击穿供应商前缀缓存。
3. **能力与鉴权解耦**：工具、MCP、技能与子代理只声明动作名、目标与风险，所有调用在执行前统一经 `ctx.permissions` 裁决。
4. **插件树与单端口共生**：业务能力以 Cordis 插件装配，内置扩展包通过 `bundle-*` 分组组织；WebUI、REST API、Durable SSE 与 `/cordis` 控制台共用端口 `5028`。

## 专题导航

<div class="doc-card-grid">
  <a class="doc-card" href="./boot">
    <p class="doc-card-title">启动引导</p>
    <p class="doc-card-desc">Supervisor 监管、两级 YAML 清单、Koishi 兼容层、扩展包装配与安全模式。</p>
  </a>
  <a class="doc-card" href="./chat-pipeline">
    <p class="doc-card-title">消息管线</p>
    <p class="doc-card-desc">平台适配器、分层路由命名空间、激活与观察、连发合并及渲染投递。</p>
  </a>
  <a class="doc-card" href="./engine">
    <p class="doc-card-title">会话引擎</p>
    <p class="doc-card-desc">追加式会话日志、会话指针 LRU、Agent Turn 循环、四类引擎与角色四阶段流水线。</p>
  </a>
  <a class="doc-card" href="./prompts">
    <p class="doc-card-title">提示词</p>
    <p class="doc-card-desc">提示词分区、变量可变性与 epoch 冻结、统一上下文压缩及预设格式。</p>
  </a>
  <a class="doc-card" href="./models">
    <p class="doc-card-title">模型运行时</p>
    <p class="doc-card-desc">七种模态、地址与角色寻址、AI SDK 与复合驱动、路由组熔断与可靠性管线。</p>
  </a>
  <a class="doc-card" href="./tools">
    <p class="doc-card-title">能力体系</p>
    <p class="doc-card-desc">Tool Search、MCP、技能、混合记忆、子代理、执行工作区、定时与后台任务。</p>
  </a>
  <a class="doc-card" href="./permissions">
    <p class="doc-card-title">权限系统</p>
    <p class="doc-card-desc">0–5 权限等级、权限模式、规则优先级、跨端交互审批、静默审查与审计日志。</p>
  </a>
  <a class="doc-card" href="./storage">
    <p class="doc-card-title">观测存储</p>
    <p class="doc-card-desc">Minato 数据库、blobs 与去重临时文件、因果轨迹与用量账本、单端口 WebUI 打包。</p>
  </a>
  <a class="doc-card" href="./desktop">
    <p class="doc-card-title">桌面客户端</p>
    <p class="doc-card-desc">Electron Cordis 主进程、窗口隔离池、Node 26 解析、UDS 免密桥接与模板同步。</p>
  </a>
</div>
