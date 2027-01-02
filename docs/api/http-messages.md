# 消息接口 {#http-messages}

:::info 参考
消息接口由 `@chatluna/chat-web` 提供。提交消息前需要取得网页会话的 ID。有关会话创建和回复订阅，请参阅以下章节。

- [创建会话](./http-sessions#create)
- [事件流](./http-streams)
- [幂等请求](./http#idempotency)
:::

向网页会话提交输入后，服务端先返回提交回执。完整回复可以从[事件流](./http-streams)或消息历史中读取。以下请求均需要 [Bearer 凭据](./http)。

## POST /api/sessions/:id/messages {#submit}

支持 JSON 和 `multipart/form-data`。下面的 `SESSION_ID` 是[创建网页会话](./http-sessions#create)返回的 `id`，作为路径参数使用时应先编码。

```sh
curl -H "Authorization: Bearer $CHATLUNA_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"text":"将明天八点开会译成英文。"}' \
  "http://127.0.0.1:5028/api/sessions/$SESSION_ID/messages"
```

**请求体**

- `text`　非空文本。纯文本以 `/` 开头时，服务端先尝试匹配指令。
- `content`　非空内容块数组，支持 `text` 和 `file`。同时提供 `content` 和 `text` 时使用 `content`。
- `submissionId`　可选的提交标识。长度为 1 到 96 个字符，只允许英文字母、数字、下划线和短横线。

```json
{
  "submissionId": "translation-1",
  "content": [{ "type": "text", "text": "明天八点开会。" }]
}
```

**附件上传**　表单至少包含一个名为 `file` 的文件项。多个附件重复使用 `file`，文本使用 `text`。服务端按表单顺序组装内容块。一次最多提交 64 个文件。文件总大小受 [`maxDownloadSize`](./defaults#attachments) 限制，默认为 200 MiB。每个普通表单字段的上限为 1 MiB。可以用 `submissionId` 传入提交标识。

```sh
curl -H "Authorization: Bearer $CHATLUNA_TOKEN" \
  -F 'text=提取图片中的文字' -F 'file=@notes.png' \
  "http://127.0.0.1:5028/api/sessions/$SESSION_ID/messages"
```

**响应**　`202 Accepted`。`accepted: true` 表示服务端已受理请求，`submissionId` 标识本次提交。`state` 描述这条输入的处理方式。

- `accepted` 表示已接收，`merged` 表示已并入当前回合，`queued` 表示已排队。正在回复时补充一条消息，后两种状态会在[聊天页](/manual/usage/chat#follow-up)显示出来。
- `cancelled` 和 `aside` 分别表示取消和旁路提问。详见[调度回执](./chat#receive)。
- 匹配指令时返回 `command`。聊天服务没有返回调度回执时返回 `discarded`。

重复提交时可以使用 [`Idempotency-Key`](./http#idempotency)。完整的回复通过[事件流](./http-streams)接收。

## GET /api/sessions/:id/messages {#list}

读取消息历史。默认从最近的消息开始，按用户提问划分回合，每页最多 50 轮。一个回合可以包含多条消息。

- `before`　非负整数，取上一页响应中的 `nextCursor`，用于读取更早的消息。
- `around`　从最新消息向前查找指定的消息 ID，最多查找 200 轮。命中时返回从目标附近一直到最新消息的连续记录。找不到时返回普通的最近一页。非空时优先于 `before`。
- `includeInternal=1`　包含内部消息。

响应中的 `messages` 按时间线排列，`length` 是日志条目总数，包含隐藏条目。返回 `nextCursor` 时，可以将它作为下一次请求的 `before`。读取到日志末尾的页面还包含会话用量摘要 `usageSummary`。

`discardedInputs` 记录丢弃的输入，`cacheBreaks` 记录提示词缓存中断信息。

## GET /api/sessions/:id/request/:seq {#request}

从日志重建模型请求，返回 `{ seq, request }`。`seq` 是非负整数。参数非法时返回 `400`，无法重建时返回 `404`。详见[模型请求重建](/architecture/reconstruction)。

## POST /api/sessions/:id/retry {#retry}

从目标用户消息之前创建分支并重新提交。可通过 `messageId` 指定目标，通过 `text` 或 `content` 修改本次输入。成功返回 `202`。使用响应中的 `sessionId` 继续订阅，原日志 ID 可能已经改变。

## POST /api/sessions/:id/steer {#steer}

向正在执行的会话提交补充文本，请求体为 `{ "text": "只输出译文。" }`。成功返回 `202` 和 `{ accepted: true }`。已经发出的模型请求会继续使用原输入。

## POST /api/sessions/:id/cancel {#cancel}

中止当前生成，返回 `{ ok: true }`。已完成的工具操作仍然生效。

## 旁路提问 {#aside}

`GET /api/sessions/:id/aside` 返回 `{ enabled }`。可用时向同一路径发送 `POST`，在 `text` 字段传入问题，长度上限为 512 个字符。该请求直接返回旁路回答。
