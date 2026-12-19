# 消息管线

`ctx.chat`（`@chatluna/chat`）与 `ctx.routing`（`@chatluna/routing`）共同承担所有聊天消息的入站过滤、规则匹配、对话调度与出站投递。管线把平台消息与模型推理彻底隔离，使上游适配器只关心协议收发，下游 Agent 只处理规范化输入。

## 管线全景

```mermaid
flowchart TD
    In["平台适配器 (@chatluna/platform / WebChat)"] --> Dedupe["去重缓存 (LRU 4096 · 24 小时)"]
    Dedupe --> Veto{"chat/before-receive 拦截?"}
    Veto -- "返回 true" --> Drop["静默丢弃"]
    Veto -- "放行 / 改写" --> Decide["激活判定 (rule / activity / judge)"]
    Decide -- "ignore" --> Drop
    Decide -- "observe" --> Observe["静默写入记录 (backfill / step)"]
    Decide -- "wake" --> Merge["连发窗口合并 (immediate / settle)"]
    Merge --> CensorIn["入站审核 (censor)"]
    CensorIn --> Route["ctx.routing 分层规则解析"]
    Route --> Conv["ctx.conversations 获取会话与 Agent"]
    Conv --> Inbox["agent.receive(msg, next / now / quiet)"]
    Inbox --> Render["chat/before-send 渲染与分段"]
    Render --> CensorOut["出站审核 + markOwn 签名投递"]
```

## 平台适配器

`ctx.chatluna_adapters`（`@chatluna/platform`）维护已安装的适配器目录、机器人账号实例与扫码登录流程（`AdapterLogins`）。具体平台接入通过遵循 Satori 协议的插件提供（如 `@chatluna/onebot`、`@chatluna/qq`、`@chatluna/discord`、`@chatluna/telegram`、`@chatluna/platform-web`）。

- **能力声明**：适配器通过 `features` 声明消息编辑（`message.update`）与撤回（`message.delete`）等能力，避免投递层对不支持的平台调用失败接口。
- **防回环签名**：`ChatDeliver` 发送每条出站消息时调用 `markOwn` 记录指纹，确保机器人不会将自己发出的消息再次当作入站消息消费。

## 分层路由

`ctx.routing` 采用按命名空间拆分的规则引擎，各子系统通过 `ctx.routing.define()` 注册自己的配置段（如 `chat.model`、`chat.engine`、`chat.activation`、`memory`、`permission`）。

每条入站消息构造出统一的匹配输入（含 `platform`、`selfId`、`isDirect`、`guildId`、`channelId`、`userId`、`routeId` 及消息状态），按以下原则求解：

| 解析层级 | 合并行为 |
| :--- | :--- |
| **规则优先级** | 精确指向（用户 / 频道 / 群 / 机器人）优先于全局规则；同级按配置 `priority` 与顺序仲裁 |
| **字段级合并** | 不同规则仅覆写其显式设置的字段，未提及字段沿用父级规则或引擎默认值 |
| **引擎默认层** | 路由指定的 `chat.engine` 本身可附带一组命名空间默认值（如 `character` 引擎自带的激活与渲染策略） |
| **身份缓存加速** | `RuleResolver` 将纯身份谓词规则的匹配结果缓存在 `stableMatches`（上限 1024），动态内容规则单独求值 |

最终 `bindingOfSession` 提取出当前会话的模型、引擎、预设、工具策略及归属键（`conversationKey`：`shared`、`personal` 或带哈希的 `custom`，非默认通道追加 `:lane:<lane>`）。每个 Route 的收件箱设有背压上限（`maxPendingPerRoute` 默认 `64`），防止群聊洪峰拖垮进程。

## 激活、观察、连发合并

收到消息并不意味着立即请求大模型，管线通过三项机制协同控制唤醒时机：

| 阶段 | 机制与设计目的 |
| :--- | :--- |
| **去重与 Veto** | 优先按 `session.messageId`（否则按路由键 + 内容哈希）去重 24 小时，**放在激活判定之前**，避免重放消息推进冷却计时器；随后串行触发 `chat/before-receive` 供插件拦截或改写 |
| **激活判定** | `_runDeciders` 汇总 `rule`（私聊、@、引用、别名、随机）、`activity`（群聊频率与氛围冲动值 `urge`）与 `judge`（小模型 `@decide` 裁决）。若 `wake` 命中发言冷却 `msgCooldown`，**降级为 `observe`** 而非 `ignore`，防止产生记忆断层 |
| **静默观察** | 当决策为 `observe` 且 `chat.observe.mode` 为 `quiet` 时，消息照常记录但不触发推理；下次真正唤醒时按 `backfill.limit`（默认 30，伪装引擎 40）回填上下文 |
| **连发合并** | `immediate`（默认）首条即唤醒，生成途中新到的消息按 `midTurn` 并入后续步骤；`settle` 借助 `chat/before-receive` 暂缓投递，等待静默期（默认 `2500 ms`）或达到最大窗口（`15000 ms`）后合并为一轮输入 |

## 渲染投递

Agent 产出回复后，管线通过 `chat/before-send`（`waterfall` 模式）驱动 `RenderRegistry`：

1. 展开插件注册的富元素渲染器（引用、@、图表、卡片或状态标签）。
2. 执行文本切分、富媒体提取与隐藏标签剔除（如 `<think>`、`<silence>`）。
3. 经过出站内容审核（`censor`）后按平台消息约束分段投递。

对于群聊撤回或编辑，插件 `@chatluna/recall` 监听 `message-deleted` 与 `message-updated` 事件：只追加静默纠正标记并清理尚未进入推理的收件箱条目，**不改写历史日志**，也不主动唤醒沉睡的 Agent。

## 相关页面

- [会话引擎](./engine)：消息进入 Agent 收件箱后的日志记录与多步循环。
- [权限系统](./permissions)：路由主体如何参与权限等级与模式裁决。
- [扩展服务](/api/extension-services)：查看 `ctx.chatluna_adapters` 等平台扩展接口。
