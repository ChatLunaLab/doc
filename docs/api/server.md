# 认证服务 {#server}

:::info 参考
`ctx.chatluna.server` 由 [`@chatluna/server`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/server/core/src/index.ts) 提供。

- [请求认证](./http)
:::

`ctx.chatluna.server` 提供实例的访问认证和幂等请求存储。插件使用 `ctx.std.server` 注册具体的 HTTP 路由。

## ctx.chatluna.server.isProtected() {#is-protected}

判断路径是否需要认证。先检查完整路径是否公开，再按路径分段匹配受保护的前缀。两项检查都忽略大小写。

**类型**

```ts twoslash
interface ChatLunaServer {
// ---cut---
isProtected(path: string): boolean
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/server'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.chatluna.server.isProtected('/api/sessions') // 默认清单下为 true
ctx.chatluna.server.isProtected('/api/health')   // false
```

## ctx.chatluna.server.protect() {#protect}

为一个路径前缀启用 Bearer 认证。默认情况下，`/api` 已受保护。插件在其他路径下提供接口时，可以在 `apply` 中注册自己的前缀。

```ts twoslash
interface ChatLunaServer {
// ---cut---
protect(prefix: string): () => boolean
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/server'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.effect(() => ctx.chatluna.server.protect('/observatory-api'))
```

现在，`/observatory-api` 和 `/observatory-api/status` 都需要提供凭据。`protect()` 返回的函数用于撤销注册。这里将它交给 `ctx.effect()`，插件卸载时会自动调用。

## ctx.chatluna.server.authenticate() {#authenticate}

异步校验请求头中的 Bearer 凭据。接受实例访问令牌和有效的登录会话。缺少凭据或凭据无效时抛出 `UNAUTHORIZED` 错误，触发登录频率限制时抛出 `RATE_LIMITED` 错误。

**类型**

```ts twoslash
import type { Request } from '@cordisjs/server'
interface ChatLunaServer {
// ---cut---
authenticate(req: Request): Promise<void>
// ---cut-after---
}
```

如果在自己的请求处理函数中调用这个方法，请使用 `await ctx.chatluna.server.authenticate(req)`，再读取受保护的数据。对于已经由 [`protect()`](#protect) 保护的路径，服务端中间件会先完成这一步。

## ctx.chatluna.server.verifyCookie() {#verify-cookie}

检查请求中的 `chatluna_session` Cookie。适用于页面导航等无法自行设置请求头的场景。[受保护的 HTTP 接口](./http)仍需提供 Bearer 凭据。

```ts twoslash
import type { Request } from '@cordisjs/server'
interface ChatLunaServer {
// ---cut---
verifyCookie(req: Request): boolean
// ---cut-after---
}
```

## ctx.chatluna.server.publicPath() {#public-path}

将一个完整路径加入公开路径集合。返回的函数可以撤销注册。例如，验证码登录插件使用此方法公开[登录接口](./http#code)。

**类型**

```ts twoslash
interface ChatLunaServer {
// ---cut---
publicPath(path: string): () => boolean
// ---cut-after---
}
```

## ctx.chatluna.server.signIn() {#sign-in}

在响应中写入登录会话 Cookie，返回会话凭据和过期时间。调用方需要先完成身份验证。

**类型**

```ts twoslash
import type { Response } from '@cordisjs/server'
interface ChatLunaServer {
// ---cut---
signIn(res: Response): { session: string; expiresAt: number }
// ---cut-after---
}
```

## ctx.chatluna.server.syncSession() {#sync-session}

将已通过认证的请求同步为浏览器 Cookie。传入登录会话时，沿用原会话和剩余有效期。传入实例访问令牌时，服务端签发一个新会话。

```ts twoslash
import type { Request, Response } from '@cordisjs/server'
interface ChatLunaServer {
// ---cut---
syncSession(req: Request, res: Response): void
// ---cut-after---
}
```

**参考** [检查登录会话](./http#session)
