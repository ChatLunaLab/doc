# 提示词

ChatLuna v2 的提示词不在会话开始时一次性写死，而是在每次模型推理前由 `ctx.prompt`（`@chatluna/prompt`）按分区实时装配。整个设计围绕**前缀缓存稳定性**展开：把几乎不变的规则与人设锁定在前端，把每轮都会变化的时间、环境与记忆隔离到后端。

## 分区分带

`ctx.prompt.block()` 将所有插件贡献的片段归入三个职责完全不同的区域：

| 分区 | 渲染形态 | 缓存语义 | 典型内容 |
| :--- | :--- | :--- | :--- |
| `system` | 合并为系统消息（或拆出 `user`/`assistant` 前置示例 `prelude`） | **参与前缀缓存**，要求跨轮字节级稳定 | 身份、部署约束、安全边界、预设人设、工具指引 |
| `context` | 独立上下文消息，邻近历史消息注入 | 每轮动态生成，不要求缓存稳定 | 当前时间、群名称、发言人、环境变更差值、召回记忆 |
| `input` | 仅作用于当轮用户消息的异步文本变换器 | 须包含 `{prompt}` 占位符 | 发送者昵称、引用标注、媒体说明 |

`system` 区的 `order` 严格限定在 `-300` 到 `299` 之间，并划分为九个固定分带，防止不同插件随手填写 `0` 导致顺序错乱：

| `order` 区间 | 分带归属 |
| :--- | :--- |
| `-300` | 核心身份（`chatluna:identity`） |
| `-200 ~ -101` | 部署者硬性约束 |
| `-100` | 安全策略（`chatluna:safety`） |
| `0` | 预设人设（`preset:persona`） |
| `1 ~ 49` | 预设设定与场景说明 |
| `50 ~ 79` | 常驻世界书（`worldbook:constant`） |
| `80 ~ 99` | 预设示例对话（`prelude`） |
| `100 ~ 199` | 工具使用指引（`tool:*`） |
| `200 ~ 249` | 能力目录（技能、子代理、机器清单） |
| `250 ~ 299` | 平台表达约束 |

若工作流或调试插件需要完全接管系统提示词，可声明 `complete: true` 独占块；同一次装配若同时命中多个独占块会直接报错。

## 变量冻结

内置模板引擎支持 `{var}`、`{if}`、`{for}` 等语法，并在渲染前执行静态诊断，拦截未注册变量、越区引用与系统区污染：

- **禁止可变变量进入 `system`**：通过 `ctx.prompt.variable()` 注册变量时必须显式声明 `mutable`（是否随会话动态变化）及允许出现的 `zones`。在 `system` 区引用 `mutable: true` 的变量会在装配期直接抛出 `MutableVariableError`，避免无意间每轮击穿提供商的前缀缓存。
- **Epoch 快照冻结（`immutableWindow`）**：系统区在周期开始时拍摄一份环境与变量快照（默认冻结窗口 `30` 分钟）。当群名修改、日期跨天等环境变量后续变化时，系统**保持 `system` 文本字节不变**，转而在 `context` 区自动追加一条「环境已更新」增量通知，只披露变更字段的新值。
- **缓存断点观测**：`sectionNames` 与工具声明共同参与摘要计算；任何块增删、移位或内容变更都会刷新前缀 `prefixEpoch`，并在会话视图中标出 `cacheBreaks` 位置，便于在「轨迹」页排查缓存命中率下降。

## 统一上下文压缩

当对话轮次拉长、上下文接近窗口上限，或模型前缀缓存即将过期时，`@chatluna/compaction` 协同三个插件执行摘要压缩并写入 `cut` 条目：

```mermaid
flowchart LR
    P["步前压力检查<br/>compaction-auto (tokens ≥ triggerAt)"] --> Run["compaction.run()"]
    I["空闲 / 周期 / quiet 刷入<br/>compaction-auto"] --> Run
    C["缓存 TTL 观测器<br/>compaction-cache (读取 chatluna_usage)"] -.->|"compaction/cache-ttl"| Run
    Run --> Hooks["执行扩展压缩钩子 (保留状态摘要)"]
    Hooks --> Cut["写入 cut 条目 + 摘要 (成对边界裁切)"]
```

- **`@chatluna/compaction-default`**：使用带校准的 Token 估算器与成对平衡边界（`pairingBalancedBoundary`，确保工具调用 `call`/`result` 不被拆散），把旧消息归档为紧凑摘要。
- **`@chatluna/compaction-auto`**：挂载到 `agent/before-step` 与定时器，统一处理窗口压力触发、会话空闲整理（自动先刷入尚未唤醒的 `quiet` 消息）与固定周期压缩；未触及强制阻塞水位线时优先在后台异步完成，不阻塞用户当前回复。
- **`@chatluna/compaction-cache`**：可选注入 `usage` 与 `database`，定期统计最近 7 天 `chatluna_usage` 中同会话、同 `prefixEpoch` 下的连续调用时间间隔与 `cacheReadTokens` 命中率，经验性学习出每个 `provider:model` 的真实缓存有效期（TTL）并回答 `compaction/cache-ttl` 事件。

## 预设管理

`ctx.presets`（`@chatluna/preset`）监听 `data/chatluna/presets/` 目录，并提供带 `revision` 乐观锁的预览、编辑与导入导出能力：

- **Markdown 预设（`@chatluna/preset-md`）**：使用 YAML Frontmatter 声明元数据（适用引擎、推荐模型、开场白、关键词与世界书条目），正文直接映射到 `system` 人设区。
- **角色卡兼容（`@chatluna/preset-v1`）**：支持解析历史 v1 YAML 预设与角色卡文件，并在控制台提供交互式预览与无损迁移，将其转换为标准 Markdown 或角色引擎格式。

## 相关页面

- [模型运行时](./models)：了解模型窗口、用量统计（`cacheReadTokens`）与路由组粘性。
- [核心服务](/api/core-services)：查看 `ctx.prompt` 与 `ctx.presets` 的开发接口。
