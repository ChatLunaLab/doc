# 模型运行时

模型运行时分为三层：纯数据结构契约（`@chatluna/ai`）、核心调度服务 `ctx.ai`（`@chatluna/ai-runtime`）以及便捷动词面板 `ctx.chatluna`（`@chatluna/ai-runtime/ops`）。这种分层把「驱动实现」「协议守卫」「重试降级策略」与「业务调用」解耦，使任何插件都能透明复用同一套可靠性管线。

```mermaid
flowchart TB
    Caller["Agent 循环 / ctx.chatluna 动词"] --> Bind["resolve() + Model.bind() 锁定代次"]
    Bind --> Before["before 拦截器 (ai-degradations)"]
    Before --> Around["around 拦截器 (ai-retry · ai-cache · ai-budget)"]
    Around --> Guard["协议守卫 (firstTimeout=90s · idleTimeout=60s · 终态唯一)"]
    Guard --> Drivers["驱动实现 (aisdk · composite · group)"]
    Drivers --> After["after 拦截器 (用量归一化 · Trace 记录)"]
```

## 七种模态

| 模态 | 适用场景 | 常用入口 |
| :--- | :--- | :--- |
| `chat` | 多轮文本/多模态交互与原生工具调用 | Agent 循环、`ctx.chatluna.ask` / `chat` / `extract` |
| `embed` | 文本向量表示计算 | `ctx.chatluna.embed` |
| `rerank` | 检索文档相关性重排 | `ctx.chatluna.rerank` |
| `draw` | 图像生成 | `ctx.chatluna.draw` |
| `speak` | 语音合成（TTS） | `ctx.chatluna.speak` |
| `listen` | 语音识别（STT） | `ctx.chatluna.listen` |
| `decide` | 结构化布尔或选项裁决（独立契约，不等同于普通对话） | `ctx.chatluna.decide` / `decideOne` / `judge` |

## 寻址方式

调用方通过三类地址指向模型，`Model.bind({ signal, scope })` 在发起请求的一刻才解析出当前注册表代次（`ctx.ai.generation`）并锁定驱动句柄，确保执行期间的后台配置更新不会撕裂在途请求：

- **精确地址（`provider:model`）**：直接指定已登记的提供商实例名与模型 ID。
- **角色别名（`@role`）**：如 `@chat`、`@small`、`@medium`、`@large`、`@decide`，支持链式映射与循环引用检测。未配置的辅助角色不会在安装后自动就绪，需在控制台绑定。
- **路由组（`group:<id>`）**：指向 `@chatluna/ai-group` 托管的多模型路由组。

::: tip 单次动词不等于 Agent
`ctx.chatluna.ask` 或 `chat` 返回可 `await` 或流式读取的 `Run` 对象，不会自动驱动多步工具循环，也不继承会话路由或权限主体；多步自主推理需通过 `ctx.agents` 发起。
:::

## 提供商驱动

| 驱动方案 | 所属包 | 核心机制与适用场景 |
| :--- | :--- | :--- |
| **AI SDK 驱动** | `@chatluna/provider-aisdk` | 基于 Vercel AI SDK 生态，按需安装对应厂商包，适合单一标准协议端点 |
| **复合驱动** | `@chatluna/provider-composite` | 在同一登记名下聚合多个子协议端点（`chat`、`responses`、`anthropic`、`gemini`、`decide`），支持按模型名覆写参数及手工模型列表 |

配置中的 `$credential` 引用由 `@chatluna/runtime-credentials` 在加载边界解密注入。对于手工维护模型清单的复合提供商，安装阶段会跳过模型探测，需通过测试请求验证连通性与协议匹配度。

## 路由组熔断

`@chatluna/ai-group` 注册虚拟提供商 `group`，把多个实际模型聚合为一个高可用逻辑地址：

- **调度策略**：支持 `order`（按优先级顺序故障转移）、`weight`（按权重分配）、`balanced`（结合最小在途并发与平滑首字延迟）与 `manual`（优先指定成员）。开启 `sticky` 后，同一会话尽量固定使用同一成员以维持供应商前缀缓存。
- **同名自动成组**：启用 `found: true` 时，自动把多个提供商下同名的模型聚合成组。
- **熔断器（`MemberHealthRegistry`）**：成员连续失败达到阈值（默认 `threshold: 3`）即进入冷却；首次冷却 `60` 秒（`cooldown`），连续触发时指数翻倍直至 `600` 秒（`maxCooldown`），期间自动跳过该成员，冷却期满自动恢复试探。

## 可靠性管线

插件通过 `ctx.ai.use()`、`ctx.ai.degrade()` 与事件钩子挂入统一管线：

| 插件 | 阶段 | 职责 |
| :--- | :--- | :--- |
| `@chatluna/ai-fallback` | `ai/unavailable` | 目标模型所属提供商未安装或未启用时，回退至预设后备模型或发起方聊天模型 |
| `@chatluna/ai-degradations` | `before` | 按目标模型声明的能力做结构化降级：图片转文本占位（`image-to-text`）、请求体字节预算裁剪（`image-budget`）、工具/系统消息文本降级、超窗预检 |
| `@chatluna/ai-retry` | `around` | 对 `429`、5xx 与传输超时按指数退避与 `Retry-After` 自动重试（单次等待上限默认 `30` 秒） |
| `@chatluna/ai-cache` | `around` | 对规范化请求摘要缓存完整且终态可缓存（`stop` / `tool-calls` / `max-tokens`）的响应流 |
| `@chatluna/ai-budget` | `around` | 按 `microusd` 计价并在 Span 树共享预算池中扣减；超限时按 `abort` 阻断或 `warn` 告警 |

协议守卫（`guardStream`）强制保证每条聊天流有且仅有一个终态 `finish` 分片；调用方必须检查 `finish.reason.kind`（区分 `stop`、`tool-calls`、`max-tokens`、`error`、`aborted`），并将 `firstTimeout`（默认 `90` 秒）与 `idleTimeout`（默认 `60` 秒）作为首包等待与流间空闲保护。

## 相关页面

- [提示词](./prompts)：了解 `cacheReadTokens` 如何驱动 `compaction-cache` 学习缓存有效期。
- [核心服务](/api/core-services)：查看 `ctx.ai` 与 `ctx.chatluna` 接口参考。
