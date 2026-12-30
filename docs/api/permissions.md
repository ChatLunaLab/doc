# 权限服务 {#permissions}

:::info 参考
ChatLuna 可以读取 Koishi 会话中的用户信息和平台身份。会话字段和平台事件的定义见以下文档。

- [Koishi 会话对象](https://koishi.chat/zh-CN/api/core/session.html)
- [Satori 事件协议](https://satori.chat/zh-CN/protocol/events.html)
- [权限判定](/architecture/permissions)
- [审批流程](/architecture/approvals)
:::

一次检查包含权限名、执行主体 (`subject`) 和可选的目标 (`target`)。判定结果 `allow`、`ask`、`deny` 分别表示允许、需要确认和拒绝。

**服务**　`ctx.permissions`　**来源**　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/permission/core/src/service.ts)

## ctx.permissions.define() {#define}

`define()` 注册权限定义，`provide()` 为匹配的权限名提供检查函数，`inherit()` 声明权限继承关系。

**类型**

```ts twoslash
import type { PermissionOptions } from '@chatluna/permission'
import type { Context, Disposable } from 'cordis'
type PermissionStore = Context['permissions']
interface PermissionsService {
// ---cut---
define(pattern: string, options: PermissionOptions): Disposable
provide(
  pattern: string,
  check: NonNullable<PermissionOptions['check']>
): Disposable
inherit(
  pattern: string,
  inherits: Parameters<PermissionStore['inherit']>[1]
): Disposable
// ---cut-after---
}
```

## ctx.permissions.levelOf() {#level-of}

返回执行主体的有效等级，范围为 0 到 5。平台、机器人、用户和来源路由等字段共同确定主体。

**类型**

```ts twoslash
import type { Level, Subject } from '@chatluna/permission'
import type { Session } from '@satorijs/core'
import type { Context } from 'cordis'
interface PermissionsService {
// ---cut---
levelOf(
  subject: Subject,
  session?: Partial<Session<Context>>,
  turn?: string
): Promise<Level>
// ---cut-after---
}
```

## ctx.permissions.test() {#test}

按名称检查权限。只需要布尔值时可以直接传入发起操作的 Satori 事件。

**类型**

```ts twoslash
import type { Session } from '@satorijs/core'
interface PermissionsService {
// ---cut---
test(names: string | Iterable<string>, session?: Session): Promise<boolean>
// ---cut-after---
}
```

## ctx.permissions.evaluate() {#evaluate}

计算判定结果。返回的 `effect` 表示处理方式，`level` 为主体等级，`rule` 和 `reason` 分别表示命中的规则和判定原因。

**类型**

```ts twoslash
import type { CheckInput, Verdict } from '@chatluna/permission'
interface PermissionsService {
// ---cut---
evaluate(name: string, input: CheckInput): Promise<Verdict>
// ---cut-after---
}
```

将复合操作拆成 `parts` 时，每一项独立判定。任一项拒绝就拒绝整个操作，其余情况只要有一项需要确认，就需要审批。

**示例**

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@chatluna/permission'
import type { Session } from '@satorijs/core'
import type { Context } from 'cordis'
declare const session: Session
declare const ctx: Context
// ---cut---
const verdict = await ctx.permissions.evaluate('tool:lookup_word', {
  subject: { platform: session.platform, selfId: session.selfId, user: session.userId },
  target: { word: '朔' }
})
console.log(verdict.effect)
```

## ctx.permissions.authorize() {#authorize}

`authorize()` 执行授权流程，包括必要的确认步骤。只有 `outcome.ok` 为真时才能继续操作。`authorizeTool()` 还会处理工具调用的身份和会话权限模式。

**类型**

```ts twoslash
import type { AuthorizeInput, Outcome, ToolAuthorizeRequest, ToolAuthorizeResult } from '@chatluna/permission'
interface PermissionsService {
// ---cut---
authorize(name: string, input: AuthorizeInput): Promise<Outcome>
authorizeTool(request: ToolAuthorizeRequest): Promise<ToolAuthorizeResult>
// ---cut-after---
}
```

## ctx.permissions.pending() {#pending}

列出待处理的确认请求，检查某个主体能否审批，或按请求 ID 提交答复。提交时应检查返回值，其他审批人可能已经处理了该请求。

**类型**

```ts twoslash
import type { Answer, PendingQuestion, PermissionQuestion, Subject } from '@chatluna/permission'
interface PermissionsService {
// ---cut---
pending(): PendingQuestion[]
canApprove(question: PermissionQuestion, subject: Subject): Promise<boolean>
answer(id: string, answer: Answer, subject: Subject): Promise<boolean>
// ---cut-after---
}
```

## ctx.permissions.delivered() {#delivered}

审批卡片送达后，通知权限服务开始等待答复。`timeoutMs` 以毫秒为单位。省略时使用 [`askTimeout`](./defaults#permissions)，默认 15 秒。多处投递同一请求时，以第一次通知为准。

```ts twoslash
interface PermissionsService {
// ---cut---
delivered(id: string, timeoutMs?: number): void
// ---cut-after---
}
```

## ctx.permissions.rules() {#rules}

读取、保存或删除权限规则。`remove()` 接受规则 ID。

**类型**

```ts twoslash
import type { PermissionRule, RuleInput } from '@chatluna/permission'
interface PermissionsService {
// ---cut---
rules(): PermissionRule[]
save(input: RuleInput): Promise<PermissionRule>
remove(id: string): Promise<void>
// ---cut-after---
}
```
