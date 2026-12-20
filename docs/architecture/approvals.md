# 审批流程 {#approvals}

权限判定返回 `ask` 时，`PermissionApprovals` 为本次操作创建一个 `PermissionQuestion`。问题包含请求者、目标、需要的授权等级和取消信号。回答者与原始请求者可以是不同的人。

## 审批请求的生命周期 {#delivery}

```mermaid
sequenceDiagram
  participant T as 工具
  participant P as 权限服务
  participant U as 审批端
  T->>P: 申请执行
  P->>P: 判定动作与目标
  P->>U: 投递问题和问题 ID
  U-->>P: 回答及回答者身份
  P->>P: 校验身份并复核请求
  P-->>T: 允许或拒绝
```

问题的 `mode` 区分确认动作和绑定执行身份等操作。`delivery` 决定在当前交互中询问还是转交所有者。需要强制确认、风险为 `critical` 或要求绑定身份时，问题会标记为 `human`。

普通问题可由策略插件先处理。`permission-modes` 为不同等级配置了 `reject`、`review`、`ask` 和 `trust` 等处理方式。需要人工回答的问题不会通过自动审查直接放行。需要投递时，注册的 `asker` 按顺序获得处理机会，可以自行回答，也可以将问题交给下一个处理器。

## 并发答复 {#answer}

控制台通过问题 ID 查询待处理项。`answer()` 会检查问题类型、允许的回答范围和回答者等级。转交给所有者的问题要求等级为 5。普通问题使用 `grant`，允许本人确认时还要核对 `selfConfirm` 及身份条件。

等级查询是异步操作。两个客户端几乎同时点击「允许」时，都有可能在最开始查到同一条待处理记录。因此 `answer()` 会在等待权限查询结束后再次确认问题仍然存在、取消信号也没有触发。已经结算的问题不会再次唤醒工具。

即使答复是肯定的，授权流程仍可能需要复核执行主体和目标。如果等待期间权限被撤销，复核失败会使这次授权失效。

## 授权期限 {#lifetime}

`once` 和 `reject` 只处理当前问题。允许记住的答复可以限定在 `turn`、`session` 或 `day` 范围，`day` 从回答时起计算 24 小时。`always` 和 `never` 分别表示长期允许和长期拒绝。

这些选项取决于问题能否安全地再次匹配。例如复合操作中有子项缺少能保存的匹配目标时，问题就不能复用。`reusable: false` 的问题只接受 `once` 和 `reject`。缺少具名用户的授权也不能直接保存为某个用户的永久规则。

## 审批超时 {#timeouts}

审批端可以通过 `delivered()` 通知权限服务启动答复计时。默认 `askTimeout` 为 180 秒。超时、取消和无法投递都可能结束等待，返回值包含对应的拒绝原因。仍在等待审批的 Agent 会被[空闲回收](./conversations#eviction)跳过。

启用数据库时，保存的规则和审批记录分别使用 `chatluna_permission_rule` 与 `chatluna_permission_log`。可以用后者核对一次操作的判定来源和回答者。

参见[审批生命周期](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/permission/core/src/approvals.ts)、[等级策略](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/permission/modes/src/index.ts)和[权限存储](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/permission/core/src/database.ts)。
