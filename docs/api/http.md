# 请求认证 {#http}

:::info 参考
实例认证由 `@chatluna/server` 提供。完成认证后，可以通过以下接口访问会话。

- [会话接口](./http-sessions)
- [消息接口](./http-messages)
- [事件流](./http-streams)
- [HTTP 服务](/architecture/server)
:::

默认实例监听 `http://127.0.0.1:5028`。受保护的 HTTP 接口使用 `Authorization: Bearer <凭据>`。凭据可以是实例访问令牌，也可以是登录接口签发的会话凭据。事件流同样要求此请求头。

```sh
curl http://127.0.0.1:5028/api/health
curl -H "Authorization: Bearer $CHATLUNA_TOKEN" http://127.0.0.1:5028/api/sessions
```

示例中的 `CHATLUNA_TOKEN` 为调用端保存的访问令牌。登录会话的有效期与[聊天会话](./http-sessions)的保留时间分别管理。

## GET /api/health {#health}

检查实例是否可达。默认允许匿名访问。成功返回 `200`，响应包含 `ok: true`、`name: "chatluna"` 和 `version`。

## POST /api/auth/login {#login}

校验访问令牌。默认允许匿名请求。请求体为 JSON。

```ts twoslash
interface LoginBody {
  token: string
}

interface LoginResult {
  session: string
  expiresAt: number
}
```

`expiresAt` 是以毫秒为单位的 Unix 时间戳。默认有效期为 30 天。服务端还会写入带有 `HttpOnly` 和 `SameSite=Strict` 的 Cookie。访问受保护的 `/api` 接口时，仍需将 `session` 放入 Bearer 请求头。

空令牌返回 `400`，令牌错误返回 `401`。同一来源在 10 分钟内累计 10 次失败后会受到速率限制。

## GET /api/auth/session {#session}

检查当前凭据并同步会话 Cookie。返回 `{ source }`，值为 `config`、`env` 或 `file`，分别表示插件配置、环境变量和实例令牌文件。

使用会话凭据请求时，Cookie 沿用该会话的过期时间。使用实例访问令牌请求时，服务端会签发一个新的登录会话。

## POST /api/auth/logout {#logout}

撤销实例已签发的**所有登录会话**，清除当前浏览器的登录 Cookie，返回 `{}`。其他设备使用旧会话再次请求时需要重新登录。实例访问令牌仍然有效。

## POST /api/auth/token {#token}

更换文件模式的访问令牌。`current` 填入当前访问令牌，`next` 填入新令牌。当前令牌校验失败时返回 `403`。当访问令牌由环境变量或插件配置指定时，接口返回 `412`。修改成功后旧会话失效，服务端签发新会话，响应结构与 [login](#login) 相同。

## 验证码登录 {#code}

启用设置向导的验证码登录插件后，以下路径会加入公开路径集合。

- `GET /api/auth/code` 查询验证码登录状态及可选目标。
- `POST /api/auth/code/send` 按请求体中的 `target` 发送验证码。验证码在 5 分钟内有效。
- `POST /api/auth/code/verify` 校验请求体中的 `code`，成功时返回新会话。

## 幂等请求 {#idempotency}

创建会话、创建分支、提交消息、重试、旁路提问、插话以及 WebUI 写操作支持 `Idempotency-Key` 请求头。为每次新操作生成不同的键，网络中断后重试同一次操作时复用原键。

服务端按调用方、操作名和键值查找结果。相同键的并发请求共享一次执行。成功结果默认在内存中保留 10 分钟，最多保留 512 项。执行失败时移除对应条目。请求体不参与键值计算，修改参数后应使用新键。

## 错误响应 {#errors}

错误响应包含稳定的 `code`、可读的 `message` 和可选的 `details`。调用方可按 `code` 分支处理。

```json
{ "code": "INVALID_ARGUMENT", "message": "limit must be a positive integer" }
```

- `400`　`BAD_REQUEST` 或 `INVALID_ARGUMENT`，请求格式或参数不符合要求。
- `401`　`UNAUTHORIZED`，未提供有效凭据。
- `403`　`FORBIDDEN`，当前请求未获授权。
- `404`　`NOT_FOUND`，找不到指定资源。
- `409`　`CONFLICT`，写入与当前状态冲突。
- `412`　`PRECONDITION_FAILED`，操作的前置条件未满足。
- `429`　`RATE_LIMITED`，触发频率限制。
- `500`　`INTERNAL`，服务端执行出错。
- `501`　`NOT_IMPLEMENTED`，当前实现不支持该操作。
- `503`　`UNAVAILABLE`，所需服务不可用。
