# 认证服务 {#server}

:::info 参考
`ctx.chatluna_server` 由 [`@chatluna/server`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/server/core/src/index.ts) 提供。

- [请求认证](./http)
:::

`ctx.chatluna_server` 提供实例的访问认证和幂等请求存储。插件使用 `ctx.server` 注册具体的 HTTP 路由。

## ctx.chatluna_server.isProtected() {#is-protected}

判断路径是否需要认证。路径前缀按完整分段匹配。

**类型**

```ts
isProtected(path: string): boolean
```

**示例**

```ts
ctx.chatluna_server.isProtected('/api/sessions') // 默认清单下为 true
ctx.chatluna_server.isProtected('/api/health')   // false
```

## ctx.chatluna_server.authenticate() {#authenticate}

`authenticate()` 检查当前请求的认证信息。`verifyCookie()` 只检查会话 Cookie，返回布尔值。

**类型**

```ts
authenticate(req: Request): void
verifyCookie(req: Request): boolean
```

## ctx.chatluna_server.publicPath() {#public-path}

将路径加入公开路径集合。返回的函数可以撤销注册。公开路径允许匿名访问。

**类型**

```ts
publicPath(path: string): () => boolean
```

## ctx.chatluna_server.signIn() {#sign-in}

在响应中写入登录会话 Cookie，返回会话凭据和过期时间。调用方需要先完成身份验证。

**类型**

```ts
signIn(res: Response): { session: string; expiresAt: number }
```
