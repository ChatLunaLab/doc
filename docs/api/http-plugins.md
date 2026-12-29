# 插件接口 {#http-plugins}

:::info 参考
`/api/commands` 列出 Koishi 注册的指令。平台目录接口使用 Satori 的账号和事件标识。相关类型见以下文档。

- [Koishi 指令](https://koishi.chat/zh-CN/api/core/command.html)
- [Satori 会话对象](https://satori.chat/zh-CN/sdk/session.html)
:::

下列路由由对应插件注册。实际可用的路径取决于实例已启用的插件。除非另有说明，访问 `/api` 下的受保护路径时需要携带[认证请求头](./http)。

## POST /api/action/:name {#action}

执行 [WebUI 操作](./webui#action)。请求体直接传入操作的输入数据。服务端按注册时的 `input` 构型校验，再将数据和调用者信息交给处理函数。

- 操作返回值为 `undefined` 时响应 `204 No Content`。其余成功结果直接作为 JSON 返回。
- 找不到操作时返回 `404`，参数校验失败时返回 `400`。
- 写操作支持 `Idempotency-Key`。声明了 `readOnly: true` 的操作跳过幂等缓存。

## WebUI 订阅 {#socket}

`/api/webui/socket` 是 WebSocket 端点。控制台通过该连接订阅共享状态，接收入口变化、快照和增量更新。协议流程见 [WebUI 状态同步](/architecture/webui)。

## 交互请求 {#interaction}

- `GET /api/interaction/pending` 按 `routeId` 或 `interactionId` 查询待处理请求。省略两者时返回空列表。
- `POST /api/interaction/answer` 传入 `routeId` 和 `answer` 提交回答。
- `POST /api/interaction/action` 传入 `interactionId`、`routeId` 和 `action` 处理组件操作。

## 内嵌组件 {#widgets}

- `GET /api/widget-config` 读取内嵌组件配置。
- `GET /api/widgets/:id` 读取组件。`readonly=1` 请求只读版本。`GET /api/widgets/:id/download` 下载对应内容。

## MCP 应用 {#mcp-apps}

- `GET /api/mcp-apps/:server/resource` 通过 `uri` 指定要读取的资源。
- `POST /api/sessions/:id/mcp-apps/call` 调用会话中的 MCP 工具。请求体包含 `server`、`tool` 和 `arguments`。

## 平台目录 {#platform}

- `GET /api/koishi/entities` 按 `kind` 查询目录，取值为 `guild`、`channel` 或 `user`。指定 `scope` 时只允许 `friends`。
- `GET /api/koishi/entity` 传入 `kind`、`platform`、`selfId` 和 `id` 查询单个实体。没有名称和头像可返回时，响应为 `null`。
- `GET /api/commands` 列出实例当前注册的指令。

## 文件资源 {#files}

- `GET /files/:name` 按[临时文件](./files)返回的文件名或 ID 读取数据，默认允许公开访问。
- `GET /api/files/ref` 传入经过 URL 编码的 `ref` 参数，读取 `storage://`、`preset-file://` 或[插件提供的文件引用](./runtime-events#ai-resolve-file)。此接口需要认证。

这两个接口都支持单个字节范围。例如，发送请求头 `Range: bytes=0-255` 可以读取文件的前 256 个字节。有效的范围请求返回 `206`，范围无效时返回 `416`。文件不存在或已过期时返回 `404`。

## 工作区文件 {#workspace}

- `GET /api/machines` 读取工作区机器列表。
- `GET /api/fs-workspace/raw` 读取 `path` 指定的文件。可以用 `machine` 和 `sessionId` 指定工作区。传入 `download=1` 时，浏览器会下载该文件。

网页聊天通过第二个接口预览图片或播放音视频。这个接口接受登录会话的 Cookie 或 Bearer 令牌。如果只指定起始位置，例如 `Range: bytes=0-`，一次最多返回 4 MiB。

## 数据导出 {#exports}

- `GET /api/presets` 列出预设。`GET /api/presets/:id/download` 下载托管预设的源文件。
- `GET /api/usage/export.csv` 导出用量记录。

## 数据管理 {#database}

数据管理插件通过 `GET /api/database/tables` 返回可访问的表。`POST /api/database/tables/:name/query` 查询指定表。行操作共用 `/api/database/tables/:name/rows` 路径。

- `POST` `row` 为待插入的字段对象。
- `PATCH` `pk` 指定主键，`patch` 指定要修改的字段。
- `DELETE` `pk` 指定要删除的记录。

操作受表结构、字段可见性和主键约束。
