# 事件流 {#http-streams}

:::info 参考
网页聊天使用服务器发送事件 (SSE) 推送会话更新。关于请求认证和连接管理，请参阅以下章节。

- [请求认证](./http)
- [HTTP 服务](/architecture/server)
:::

网页会话提供两种服务器发送事件流 (SSE)。`events` 按日志序号传输已提交的记录。`live` 用于显示生成中的内容。两者都要求 [Authorization 请求头](./http)，响应类型为 `text/event-stream`。

## GET /api/sessions/:id/events {#events}

按日志顺序发送已提交的条目。首次连接省略游标时，从序号 `0` 开始读取。每个条目的事件 ID 由日志 ID 和序号组成，例如 `s1:42`。

```sh
curl -N -H "Authorization: Bearer $CHATLUNA_TOKEN" \
  "http://127.0.0.1:5028/api/sessions/$SESSION_ID/events?since=42"
```

该请求从序号 `43` 开始。传入匹配当前会话的 `Last-Event-ID` 请求头时，服务端优先使用该头中的序号。解析器从最后一个冒号处分隔 ID 和序号。

**事件类型**

- `message`　包含归一化后的消息和序号 `seq`。
- `internal`　隐藏的内部通知只发送序号、时间等元数据。客户端仍应推进游标。
- `cut`　会话压缩边界。
- `mark` 类型的条目使用标记名作为事件名，`data.type` 也使用该名称。
- `truncated` 表示待补发的条目超过 `maxReplayEvents` 的限制，默认每次最多补发 2,000 条。`from` 是跳过的第一条日志的序号，`dropped` 是跳过的条数。此时应重新读取[消息快照](./http-messages#list)，再从新的日志位置订阅。

## GET /api/sessions/:id/live {#live}

连接建立后首先收到 `snapshot`。快照包含 `sessionId`、`streamEpoch`、`attempt`、`turn` 和 `startedAt`。当前没有进行中的请求时，`attempt` 可以为 `null`。

`attempt.parts` 保存这次尝试已经生成的内容块，`attempt.toolUpdates` 保存最近 128 个工具调用各自的最新进度。每次尝试最多保留 256 个内容块，增量文本合计上限为 1,048,576 个 UTF-16 码元。超出任一上限后，`attempt.truncated` 为 `true`，快照会清空内容块和工具进度。此时请从[事件流](#events)读取最终写入的消息。

`turn/start` 和 `turn/end` 标记回合的开始和结束。一次回合可以有多次模型请求，`agent/assistant-settled` 表示其中一次尝试已经结束。`session/title` 通知客户端更新会话标题。

`agent/assistant-stream` 携带生成中的内容。`attemptId` 标识请求尝试，`revision` 描述对应实时状态的版本。某个客户端读取过慢时，服务端会跳过该连接后续的文本增量和工具进度。连接恢复写入后，`lagged` 事件的 `dropped` 字段给出跳过的事件数。此时应重新连接 `/live` 获取快照。

`agent/tool-update` 携带工具的实时状态。客户端用 `attemptId` 找到生成中的回复，再按 `update.toolCallId` 合并同一次调用的标题、状态、输入和输出。`status` 可以是 `pending`、`running`、`done` 或 `error`。工具的最终结果从持久化事件流读取。

## 断线续传 {#resume}

1. 每处理完一条持久化事件，按会话保存它的完整 `id`。
2. 重新连接 `events`，在 `Last-Event-ID` 中传入最后处理成功的 ID。按 `sessionId` 和 `seq` 去重。
3. 重新连接 `live`，用新的 `snapshot` 恢复正在生成的内容。`revision` 只在实时流中使用。

服务端每隔 15 秒发送一行 `: ping` 作为心跳。以冒号开头的 SSE 注释不会推进游标。浏览器原生 `EventSource` 无法直接设置 Bearer 请求头，可以使用 `fetch()` 读取响应流。
