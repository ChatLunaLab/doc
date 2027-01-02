# 权限判定 {#permissions}

`ctx.permissions` 根据主体 (`subject`)、动作名 (`name`) 和目标 (`target`) 判定一次操作。`evaluate()` 返回 `allow`、`ask` 或 `deny`。`authorize()` 还会处理审批和记录结果。工具通过 `authorizeTool()` 加入会话身份与执行策略的检查。

## 执行主体 {#principal}

[输入调度](./queue)允许多个发送者的消息合并到同一回合。工具授权以触发执行的消息为依据，每个步骤开始时还要合并新增输入的身份信息。

`buildTurnPrincipal()` 从输入中提取身份，区分提供上下文的观察消息和真正触发执行的消息。身份键由 `platform`、`selfId`、`user` 和 `route` 组成。只有能够确定单一主体时，才可以直接沿用该主体的权限。

同一批唤醒输入包含多个主体时，`mixed` 为 `true`，`subject` 置为 `undefined`。`buildStepPrincipal()` 在后续步骤中合并新增输入，已经成立的 `mixed` 标记保留到回合结束。授权逻辑不能直接采用最后一条消息的发送者身份。

## 等级的计算 {#levels}

`PermissionStore.levelOf()` 从 `authority:5` 到 `authority:1` 依次检查，返回满足条件的最高等级。如果某一级存在适用的拒绝规则，就跳过该级。所有等级都不满足时返回 0。

核心配置的基础等级默认为 2。显式规则、调用方提供的身份信息和权限检查器也能参与计算。例如启用 `permission-platform` 后，群主、管理员和普通成员的默认映射分别为 4、3、2。该插件只在群聊中工作，还会根据 `requireBotRole` 检查机器人的平台身份。实际等级须以本次计算结果为准。

## 规则优先级 {#decision}

```mermaid
flowchart TD
  P[解析执行主体及等级] --> A[按 parts 展开动作]
  A --> R{逐项匹配规则}
  R -->|命中| V[采用规则结果]
  R -->|未命中| B[检查默认等级和继承]
  V --> C[合并子项结果]
  B --> C
  C -->|任一拒绝| D[拒绝]
  C -->|其余情况| K[检查风险和强制确认]
  K --> D
  K --> Q[审批]
  K --> E[允许]
```

一个工具可以把复合操作拆成多个 `parts`。每一项都有自己的动作和目标。比如一次文件操作可以分别描述源文件的读取和目标文件的写入。

```ts twoslash
import type { PermissionPart } from '@chatluna/permission'
// ---cut---
const parts: PermissionPart[] = [
  { action: 'fs:read', target: { path: 'draft.txt' } },
  { action: 'fs:write', target: { path: 'final.txt' } }
]
```

每一项单独匹配规则。普通规则按拒绝、询问、允许的优先次序处理。已有的审批结果可以回答相应的询问，明确拒绝仍然优先。带 `only` 的规则还会限制适用范围外的主体。

没有匹配规则时，检查动作定义的默认等级和可继承的权限。管理员显式覆盖默认等级后，使用覆盖值。合并各项结果时，任意一项拒绝就拒绝整个操作。其余情况只要有一项需要询问，就进入审批。所有项都通过后才允许执行。

### 风险等级 {#risk}

常规判定中的 `withRisk()` 保留拒绝结果。一般风险标记可以把缺少显式规则的默认放行改为审查。`critical` 操作要求至少 3 级，并且即使已有允许规则，仍要求人工确认。显式请求 `ask` 或匹配强制确认列表也会把可执行的操作转为询问。

## 会话的工具权限模式 {#modes}

`ToolAuthorizer` 根据发起位置选择策略。没有指定模式时，私聊使用 `lenient`，群聊使用 `strict`。

- `strict` 根据当前请求的主体和规则进行检查。需要确定身份或追加授权时，按相应情形处理。
- `lenient` 允许在符合条件的同一路由内短时复用已确认的操作者。该窗口默认 5 分钟，关键操作和需要特定用户身份的调用还有各自的限制。
- `bypass` 有独立的判定分支。它仍检查显式拒绝和受限主体，不能把它等同于给每位参与者赋予 5 级权限。

### 自动唤醒 {#autonomous-wake}

[`ToolAuthorizer`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/permission/core/src/tool-auth.ts) 会区分多人共同触发和自动唤醒。当前没有已绑定的执行者、`mixed` 为 `false` 且没有来自 `chat` 或 `webui` 的唤醒者时，自动唤醒可以按当前会话的位置和 3 级权限重新判定普通工具。

这个判定受显式规则和等级上限约束。要求个人身份的 `authority: 'user'` 和高风险的 `risk: 'critical'` 调用仍按原有条件检查。自动唤醒发生在群里且仍需要当场向群成员询问时，默认按策略拒绝。如果配置了转交所有者，审批请求可以发到私聊。

审批人的资格、授权期限和超时处理见[审批流程](./approvals)。

源码见[回合主体](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/agent/core/src/runtime/principal.ts)、[等级与规则存储](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/permission/core/src/store.ts)、[判定逻辑](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/permission/core/src/decisions.ts)及[工具授权](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/permission/core/src/tool-auth.ts)。
