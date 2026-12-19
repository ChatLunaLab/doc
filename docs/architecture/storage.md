# 观测存储

ChatLuna v2 将状态持久化、大对象外置、因果观测、用量账本与双面 WebUI 统一部署在单个运行时进程内：结构化业务数据由 Minato 数据库托管，大型二进制与快照落盘到文件系统，全部 HTTP、SSE 与 WebSocket 通信共用端口 `5028`。

## 存储分层设计

不同数据的读写模式差异极大（会话日志持续追加、附件需要去重、凭据需要高隔离权限），因此系统按职责划分为四层存储：

| 层级 | 存储介质与包 | 关键机制 |
| :--- | :--- | :--- |
| **主数据库** | Minato DB（默认 `@cordisjs/plugin-database-sqlite`，可选 PostgreSQL） | SQLite 通过 `@chatluna/patchbay` 默认开启 `WAL` 与 `synchronous=FULL` 保证崩溃安全；高并发多会话部署可无代码迁移至 PostgreSQL |
| **会话溢出** | `data/chatluna/blobs/`（`BlobStore`） | 系统提示词、工具声明及超过 `64 KiB` 的条目负载按 SHA-256 内容寻址写盘，数据库仅存引用，支持并发只读重建而无数据库行膨胀 |
| **临时文件** | `data/chatluna/temp/` + `chatluna_files`（`@chatluna/storage-files`） | 聊天图片与附件按内容哈希去重，续期访问计数并通过 `/files/:name` 提供沙箱 CSP 下载，后台按 `cleanupInterval`（默认 `600` 秒）清理过期条目 |
| **凭据快照** | `.secret-key`、`auth.json`、`config-snapshots/` | 平台与机器密钥加密隔离；`chatluna.yml` 每次写入保留一份原子快照（默认 `10` 份）供 Supervisor 恢复 |

## 因果轨迹账本

观测子系统通过同一棵 Span 树把「一次消息触发 → 多次模型请求 → 工具调用 → 权限审批 → 费用账单」串成完整的因果链：

- **因果 Span 树（`ctx.trace`）**：`ctx.trace.span(ctx, ...)` 自动继承当前上下文中的父 Span，将请求链路写入 `chatluna_trace_spans` 表（默认保留 `90` 天），并支持 `@chatluna/trace-jsonl` 与 `@chatluna/trace-otel` 导出。脱敏后的原始提供商请求/响应尝试按需关联落盘，支持在控制台「轨迹」页本地回放或重建任意轮次请求。
- **用量账本（`@chatluna/trace-billing`）**：在模型调用 `after` 阶段把供应商响应归一化为五类 Token（`inputTokens` 未缓存输入、`cacheReadTokens`、`cacheWriteTokens`、`outputTotal`、`reasoningTokens`），连同首字耗时（`ttftMs`）、估算微美元成本（`costMicrousd`）写入明细表 `chatluna_usage` 及日汇总表 `chatluna_usage_daily`。这份数据同时反哺 `compaction-cache` 学习各模型的实际前缀缓存有效期。

## 单端口协议路由

全树所有 HTTP 与长连接入口均挂载于单个 `@cordisjs/plugin-server`（默认 `127.0.0.1:5028`，由 `host` 控制远程绑定）：

```mermaid
flowchart LR
    Client["浏览器 / 桌面端 / 外部 SDK"] -->|"端口 5028"| Auth["@chatluna/server<br/>Bearer + Session Cookie + IdempotencyStore"]
    Auth -->|"/api/sessions/:id/events"| Durable["Durable SSE (sessionId:n 游标断线续传)"]
    Auth -->|"/api/sessions/:id/live"| Live["Live SSE (未落盘流式帧与状态快照)"]
    Auth -->|"/api/webui/socket · /api/action/:name"| LiveHub["LiveHub 状态订阅与动作 RPC"]
    Auth -->|"/files/:name"| Files["去重附件服务 (nosniff + sandbox CSP)"]
    Auth -->|"/cordis"| CordisUI["@chatluna/ui-cordis (官方控制台)"]
    Auth -->|"/"| WebUI["@chatluna/ui-server (Importmap + SPA)"]
```

- **双流协同（Durable + Live）**：`/events` 推送已提交进 `Session` 的条目，客户端断线重连后携带 `Last-Event-ID`（`sessionId:n`）即可无损补齐；`/live` 推送正在流式生成中的增量片段，重连时先拉 `/events` 对齐已提交序号，再消费实时快照。
- **防重放幂等**：`IdempotencyStore` 在内存中保留 `10` 分钟窗口（最多 `512` 条），使重试的发消息、分叉与动作请求只执行一次。

## WebUI 双面架构

控制台由 `@chatluna/ui-server` 与 `@chatluna/ui-client` 构成，目的是让**任何插件都能在运行时动态注册前端页面与插槽，而无需整体重新打包前端**：

1. **双面插件约定（Dual-face）**：每个 `-webui` 插件同时携带服务端（`src/`）与前端（`client/`）。服务端加载时调用 `ctx.chatluna_webui.addEntry()` 登记入口脚本与主题，卸载时由延迟防抖窗口回收并广播 `entry:init` 通知浏览器移除。
2. **原生 Importmap 打包**：生产构建时，插件前端只编译自身的业务代码与样式（`client.js` / `client.css`），`React` 等共享库由宿主 `index.html` 通过 `<script type="importmap">` 与 `<link rel="modulepreload">` 统一注入；所有版本化静态资源（`-/version/` 与 `plugins/<id>/<rev>/`）附带 `immutable` 缓存头，由服务端内存级 Brotli/Gzip 压缩器与 Service Worker 协同加速。
3. **LiveHub 状态通道**：服务端通过 `LiveHub`（`/api/webui/socket`）向订阅客户端节流推送状态快照（`state`），前端写操作通过 `POST /api/action/:name`（带 Schema 校验与幂等键）提交。开发模式下自动挂载 Vite 中间件，直接对 `client/` 源码提供 HMR 热更新。

## 相关页面

- [启动引导](./boot)：了解 `host` 远程访问开关、`5028` 端口配置与配置快照恢复。
- [桌面客户端](./desktop)：了解 Electron 如何通过 `persist:instance-<id>` 与 `chatluna-bg://` 接入这套 WebUI。
- [HTTP API 参考](/api/http)：查看完整的认证、REST、SSE 与错误信封契约。
