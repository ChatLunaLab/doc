# 会话引擎

消息经路由定位后，进入由会话索引（`ctx.conversations`）、追加式日志（`ctx.sessions`）、执行器（`ctx.agents`）与引擎（`ctx.engines`）构成的对话内核。内核将「不可变的历史存储」与「可换装的行为引擎」分离，从而在不破坏记录的前提下支持分支、压缩、回放与引擎切换。

## 会话流转时序

```mermaid
sequenceDiagram
    autonumber
    participant Chat as ctx.chat
    participant Conv as ctx.conversations
    participant Session as ctx.sessions
    participant Agent as ctx.agents
    participant Engine as ctx.engines

    Chat->>Conv: 解析 conversationKey 获取 head
    Conv->>Session: 打开头指针 Session (或新建分支)
    Conv-->>Chat: 返回或恢复活跃 Agent (LRU 缓存)
    Chat->>Agent: agent.receive(msg, { when: next / now / quiet })
    Agent->>Engine: 触发 agent/before-turn
    loop 多步推理循环 (maxStepsPerTurn = 60)
        Agent->>Agent: prepareStep 装配提示词分区与可见工具
        Agent->>Agent: 调用 ctx.ai 推理并并发执行工具 (上限 10)
        Agent->>Session: 追加 message / mark 条目 (append-only)
    end
    Agent->>Engine: 触发 agent/after-turn
    Agent-->>Chat: 交由渲染与投递管线
```

## 追加式会话日志

`ctx.sessions`（`@chatluna/session`）维护严格按单调序号 `n` 递增的只追加条目流（`SessionEntry`），所有修改对话视图的操作都通过追加新条目表达，绝不原地覆写历史：

| 条目类型 | 职责 | 读写行为 |
| :--- | :--- | :--- |
| `message` | 用户、助手、工具调用与工具结果消息 | 直接参与上下文投影与界面展示 |
| `cut` | 压缩截断点与摘要指针 | 改变后续上下文读取起点，原历史记录完整保留供回放 |
| `mark` | 系统内部状态标记（路由、机器绑定、子代理记录、跳过原因） | 不发给模型；通过 `ctx.sessions.retain()` 声明的标记在截断后仍保留于内存 |

为防止超长系统提示词与大型工具定义反复写入数据库，`@chatluna/session-persistence-database` 在 `BlobStore` 中按内容 SHA-256 哈希去重外置系统快照、工具 Schema 与超过阈值（默认 `64 KiB`）的溢出载荷至 `data/chatluna/blobs/`。任意非持有方读取历史（如搜索或请求重建）必须调用 `ctx.sessions.view()` 获取 `ReadonlySession`，避免与活跃 Agent 产生游标竞争。

## 会话指针缓存

`ctx.conversations`（`@chatluna/conversations`）负责管理逻辑会话键（`conversationKey`）与物理 `SessionId` 之间的指针映射及内存池：

- **无损切换**：`/new`、`/archive` 与 `/fork` 只生成新 `Session` 并移动 `head` 指针，旧会话仍可随时在列表或网页端翻阅与恢复。
- **两级缓冲与淘汰**：`head` 索引默认缓存 `1000` 条，目录元数据通过 `flushDelay`（默认 `1` 秒）批量合并落盘；内存中最多常驻 `maxLiveSessions = 64` 个活跃会话，空闲满 `idleEvictMinutes = 10` 分钟自动驱逐释放内存，再次收到消息时自动从数据库恢复。

## 四类引擎

`ctx.agents` 负责维护每个活跃会话的收件箱调度（`next` 下一轮、`now` 步间插队、`quiet` 静默入队）、步数限制（`maxStepsPerTurn = 60`）、并发工具上限（`maxParallelToolCalls = 10`）以及 `prepareStep` / `stopWhen` 钩子链。具体对话性格与工作流则交由可插拔的引擎（`ctx.engines`）决定：

| 引擎 ID | 名称 | 核心特性与边界 |
| :--- | :--- | :--- |
| `agent` | 对话 | 默认通用引擎：开放工具与路由自由组合，适用于日常助手与多模态问答 |
| `coding` | 编码 | 面向仓库检索、文件编辑与命令验证：超长输出自动转存，拒绝加载世界书预设 |
| `character` | 伪装 | 拟人角色引擎：挂接心情/好感度状态、作息节律、主动插话与元素输出协议 |
| `setup` | 人设配置 | 隐藏引擎：仅在首次引导或所有者发送 `/setup` 时通过路由接管对话完成人设访谈 |

引擎配置仅在 Agent 挂载时生效并按引擎 ID 缓存在 Agent 上；切换引擎时会自动修剪不属于新引擎的配置字段，防止旧配置污染校验。为避免父会话的特化工作流干扰独立子任务，子代理不会继承父引擎的自定义 `flow`，而是回退到通用引擎。

## 伪装四阶段流水线

`character` 引擎通过 `agent/before-turn`、`prepareStep` 与 `agent/after-turn` 构建出清晰的四阶段执行流水线，并在每轮结束后记录各阶段耗时（`timings`）：

```mermaid
flowchart LR
    S1["1. 前置拦截<br/>character/before-turn<br/>恢复状态 · 检查作息/禁言/门控"] --> S2["2. 上下文准备<br/>character/prepare<br/>刷新数值与记忆 · 第 1 步注入轮次摘要"]
    S2 --> S3["3. 生成投递<br/>generate / deliver<br/>解析 message / think / status / silence"]
    S3 --> S4["4. 结算落盘<br/>character/settle<br/>统计可见回复 · 刷新角色状态 · 记录跳过回执"]
```

当 `character/before-turn` 判定本轮应跳过，或模型输出 `<silence>` 且无其他动作时，引擎会追加 `turn-skip` 标记并将本轮终态标为 `skipped`，避免无意义的回复污染群聊。

## 相关页面

- [提示词](./prompts)：了解 `prepareStep` 如何装配静态/动态分区与触发压缩。
- [核心服务](/api/core-services)：查看 `ctx.conversations`、`ctx.sessions` 与 `ctx.agents` 的接口定义。
