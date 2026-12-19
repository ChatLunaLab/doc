# HTTP API

HTTP 服务由 `ctx.chatluna_server`（`@chatluna/server`）承载，默认监听单端口 `127.0.0.1:5028`。会话、模型、文件、WebUI 状态同步及插件路由均挂载在同一端口上。

## 鉴权健康检查

默认情况下，仅 `/api/auth/login` 与 `/api/health` 放行匿名访问（可通过 `publicPaths` 配置），其余 `/api/*` 请求均需携带 `Authorization: Bearer <token-or-session>` 请求头。

| 方法与路径 | 说明 |
| :--- | :--- |
| `POST /api/auth/login` | 校验访问令牌，签发长期会话（默认有效期 `sessionTtl: 2592000` 秒）并写入 `HttpOnly` Cookie |
| `GET /api/auth/session` | 刷新并检查当前登录会话及令牌来源（`config` / `env` / `file`） |
| `POST /api/auth/logout` | 注销当前会话 Cookie |
| `POST /api/auth/token` | 验证当前口令后更换文件模式访问令牌（需满足强口令规则） |
| `GET /api/health` | 返回 `{ ok: true, name: 'chatluna', version }` 存活状态（默认放行） |

### 响应格式错误信封

- 请求成功时直接返回资源 JSON，无额外包装。
- 请求失败时返回标准错误信封：`{ code, message, details? }`，常见状态码对应：`INVALID_ARGUMENT`（400）、`UNAUTHORIZED`（401）、`FORBIDDEN`（403）、`NOT_FOUND`（404）、`CONFLICT`（409）、`PRECONDITION_FAILED`（412）、`RATE_LIMITED`（429，同一 IP 10 分钟失败满 10 次触发）、`UNAVAILABLE`（503）、`INTERNAL`（500）。

## 会话消息

由 `@chatluna/chat-web` 提供，用于网页工作台及外部 API 驱动对话：

| 方法与路径 | 说明 |
| :--- | :--- |
| `GET /api/agents` | 列出当前在线的 Agent 分组 |
| `GET /api/sessions` | 分页获取会话列表（支持 `origin`、`archived`、`cursor`、`limit`） |
| `GET /api/sessions/search` | 基于 `@chatluna/search-text` BM25 检索会话标题与内容（支持 `q`、`includeArchived`、`limit`） |
| `POST /api/sessions` | 创建网页会话（支持 `title`、`presetId`、`engine`、`model`、`machine`、`permissionMode`），返回 `201` |
| `POST /api/setup/session` | 创建或重置初始化向导对话会话 |
| `DELETE /api/sessions/:id` | 删除网页会话 |
| `POST /api/sessions/:id/archive` / `unarchive` / `title` | 归档、恢复归档或重命名网页会话 |
| `GET /api/sessions/:id/messages` | 分页读取模型可见消息视图（支持 `before`、`around`、`includeInternal=1`） |
| `POST /api/sessions/:id/messages` | 提交文本、内容块或表单上传文件（返回 `202`） |
| `GET /api/sessions/:id/request/:seq` | 本地重建指定序号轮次的请求快照（不调用模型） |
| `POST /api/sessions/:id/retry` | 重试指定消息或上一轮输出（返回 `202`） |
| `GET` / `POST /api/sessions/:id/aside` | 检查是否可用旁路提问，或发起短时旁路提问 |

`POST /api/sessions`、`POST /api/sessions/:id/messages`、`fork`、`retry`、`aside`、`steer` 均支持 `Idempotency-Key` 请求头；服务端内存级 `IdempotencyStore`（10 分钟 TTL，最多 512 条）对同键并发与重复提交返回同一结果。

## 实时流

| 方法与路径 | 说明 |
| :--- | :--- |
| `GET /api/sessions/:id/events` | Durable SSE 已落盘事件流，支持 `Last-Event-ID`（格式 `sessionId:n`）或 `?since=` 断线续传，每 15 秒发送 `: ping` 心跳 |
| `GET /api/sessions/:id/live` | Live SSE 实时流式输出帧（如未落盘流式片段与状态快照），断线后需先通过 `/events` 补齐已提交条目 |
| `WS /api/webui/socket` | WebUI `LiveHub` 双向通道，用于推送 `entry:init` 图谱更新与状态订阅帧 |

## 会话控制

| 方法与路径 | 说明 |
| :--- | :--- |
| `POST /api/sessions/:id/steer` | 插话：将文本以立即合入方式投递给当前运行中的 Agent（返回 `202`） |
| `POST /api/sessions/:id/cancel` | 中止当前正在进行的生成 |
| `POST /api/sessions/:id/fork` | 从 `boundary` 指定位置分叉创建新会话（返回 `201`） |
| `POST /api/sessions/:id/compact` | 手动触发压缩（可选 `keep`），未加载压缩服务时返回 `503 UNAVAILABLE` |
| `POST /api/sessions/:id/model` | 切换会话模型（JSON 体 `{ provider, model }`） |
| `POST /api/sessions/:id/preset` / `reasoning` / `machine` / `permission` | 切换会话预设、推理深度、执行机器或权限模式（`strict` / `lenient` / `bypass`） |
| `GET /api/commands` | 查询当前实例注册的全部 Koishi 聊天指令元数据 |

## 模型引擎

| 方法与路径 | 说明 |
| :--- | :--- |
| `GET /api/models/providers` | 获取已激活提供商与可配置提供商清单 |
| `GET /api/models` | 获取可用模型列表与当前默认模型 |
| `GET /api/models/catalog` | 获取模型目录 |
| `POST /api/models/discover` | 向指定地址探测并拉取可用模型列表（JSON 体 `{ provider, baseURL, apiKey? }`） |
| `GET /api/engines` | 获取非隐藏引擎及各引擎支持的预设列表 |

## 文件插件接口

| 方法与路径 | 提供方 | 说明 |
| :--- | :--- | :--- |
| `GET /files/:name` | `@chatluna/storage-files` | 按文件名读取去重附件（带 `nosniff` 与沙箱 CSP 响应头） |
| `POST /api/action/:name` | `@chatluna/ui-server` | 执行 WebUI 插件注册的动作 RPC（支持 `Idempotency-Key`） |
| `GET /api/presets`、`/api/presets/:id/download` | `@chatluna/preset-webui` | 列出预设与下载托管预设源文件 |
| `GET /api/koishi/entities`、`/api/koishi/entity` | `@chatluna/routing` | 查询 Satori 群组、频道、用户或单个实体资料 |
| `GET /api/widgets/:id`、`/api/mcp-apps/:server/resource` | `@chatluna/interaction-web` | 沙箱内联微件与 MCP Apps `ui://` 资源读取 |
| `GET /api/usage/export.csv` | `@chatluna/usage-webui` | 导出用量统计 CSV |

## 相关页面

- [观测存储](/architecture/storage)：查看单端口 HTTP 服务、Durable SSE 与 LiveHub 工作机制。
- [命令行](./cli)：查看聊天平台内置指令与启动器命令。
