# MCP 客户端 {#mcp}

:::info 参考
`ctx.mcp` 由 [`@chatluna/mcp`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/mcp/mcp/src/index.ts) 提供。

- [MCP](/manual/usage/mcp)
:::

MCP 服务按服务器 ID 管理连接。调用远端工具时需要同时指定服务器 ID 和该服务器公布的工具名。

## ctx.mcp.registerTransport() {#register-transport}

注册一种传输方式的连接处理函数，或查询当前可用的传输方式。

**类型**

```ts
registerTransport(
  transport: McpServerSpec['transport'],
  handler: McpTransportHandler
): Disposable
transportsAvailable(): readonly McpServerSpec['transport'][]
```

## ctx.mcp.registerServer() {#register-server}

注册服务器定义，列出全部定义，或按 ID 查找。`getServer()` 在 ID 未注册时返回 `undefined`。

**类型**

```ts
registerServer(spec: McpServerSpec): Disposable
servers(): readonly McpServerSpec[]
getServer(id: string): McpServerSpec | undefined
```

## ctx.mcp.listServers() {#list-servers}

`listServers()` 返回连接状态。`reconnect()` 按 ID 重新连接。`probe()` 使用传入的连接配置探测工具列表。

**类型**

```ts
listServers(): McpServerStatus[]
reconnect(id: string): Promise<void>
probe(
  spec: McpServerSpec,
  signal?: AbortSignal
): Promise<readonly McpToolInfo[]>
```

## ctx.mcp.listTools() {#list-tools}

按服务器查询工具，或汇总全部服务器的工具。指定 `signal` 可取消单个服务器的查询。

**类型**

```ts
listTools(id: string, signal?: AbortSignal): Promise<readonly McpToolInfo[]>
listAllTools(): Promise<readonly McpToolInfo[]>
```

## ctx.mcp.callTool() {#call-tool}

调用远端工具。返回的 `content` 是 JSON 值。请求正常返回时仍需检查 `isError`，远端工具可能报告了执行错误。

**类型**

```ts
callTool(
  id: string,
  name: string,
  args: JsonValue,
  signal?: AbortSignal
): Promise<{ content: JsonValue; isError?: boolean }>
```

**示例**

```ts
const result = await ctx.mcp.callTool('docs', 'search', { query: 'Session' })
if (!result.isError) console.log(result.content)
```

## ctx.mcp.readResource() {#read-resource}

按 URI 读取指定服务器的资源。一个 URI 可以返回多个内容项。

**类型**

```ts
readResource(
  id: string,
  uri: string,
  signal?: AbortSignal
): Promise<readonly McpResourceContent[]>
```
