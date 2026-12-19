# 权限系统

权限系统解决的核心问题是：**某位请求者在当前聊天场景下，是否有权对特定目标执行带有一定风险的动作？** `ctx.permissions`（`@chatluna/permission`）将身份、模式、规则与审批解耦为独立裁决层，所有工具、MCP、技能、机器命令与定时任务共用同一套安全边界。

## 裁决输入

每次调用 `authorize` 或 `evaluate` 时，请求方并不只传入一个用户 ID，而是构造完整的上下文主体（`Subject`）与动作描述：

| 字段 | 语义 |
| :--- | :--- |
| `subject` | 请求主体：`platform`、`selfId`、`isDirect`、`guild`、`channel`、`user`、`route` 与调用方预认证 `authority` |
| `name` | 动作标识，支持层级通配（如 `fs:read`、`fs:write`、`exec:git`、`skill:secrets`） |
| `target` | 结构化目标参数（如 `{ path, cwd }`），用于精细规则匹配与持久授权 |
| `parts` | 复合动作拆分项（例如一条 Shell 命令中的多个子命令），必须**全部子项通过**才放行 |
| `risk` | 调用方按实时参数评估的动态风险标记：`review`、`dangerous` 或 `critical` |

## 权限等级

用户等级为 `0` 到 `5` 的整数，取「所有者列表、平台群身份映射（`@chatluna/permission-platform`）、角色继承与手动指定」四者中的最高值（被显式设为 `0` 级的受限用户除外）：

| 等级 | 来源与默认边界 |
| :--- | :--- |
| `5` | 实例所有者（Owner），通过 WebUI、`chatluna.bind` 或手动录入确认 |
| `4` | 群主（`owner` 默认映射），也是权限变更默认的审批授权人等级 |
| `3` | 群管理员（`admin` 默认映射），默认可使用 `fs:write`、`exec` 等读写执行动作 |
| `2` | 常规非只读工具的默认准入基线 |
| `1` | 群普通成员（`member` 默认映射），默认可使用 `fs:read`、`net:fetch`、`skill:read` |
| `0` | 显式封禁或受限用户，即使命中宽松放行规则也不会被自动提权 |

## 权限模式

会话实际生效的权限模式由「路由规则、调用方覆盖、插件配置与用户等级默认」共同决定，合并时**永远取更严格者**：

| 模式 | 读（`read`） | 写（`write`） | 执行（`exec`） | 对应等级默认 |
| :--- | :--- | :--- | :--- | :--- |
| `read-only` | 允许 | 拒绝 | `1` 级询问，其余拒绝 | `0 ~ 2` 级 |
| `files`（默认） | 允许 | 允许（越界或带风险时询问） | 拒绝 | — |
| `auto` | 询问 | 询问 | 询问（低风险先交静默审查器评估） | `3 ~ 4` 级 |
| `allow` | 允许 | 允许 | 允许（`dangerous` / `critical` 仍询问） | `5` 级 |

::: warning 防误配降格
`allow` 模式仅对 `5` 级所有者真正生效。如果规则把低于 `5` 级的用户配成 `allow`，运行时会自动降格为 `auto`，防止配置疏漏造成无条件放行。
:::

## 决策优先级

```mermaid
flowchart TD
    Req["动作请求 (subject · name · target · parts · risk)"] --> Split["拆分复合动作 parts 逐项评估"]
    Split --> Match["收集匹配规则 (动作通配 · 主体 · 目标 · 有效期)"]
    Match --> Critical{"risk == critical?"}
    Critical -- "是" --> Level3{"level >= 3?"}
    Level3 -- "否" --> Deny["拒绝 (NO_PERMISSION)"]
    Level3 -- "是" --> Ask["强制人工审批 (忽略 allow 规则)"]
    Critical -- "否" --> DenyRule{"命中 deny 规则?"}
    DenyRule -- "是" --> Deny
    DenyRule -- "否" --> AskAllow{"命中 ask / allow 规则?"}
    AskAllow -- "ask" --> Ask
    AskAllow -- "allow" --> Allow["放行"]
    AskAllow -- "未命中规则" --> Fallback["按模式与 risk (review / dangerous) 判定"]
    Fallback -- "auto 低风险" --> Reviewer["静默审查器 (@decide 模型)"]
    Reviewer -- "置信度足够" --> Allow
    Reviewer -- "存疑或低置信" --> Ask
    Ask --> Waiter["ctx.chatluna_interaction 跨端审批"]
    Waiter --> Audit["写入 chatluna_permission_log 审计记录"]
    Allow --> Audit
    Deny --> Audit
```

规则裁决严格遵循 **`deny > ask > allow`** 顺序，且显式规则优先于模式回退。`critical` 级别动作（如敏感密钥或破坏性操作）不仅要求 `level >= 3`，而且始终忽略持久化的 `allow` 规则，必须由人工确认。

## 跨端审批审计

- **交互等待器（`ctx.chatluna_interaction`）**：判定为需要审批时，系统生成结构化请求（含动作、目标、请求者与所需授权等级），由 IM 端（`@chatluna/permission-im` / `@chatluna/interaction-text`）与 WebUI（`@chatluna/interaction-web`）同时推送给具备足够等级的在线审批人（默认等待超时 `askTimeout: 180` 秒）。
- **审批粒度**：审批人可选择 `once`（本次）、`turn`（本轮）、`session`（本会话）、`day`（24 小时）、`always`（永久）、`reject`（拒绝本次）或 `never`（永久拒绝）。`always` 与 `never` 会作为持久规则按精确目标写回数据库。
- **静默审查（Reviewer）**：在 `auto` 模式下，低风险操作在打扰人类前先由 `@decide` 模型结合动作参数与近期调用记录做预审，仅在置信度充足时静默放行，减少日常打断。
- **无人值守与审计**：子代理不继承父会话的提权；定时任务等无人值守场景下审批超时一律 fail-closed（按拒绝处理）。每次裁决最终都会写入 `chatluna_permission_log` 表（记录 `decidedBy` 与 `answeredBy`），支持控制台追溯。

## 相关页面

- [能力体系](./tools)：了解工具、MCP 与执行机器如何声明权限动作与风险等级。
- [扩展服务](/api/extension-services)：查看 `ctx.permissions` 的接口与事件。
