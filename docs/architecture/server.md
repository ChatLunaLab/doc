# HTTP 服务 {#server}

`@cordisjs/server` 负责监听网络端口。`@chatluna/server` 在同一个服务器上提供访问控制、HTTP 响应和服务端推送事件 (SSE) 的公共实现。网页聊天、控制台和文件服务各自注册路由。默认实例监听 `127.0.0.1:5028`。

## 请求认证 {#authentication}

默认实例清单把 `/api` 和 `/console` 加入受保护的路径前缀。`/api/auth/login` 和 `/api/health` 是公开路径。匹配前缀时会检查路径分隔符，所以 `/api` 的规则会覆盖 `/api/sessions`，不会因为开头几个字符相同就覆盖 `/apiary`。

受保护的 API 请求通过 `Authorization: Bearer …` 提供凭据。登录时服务器还会写入带有 `HttpOnly` 和 `SameSite=Strict` 的 `chatluna_session` Cookie，以便页面导航等无法自定义请求头的场景验证会话。认证中间件会等待 [`authenticate()`](/api/server#authenticate) 完成，再把请求交给对应的路由处理函数。插件如果使用其他 API 前缀，可以在自己的生命周期内通过 [`protect()`](/api/server#protect) 注册这个前缀。

[检查登录会话](/api/http#session)时，已有会话的 Cookie 只保留原来的剩余有效期。退出登录会更新实例保存的会话版本，使此前签发的登录会话一同失效。

## 会话事件流 {#streams}

```mermaid
sequenceDiagram
  participant C as 网页聊天
  participant H as SessionStreamHub
  participant L as 会话日志
  C->>H: 重连 events，已收到序号 41
  H->>L: 从序号 42 读起
  L-->>H: 已提交的条目
  H-->>C: 回放条目并继续订阅
  C->>H: 连接 live
  H-->>C: 当前回合快照
  H-->>C: 生成中的内容增量
```

网页聊天使用两条 SSE 连接。`/events` 以日志序号为恢复游标，`/live` 传输当前生成尝试的快照和增量。断线后，客户端先补齐已提交的日志，再恢复实时状态。

[`SessionStreamHub`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/web/src/streams/hub.ts) 按会话 ID 管理 `SessionStream`。例如，两个浏览器同时打开同一段对话时，各自建立一对连接。服务端只在这份会话日志上注册一个 `entry` 监听器，将新增条目的通知交给两个浏览器各自的 `SessionReplay`。

### 事件流 {#events}

`GET /api/sessions/:id/events` 使用 `sessionId:n` 作为事件 ID。`n` 是日志条目的序号。下面节选了一次断线后的重连请求。

```http
GET /api/sessions/s1/events HTTP/1.1
Accept: text/event-stream
Last-Event-ID: s1:41
```

服务器从 `42` 开始读取。解析时取最后一个冒号作为分隔符，因为会话 ID 本身可以包含冒号。只有会话 ID 相同且序号为非负整数时才采用这个值，否则尝试读取 `since` 参数。两者都没有提供时从 0 开始。

如果 Agent 已经打开，且要读取的位置仍在内存窗口中，就直接读取内存。否则通过只读视图访问存储。默认一次最多回放 2000 个事件。超过上限时，服务器发送 `truncated` 并保留最近的部分，客户端可以通过 `/messages` 重新取得消息列表。

每个 [`SessionReplay`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/web/src/streams/replay.ts) 单独记录下一条要发送的序号。连接的写入缓冲区已满时，只暂停这条连接的回放。收到 `drain` 通知后，服务从该连接的游标继续读取。最后一条回放连接关闭时，服务会移除日志监听器。

SSE 每 15 秒发送一次心跳注释。注释没有事件 ID，因此不会改变客户端的恢复位置。

### 实时流 {#live}

`GET /api/sessions/:id/live` 在连接时发送 `snapshot`，之后推送回合变化和生成中的内容。`attemptId` 用于区分请求尝试，`revision` 标识这次实时更新的版本。它与日志序号属于不同的编号空间。

[`SessionStream`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/web/src/streams/session.ts) 在内存中维护正在进行的回合、已生成的内容和工具进度。即使所有浏览器都断开了连接，服务仍会更新当前尝试的快照。重新打开对话时，客户端可以直接显示已生成的部分。

[实时快照](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/web/src/streams/live.ts)按内容块索引合并增量，按 `toolCallId` 合并进度。超过[内容块或文本上限](/api/http-streams#live)时，`LiveAttempt` 会清空快照并设置 `truncated`，避免客户端把缺少起始标记的半段内容当成完整回复。

每条实时连接都有自己的 `LiveOutput`。连接暂时写满时，`LiveOutput` 会跳过后续的文本增量和工具进度，继续发送回合开始和结束等事件。连接恢复写入后，如果有丢弃的增量，服务会发送 `lagged`。收到 `lagged` 后，可以重新连接 `/live` 取得当前快照。断线期间已经写入的消息则通过 `/events` 补齐。其他连接仍按原来的进度接收更新。

## 重复请求 {#idempotency}

使用 `IdempotencyStore` 的写接口以调用者、动作和 `Idempotency-Key` 组成查询键。第一次调用会立即保存执行中的 Promise。第二个相同请求即使在第一次完成前到达，也可以等待同一份结果。

失败时删除记录，成功后默认保留 10 分钟。存储在内存中，最多保留 512 项。重启进程或记录被淘汰后，重复提交就可能重新执行。没有提供键的请求直接运行。

接口清单见 [HTTP API](/api/http)。实现见[认证入口](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/server/core/src/index.ts)、[HTTP 请求处理](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/server/core/src/http.ts)、[SSE 编码](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/server/core/src/sse.ts)与[会话事件分发](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/web/src/streams/session.ts)。
