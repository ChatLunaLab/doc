# 会话接口 {#http-sessions}

:::info 参考
会话接口由 `@chatluna/chat-web` 提供。关于请求认证、提交消息和订阅回复，请参阅以下章节。

- [请求认证](./http)
- [消息接口](./http-messages)
- [事件流](./http-streams)
:::

路径中的 `:id` 是会话日志 ID。会话 ID 可能包含特殊字符，拼接 URL 时应对它单独执行 `encodeURIComponent()`。

## GET /api/sessions {#list}

分页查询会话，按创建时间从新到旧排列。

- `origin`　按来源过滤。例如 `web` 表示网页会话。
- `q`　按标题筛选，忽略大小写。搜索消息正文请使用[会话搜索](#search)。
- `archived`　传入 `true` 查询已归档会话。默认查询未归档会话。
- `limit`　每页条数。默认 `50`，必须为正整数，大于 `200` 时按 `200` 处理。
- `cursor`　上一页返回的 `nextCursor` 字符串。首次查询省略。

```sh
curl -H "Authorization: Bearer $CHATLUNA_TOKEN" \
  'http://127.0.0.1:5028/api/sessions?origin=web&limit=10'
```

响应包含 `items` 数组。有下一页时，响应还包含 `nextCursor`。再次请求时保留筛选条件，将游标作为查询参数传回。

## POST /api/sessions/lookup {#lookup}

按 ID 一次查询多段网页会话，包括已归档的会话。例如，置顶的会话可能没有出现在当前页中，可以直接查询这些 ID。

```json
{
  "ids": ["s1", "s2"]
}
```

`ids` 接受 1 至 50 个会话 ID。返回值中的 `items` 按传入顺序排列，重复的 ID 只返回一次，找不到的会话会被跳过。

## GET /api/sessions/archived-count {#archived-count}

读取归档数量。可用 `origin` 指定来源。例如，`GET /api/sessions/archived-count?origin=web` 返回形如 `{ "count": 12 }` 的对象。

## GET /api/sessions/search {#search}

在网页会话的标题和消息中搜索 `q`。`includeArchived=true` 将归档会话也纳入搜索。`limit` 默认为 `20`，最多返回 50 项。

返回的 `items` 按匹配结果列出 `sessionId`、`title`、`matchKind` 和 `score` 等字段。命中消息时，`messageId` 可用于[定位消息](./http-messages#list)。`coverage` 给出本次扫描的会话数、总数和单个会话的消息扫描范围。

## POST /api/sessions {#create}

创建网页会话。所有请求字段均可省略。支持[幂等请求](./http#idempotency)。如果选中的[引擎](./http-models#engines)自行管理模型，即使实例尚未添加模型提供商，也可以创建会话并提交消息。

```ts twoslash
interface CreateSessionBody {
  title?: string
  engine?: string
  presetId?: string
  model?: { provider: string, model: string }
  reasoningEffort?: string
  machine?: string
  permissionMode?: 'strict' | 'lenient' | 'bypass'
}
```

```sh
curl -H "Authorization: Bearer $CHATLUNA_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"翻译"}' http://127.0.0.1:5028/api/sessions
```

**响应**　`201 Created`。`id` 可直接用于[提交消息](./http-messages#submit)。`engine` 和 `presetId` 表示本次解析的选择，`enginePinned` 和 `presetPinned` 标识是否显式指定。响应还包含 `title` 和 `createdAt`。

## POST /api/sessions/:id/title {#title}

将标题设为 `{ "title": "会议记录" }` 中的文字。服务端会去除首尾空白。空标题返回 `400`，会话不存在时返回 `404`，成功返回 `{ ok: true }`。

## POST /api/sessions/:id/fork {#fork}

从已有日志创建网页会话分支。`boundary` 是保留的日志条目数，省略时保留当前全部条目。`{ "boundary": 5 }` 保留序号 0 到 4 的条目。支持幂等请求。

[分叉能力](./agent-runtime#fork)为 `unsupported` 时，服务拒绝分叉。`head-only` 只接受日志末尾的边界。违反限制或远端分叉失败时返回 `PRECONDITION_FAILED`。

**响应**　`201 Created`。`sessionId` 是新分支 ID，`parent` 是父日志 ID，`length` 是分支日志长度。创建会话接口中的 ID 字段名为 `id`。

## POST /api/sessions/:id/compact {#compact}

对运行中的会话执行手动压缩。可选字段 `keep` 指定保留量。响应中的 `before` 和 `after` 是压缩前后的消息数。产生压缩边界时还返回 `cut.n` 和 `cut.before`。没有加载压缩服务时返回 `503 UNAVAILABLE`。

## 归档和删除 {#archive}

以下操作成功时返回 `{ ok: true }`，找不到目标时返回 `404`。

- `POST /api/sessions/:id/archive`　归档网页会话。
- `POST /api/sessions/:id/unarchive`　恢复已归档的网页会话。
- `DELETE /api/sessions/:id`　删除网页会话。

## 会话选项 {#options}

下列接口均使用 `POST`，请求体为 JSON。

- `/api/sessions/:id/model`　传入非空的 `provider` 和 `model` 字符串。返回 `{ ok: true, model }`。
- `/api/sessions/:id/preset`　传入 `presetId`。省略或留空时清除显式选择。
- `/api/sessions/:id/reasoning`　传入 `effort`。省略或留空时清除会话覆盖值。
- `/api/sessions/:id/machine`　传入非空的 `machine` 名称。
- `/api/sessions/:id/permission`　`mode` 可为 `strict`、`lenient` 或 `bypass`。省略或传空字符串时恢复默认模式。

## 其他接口 {#other}

- `GET /api/agents`　查询当前 Agent 分组。
- `POST /api/setup/session`　获取设置向导使用的会话。可指定 `title`，使用 `reset: true` 重置向导会话。
