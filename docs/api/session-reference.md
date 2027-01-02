# 会话引用 {#session-reference}

:::info 参考
`@chatluna/session-reference` 提供跨会话查询和消息投递服务。插件可以用它访问调用者有权读取的会话。

- [会话引用服务实现](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/session/session-reference/src/service.ts)
- [同群历史访问规则](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/session/session-reference/src/service.ts#L414)
- [会话日志](./session)
- [会话引用工具](/manual/usage/sessions)
:::

这些方法的第一个参数 `caller` 描述发起调用的 Agent 和用户。`agent` 用于判断会话之间的委派关系，`actor` 用于检查用户可读的会话范围。向模型提供这些操作时，还要检查[工具权限](./permissions#authorize)。

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { PermissionSubject } from '@chatluna/permission'
// ---cut---
interface Caller {
  agent?: Agent
  actor?: PermissionSubject
}
```

## ctx.chatluna.session_reference.list() {#list}

按最近活跃时间从新到旧列出可读会话。可选的 `query` 匹配会话标题、ID 或聊天对象名称，忽略大小写。

**类型**

```ts twoslash
import type { Caller, SessionSummary } from '@chatluna/session-reference'
interface SessionReferenceService {
// ---cut---
list(caller: Caller, options: {
  query?: string
  limit: number
}): Promise<SessionSummary[]>
// ---cut-after---
}
```

`limit` 限制返回数量，插件配置 `scanLimit` 限制扫描范围，默认检查最近活跃的 200 个会话。`relation` 为 `'this'`、`'parent'` 或 `'child'` 时，分别表示当前会话、直接委派它的父会话和它委派的后代会话。

### 可读范围 {#access}

`list()`、`read()` 和 `grep()` 使用相同的访问规则。`caller.agent` 可以读取当前会话、直接父会话和后代会话。传入 `caller.actor` 后，还可以读取该用户在同一平台上发过言的会话。权限等级达到 5 级的用户可以读取所有会话。`scanLimit` 仍然限制列举和跨会话搜索的范围。

即使用户没有在以往的共享会话里发过言，也能从当前群聊访问本群的共享记录。服务根据两份日志中的 `chat/route` 标记判断它们是否属于同一群聊。

- 两个路由都来自群聊，`userId` 均为空字符串，`platform`、`guildId` 和 `channelId` 分别相同。群组和频道标识至少有一项非空。
- 如果传入了 `caller.actor`，其平台必须与群聊的平台一致。仅传入 `actor` 时，服务无法确定当前群聊。
- 子代理的日志中没有路由标记时，服务会读取其直接父会话的路由。

## ctx.chatluna.session_reference.read() {#read}

从原始日志中读取一段历史，包括已压缩的消息。`ref` 可以是会话 ID，子代理也可以用 `'parent'` 指向父会话。

**类型**

```ts twoslash
import type { Caller } from '@chatluna/session-reference'
interface SessionReferenceService {
// ---cut---
read(caller: Caller, ref: string, options: {
  limit: number
  before?: number
  entry?: number
  offset?: number
  length?: number
}): Promise<string>
// ---cut-after---
}
```

**详细信息**

- 省略 `entry` 时，返回 `before` 之前最近的 `limit` 条消息或压缩记录，不含 `before` 本身。省略 `before` 时从日志末尾往前读。
- 指定 `entry` 时，按日志序号读取一条记录。`offset` 从 `0` 开始，`length` 默认为 4,000 个字符。这时仍需传入 `limit`，但 `limit` 和 `before` 都不参与截取。
- 结果是格式化后的文本。较长的条目会附带续读位置。序号不存在、指向标记或超出可读范围时，返回相应的文字说明。无权读取该会话时会抛出错误。

**示例**

假设查询结果中序号为 `42` 的条目较长。可以先读取开头，再从返回的偏移量接着读。

```ts twoslash
import type { Caller } from '@chatluna/session-reference'
import type { SessionId } from '@chatluna/symbol'
import type { Context } from 'cordis'
declare const caller: Caller
declare const sessionId: SessionId
declare const ctx: Context
// ---cut---
const text = await ctx.chatluna.session_reference.read(caller, sessionId, {
  limit: 1,
  entry: 42,
  offset: 0,
  length: 800
})
```

## ctx.chatluna.session_reference.readFor() {#read-for}

注册[配置函数](/architecture/configuration#conversation-settings)时，可以通过 `readFor()` 读取指定会话的只读日志。传入当前的函数调用上下文 `call`、会话引用 `ref` 和发起访问的工具名 `tool`。

```ts twoslash
import type { ReadonlySession } from '@chatluna/session'
import type { FunctionCall } from '@chatluna/tool'
interface SessionReferenceService {
// ---cut---
readFor(call: FunctionCall, ref: string, tool: string): Promise<ReadonlySession>
// ---cut-after---
}
```

服务先对 `session:read` 执行授权，再按获准的身份检查[可读范围](#access)。会话不存在或者无权访问时，Promise 会被拒绝。

## ctx.chatluna.session_reference.grep() {#grep}

按正则表达式搜索可读的历史记录，忽略大小写。指定 `session` 时只查这一段会话。`pattern` 最长为 500 个字符，每行最多匹配前 8,192 个字符。

```ts twoslash
import type { Caller } from '@chatluna/session-reference'
interface SessionReferenceService {
// ---cut---
grep(caller: Caller, pattern: string, options: {
  session?: string
  limit: number
}): Promise<string>
// ---cut-after---
}
```

## ctx.chatluna.session_reference.send() {#send}

向另一个会话发送消息。调用方必须提供 `caller.agent`，目标不能是当前会话。

```ts twoslash
import type { Caller } from '@chatluna/session-reference'
interface SessionReferenceService {
// ---cut---
send(caller: Caller, ref: string, text: string, options: {
  listen: boolean
  context?: string
}): Promise<string>
// ---cut-after---
}
```

对于聊天平台上的会话，`text` 会直接发到目标聊天，`context` 只提供给目标 Agent。设置 `listen: true` 后，服务会等候该聊天中的下一条回复。对于运行中的子代理，消息会作为输入交给它，等待的是它在该回合的答复。

**参考**　[访问范围](/manual/usage/sessions#access) · [跨会话发送](/manual/usage/sessions#sending-messages)
