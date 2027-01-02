# MCP 客户端 {#mcp}

:::info 参考
`ctx.mcp` 由 [`@chatluna/mcp`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/mcp/mcp/src/index.ts) 提供。

- [MCP](/manual/usage/mcp)
:::

MCP 服务按服务器 ID 管理连接。调用远端工具时需要同时指定服务器 ID 和该服务器公布的工具名。

## ctx.mcp.registerTransport() {#register-transport}

注册一种传输方式的连接处理函数，或查询当前可用的传输方式。

**类型**

```ts twoslash
import type { McpServerSpec, McpTransportHandler } from '@chatluna/mcp'
import type { Disposable } from 'cordis'
interface McpService {
// ---cut---
registerTransport(
  transport: McpServerSpec['transport'],
  handler: McpTransportHandler
): Disposable
transportsAvailable(): readonly McpServerSpec['transport'][]
// ---cut-after---
}
```

连接实现可提供 `onClose` 和 `onToolsChanged` 两个回调入口。MCP 服务会在连接建立后设置它们。传输层发现连接断开时调用 `onClose?.()`，收到 `notifications/tools/list_changed` 时调用 `onToolsChanged?.()`。

## ctx.mcp.registerServer() {#register-server}

注册服务器定义，列出全部定义，或按 ID 查找。`getServer()` 在 ID 未注册时返回 `undefined`。

**类型**

```ts twoslash
import type { McpServerSpec } from '@chatluna/mcp'
import type { Disposable } from 'cordis'
interface McpService {
// ---cut---
registerServer(spec: McpServerSpec): Disposable
servers(): readonly McpServerSpec[]
getServer(id: string): McpServerSpec | undefined
// ---cut-after---
}
```

## ctx.mcp.listServers() {#list-servers}

`listServers()` 返回连接状态。`reconnect()` 按 ID 重新连接。`probe()` 使用传入的连接配置探测工具列表。

**类型**

```ts twoslash
import type { McpServerSpec, McpServerStatus, McpToolInfo } from '@chatluna/mcp'
interface McpService {
// ---cut---
listServers(): McpServerStatus[]
reconnect(id: string): Promise<void>
probe(
  spec: McpServerSpec,
  signal?: AbortSignal
): Promise<readonly McpToolInfo[]>
// ---cut-after---
}
```

## ctx.mcp.toolsOf() {#tools-of}

同步读取服务器最近一次公布的工具列表。服务器尚未连接、已断开或未注册时返回空数组。

```ts twoslash
import type { McpToolInfo } from '@chatluna/mcp'
interface McpService {
// ---cut---
toolsOf(id: string): readonly McpToolInfo[]
// ---cut-after---
}
```

## ctx.mcp.listTools() {#list-tools}

`listTools(id)` 以 Promise 返回和 `toolsOf(id)` 相同的快照。传入已取消的 `signal` 时，Promise 会以 `signal.reason` 拒绝。`listAllTools()` 合并所有服务器的快照。这两个方法都直接读取内存中的工具列表。

**类型**

```ts twoslash
import type { McpToolInfo } from '@chatluna/mcp'
interface McpService {
// ---cut---
listTools(id: string, signal?: AbortSignal): Promise<readonly McpToolInfo[]>
listAllTools(): Promise<readonly McpToolInfo[]>
// ---cut-after---
}
```

内置 SDK 传输会逐页请求工具列表。收到列表变更通知后，服务会重新查询工具并在成功后触发 [`mcp/servers-change`](./plugin-events#mcp-servers-change)。刷新失败时保留上一次的列表。连接断开时清除该连接的缓存。

## ctx.mcp.callTool() {#call-tool}

调用远端工具。返回的 `content` 是 JSON 值。请求正常返回时仍需检查 `isError`，远端工具可能报告了执行错误。

**类型**

```ts twoslash
import type { JsonValue } from '@chatluna/message'
interface McpService {
// ---cut---
callTool(
  id: string,
  name: string,
  args: JsonValue,
  signal?: AbortSignal
): Promise<McpToolResult>

// ---cut-start---
}
// ---cut-end---
interface McpToolResult {
  content: JsonValue
  structuredContent?: JsonValue
  isError?: boolean
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/mcp'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const result = await ctx.mcp.callTool('docs', 'search', { query: 'Session' })
if (result.isError) throw new Error(JSON.stringify(result.content))
console.log(result.structuredContent ?? result.content)
```

`@chatluna/mcp-tools` 将服务器的 `timeoutMs` 用作[工具计时](/architecture/background#handoff)的 `traits.timeout`，默认为 120,000 毫秒。`@chatluna/mcp-sdk` 单独限制底层工具请求，取 `timeoutMs` 的 10 倍和 1 小时中的较大值。连接和工具发现使用 `connectTimeout`，默认为 30 秒。

## ctx.mcp.readResource() {#read-resource}

按 URI 读取指定服务器的资源。一个 URI 可以返回多个内容项。

**类型**

```ts twoslash
import type { McpResourceContent } from '@chatluna/mcp'
interface McpService {
// ---cut---
readResource(
  id: string,
  uri: string,
  signal?: AbortSignal
): Promise<readonly McpResourceContent[]>
// ---cut-after---
}
```
