# 认识 ChatLuna v2

::: tip
本页说明 ChatLuna v2 的定位、核心能力、消息处理过程，以及它与 Koishi 的关系。如需直接安装，请前往[选择安装方式](./starter/)。
:::

ChatLuna v2 是一套独立运行的聊天智能体系统（Agent Harness），把大模型、工具、长期记忆和角色人设接入 QQ、飞书、钉钉、微信、Discord、Telegram 等聊天平台，并提供桌面客户端与网页控制台统一管理。

底层运行在 Cordis 4 插件内核上，平台适配器、模型提供商、会话编排与工具全部以插件形式装配。一个实例可以同时运行多个机器人账号、多套人设预设和不同的模型提供商。

::: warning
ChatLuna v2 目前处于 **2.0 Alpha（封闭内测）** 阶段。它是独立部署的应用程序，**不是** Koishi 中 v1 插件的直接升级包，不能覆盖原有 Koishi 实例。迁移说明见[从 v1 迁移](/manual/ops/migration)。
:::

## 核心特性

### 客户端和控制台

内置网页控制台（WebUI），同时提供 macOS、Windows、Linux 原生桌面客户端。首次启动后按 4 步初始化向导完成模型配置、可选扩展安装、聊天平台接入与所有者绑定，即可开始对话。

### 模块化组合能力

每项能力都是独立模块，按需启用并支持热重载：

- **预设和角色（Preset / Character）**：配置系统提示词与人格设定，也可启用拟人角色引擎管理心情、好感度、作息与群聊观察。
- **工具（Tool）**：提供文件读写、命令执行、联网搜索、网页读取等可执行能力。
- **技能（Skill）**：将特定领域的规范与步骤写成文档，供模型按需加载。
- **MCP（Model Context Protocol）**：接入本地或远程 MCP 服务，将外部工具统一纳入工具箱。
- **子代理（Subagent）**：将独立或耗时的子任务派发给隔离会话，只将结论返回主对话。
- **工作区（Machine）**：指定命令执行环境和可读写目录，支持本机、SSH 远程服务器和 E2B 云沙箱。
- **权限（Permission）**：按用户等级与规则裁决工具调用，区分自动放行、人工审批与禁止。
- **定时任务（Schedule / Background）**：管理定时提醒、周期巡检和后台长任务。

### 可回放的决策轨迹

每一轮对话组装的提示词、模型原始请求、工具调用参数和耗时都会追加记录在日志中。在控制台「轨迹」页面可以按时间轴回放任意一轮对话，回放过程只读取记录，不会重新调用模型或重复执行工具。

### 面向开发者的插件体系

- **全栈 TypeScript**：服务、事件和配置构型均具备完整类型推导。
- **可逆生命周期**：插件停用或重载时自动回收监听器、路由、定时器和工具注册。
- **可扩展架构**：Agent 循环、模型运行时、提示词分区与工具加载均为解耦扩展点。

## 消息如何流转

ChatLuna 实例由清单文件 `chatluna.yml` 装配。一条消息从发出到收到回复，会依次经过适配器、路由引擎和 Agent 核心，最终写回原平台并留存轨迹：

```mermaid
flowchart LR
    P["聊天平台 / 桌面端<br/>QQ · 飞书 · 钉钉 · 微信<br/>Discord · Telegram · WebChat"]
    subgraph Core["ChatLuna 核心"]
        direction LR
        A["平台适配器"] --> R["场景规则与路由"]
        R --> E["Agent / 角色引擎"]
        E --> D["渲染与投递"]
    end
    subgraph Cap["模型与工具"]
        M["模型运行时<br/>OpenAI · Anthropic · DeepSeek · 本地模型"]
        T["工具 · 技能 · MCP · 记忆 · 子代理"]
    end
    Tr["轨迹与用量日志"]

    P --> A
    E <--> M
    E <--> T
    D --> P
    E -.-> Tr
```

1. **接收与路由**：适配器把各平台消息转为统一格式，路由引擎按全局、账号、群聊、私聊规则匹配对应的模型、预设与权限。
2. **推理与调用**：引擎驱动模型推理，并在需要时调用工具、检索记忆、加载技能或派发子代理。
3. **渲染与记录**：将回复整理为符合目标平台限制的文本、图片或富媒体发回原聊天窗口，同时记录本轮轨迹与 Token 消耗。

::: details 与 Koishi v5 的关系
Koishi 官方正在推进 [Koishi v5（迁移至 Cordis 内核）](https://forum.koishi.xyz/t/topic/7901)。ChatLuna v2 未分叉 Cordis，而是直接使用官方 Cordis 生态；Koishi v5 发布后，ChatLuna v2 将直接采用其作为 IM 层，两者运行在同一棵插件树中。

在此之前，ChatLuna v2 通过兼容层让 `@koishijs/core` 运行在 Cordis 4 上，继续复用现有的 Satori / Koishi 平台适配器与部分插件生态。

<div class="koishi-venn" role="img" aria-label="ChatLuna 与 Koishi 在 Cordis 生态上的关系：左侧是 ChatLuna 的 Agent Harness 能力，右侧是 Koishi 生态，中间的 IM 对话能力把两者连在同一棵插件树上，底部是 Cordis 底座">
<svg viewBox="0 0 720 360" xmlns="http://www.w3.org/2000/svg" font-family="inherit">
  <!-- 左块：ChatLuna -->
  <rect x="40" y="64" width="236" height="220" rx="14" class="venn-left"/>
  <text x="158" y="102" text-anchor="middle" class="venn-label">ChatLuna v2</text>
  <text x="158" y="150" text-anchor="middle" class="venn-part">Agent Harness</text>
  <text x="158" y="178" text-anchor="middle" class="venn-sub">Agent 循环 · 模型运行时</text>
  <text x="158" y="202" text-anchor="middle" class="venn-sub">预设 · 角色 · 场景规则</text>
  <text x="158" y="226" text-anchor="middle" class="venn-sub">工具 · 技能 · MCP · 子代理</text>
  <!-- 右块：Koishi -->
  <rect x="444" y="64" width="236" height="220" rx="14" class="venn-right"/>
  <text x="562" y="102" text-anchor="middle" class="venn-label">Koishi</text>
  <text x="562" y="150" text-anchor="middle" class="venn-part">Koishi 生态</text>
  <text x="562" y="178" text-anchor="middle" class="venn-sub">插件市场 · 指令 · 中间件</text>
  <text x="562" y="202" text-anchor="middle" class="venn-sub">平台适配 · 数据库</text>
  <text x="562" y="226" text-anchor="middle" class="venn-sub">Satori 协议</text>
  <!-- 中间桥：IM 对话 -->
  <rect x="292" y="128" width="136" height="92" rx="14" class="venn-midbox"/>
  <text x="360" y="166" text-anchor="middle" class="venn-mid">IM 对话</text>
  <text x="360" y="192" text-anchor="middle" class="venn-sub">同一棵插件树</text>
  <!-- Cordis 底座 -->
  <rect x="40" y="300" width="640" height="48" rx="10" class="venn-base"/>
  <text x="360" y="330" text-anchor="middle" class="venn-base-text">Cordis 生态（官方插件 · 服务 · 生命周期）</text>
</svg>
</div>
:::

<style>
.koishi-venn { display: flex; justify-content: center; margin: 20px 0; }
.koishi-venn svg { max-width: 720px; width: 100%; height: auto; }
.venn-left { fill: rgb(69 70 94 / 10%); stroke: #45465e; stroke-width: 1.5; }
.venn-right { fill: rgb(154 167 177 / 12%); stroke: #6b798e; stroke-width: 1.5; }
.venn-midbox { fill: rgb(107 90 180 / 14%); stroke: #6b58b5; stroke-width: 1.5; }
.venn-base { fill: rgb(107 121 142 / 8%); stroke: #9aa7b1; stroke-width: 1.5; stroke-dasharray: 5 4; }
.venn-label { font-size: 17px; font-weight: 700; fill: var(--vp-c-text-1); }
.venn-part { font-size: 14px; font-weight: 600; fill: var(--vp-c-text-1); }
.venn-mid { font-size: 15px; font-weight: 700; fill: var(--vp-c-brand-1); }
.venn-sub { font-size: 11.5px; fill: var(--vp-c-text-2); }
.venn-base-text { font-size: 14px; font-weight: 600; fill: var(--vp-c-text-2); }
.dark .venn-left { fill: rgb(154 167 177 / 10%); stroke: #9aa7b1; }
.dark .venn-right { fill: rgb(69 70 94 / 30%); stroke: #6b798e; }
.dark .venn-midbox { fill: rgb(107 90 180 / 22%); stroke: #8f7fd4; }
</style>

## 下一步

<div class="doc-card-grid">
  <a class="doc-card" href="./starter/">
    <p class="doc-card-title">选择安装方式</p>
    <p class="doc-card-desc">对比桌面客户端、Docker、命令行与源码运行，按使用环境选择部署方式。</p>
  </a>
  <a class="doc-card" href="./starter/desktop">
    <p class="doc-card-title">桌面客户端</p>
    <p class="doc-card-desc">个人电脑优先选择，内置运行环境，启动后免密自动进入向导。</p>
  </a>
  <a class="doc-card" href="./quickstart">
    <p class="doc-card-title">快速上手</p>
    <p class="doc-card-desc">按 4 步初始化向导连接模型、接入聊天平台并发送第一条消息。</p>
  </a>
  <a class="doc-card" href="/manual/ops/scenarios">
    <p class="doc-card-title">常用场景</p>
    <p class="doc-card-desc">QQ / 飞书 / Discord 接入、拟人角色、MCP 助手与多群分流配置示例。</p>
  </a>
</div>
