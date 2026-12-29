# 更新已有插件 {#updating-plugins}

如果你已经编写了一个 ChatLuna v2 插件，可以在升级到 [v2.0.0-alpha.2](/releases/v2.0.0-alpha.2.md) 时对照本页更新它的依赖和接口调用。

## 查看依赖版本 {#versions}

ChatLuna 的各个包独立发布。例如，在同一份[项目模板](./setup#project-structure)中，启动器的版本是 `2.0.0-alpha.2`，`@chatluna/server` 的版本是 `2.0.0-alpha.1`，而 `@chatluna/schema` 的版本是 `2.0.0-alpha.0`。

在项目根目录执行以下命令，可以查看项目中实际安装的版本，以及哪些包依赖它们。

```sh
yarn why chatluna
yarn why @chatluna/server
```

如果旧项目通过 `vendor/` 中的压缩包引用了内置插件，可以将自己编写的插件复制到[新项目](./setup)的 `external/` 目录中。把插件 `package.json` 中指向这些压缩包的依赖改成对应的 npm 版本，再运行 `yarn install`。发布前，记得在 [`peerDependencies`](./publish#peer-dependencies) 中注明插件支持的 ChatLuna 版本。

## 异步服务 {#async-services}

从 `@chatluna/server@2.0.0-alpha.1` 开始，[`authenticate()`](/api/server#authenticate) 返回 `Promise<void>`。如果插件在自己的 HTTP 处理函数里检查身份，**一定要等认证完成后再读取数据**。

例如，下面的接口返回当前实例中问候插件的版本。这里有两个异步操作，先校验请求，再查询已安装的依赖。

```ts{11,12}
import type { Context } from 'cordis'
import type {} from '@chatluna/runtime-packages'
import { handler, ok } from '@chatluna/server'

export const inject = ['server', 'chatluna_server', 'chatluna_installer']

export function apply(ctx: Context) {
  ctx.server.get(
    '/hello/version',
    handler(async (req, res) => {
      await ctx.chatluna_server.authenticate(req)
      const deps = await ctx.chatluna_installer.dependencies()
      ok(res, { version: deps['chatluna-plugin-hello']?.resolved })
    })
  )
}
```

认证失败时，`authenticate()` 会抛出错误。`handler()` 将错误转换为 HTTP 响应，后面的依赖查询也就不会执行了。使用默认配置时，如果没有带上凭据，请求会得到 `401`。如果路由已经由 [`protect()`](/api/server#protect) 保护，认证会在进入处理函数之前完成。

[包管理服务](/api/installer#dependencies)中的 `dependencies()`、`installed()` 和 `manifest()` 现在都返回 Promise。例如，要取得已安装的包的数量，可以这样写。

```ts
const packages = await ctx.chatluna_installer.installed()
const count = packages.length
```

## 协议类型 {#protocol}

从 `@chatluna/protocol@2.0.0-alpha.1` 开始，`jsonValueSchema` 和 `createUuidV7` 需要从各自的包中导入。只用到类型的地方仍然可以从 `@chatluna/protocol` 导入 `JsonValue`、`ConversationRoute` 和 `RouteTarget` 等类型。

```ts
import type { JsonValue } from '@chatluna/protocol'
import { jsonValueSchema } from '@chatluna/schema'
import { createUuidV7 } from '@chatluna/utils'
```

`RouteTargetSchema`、`parseRouteTarget()` 和 `@chatluna/protocol/error-schema` 已移除。插件如果接收外部输入，请根据接口接受的字段声明[配置构型](../plugin/schema)。

## 从早期源码版更新 {#source-builds}

在首个 npm 预发布版之前开发的插件，还可能用到以下接口。

### 阻止发言 {#can-speak}

[`chat/can-speak`](/api/chat-events#chat-can-speak) 的监听器原先可以返回 `false` 来阻止发言。现在要返回 `true` 或一段非空的原因。允许继续检查时，省略返回值即可。

```ts
ctx.on('chat/can-speak', ({ routeId }) => {
  if (mutedRoutes.has(routeId)) return '该会话已静音'
})
```

这里的 `mutedRoutes` 是保存已静音路由 ID 的集合。如果你的插件是调用 [`ctx.chat.canSpeak()`](/api/chat#can-speak) 查询最终结果，`true` 仍然表示允许发言。

### 监听模型请求 {#model-requests}

如果以前给 `ctx.chatluna.ask()` 传入了 `beforeDispatch`，现在可以在 `apply()` 中监听 [`ai/before-dispatch`](/api/runtime-events#ai-before-dispatch)。

```ts
ctx.on('ai/before-dispatch', ({ resolved, params }) => {
  ctx.logger.debug('%s received %d messages', resolved.model, params.messages.length)
})
```

这个监听器会收到当前上下文中发往提供商的对话请求。只关心某一次调用时，可以用 [`ctx.chatluna.chat()`](/api/chatluna#chat) 指定 `callId`，再在监听器中按 `callId` 筛选。

### 读取会话数据 {#session-data}

要读取最近的消息，请将 `recentOfConversation()` 换成 [`recent()`](/api/observer#recent)。条数上限现在通过 `limit` 选项传入。

```ts
const messages = ctx.chat_observer.recent(key, { limit: 10 })
```

[`ctx.subagents.continuable(agent)`](/api/subagents#continuable) 会从会话日志中读取委派记录。用 `await` 取得列表后，再从中选择要继续的子代理。

## 从 alpha.2 更新到开发版 {#development}

以下变动已合入 [v2.0.0-alpha.3 开发版](/releases/v2.0.0-alpha.3.md)。如果你使用的是 npm 上的 `alpha.2`，可以继续使用原有的接口。

### 工具图片压缩 {#tool-images}

开发版将同步函数 `compressToolImage()` 移到了 [`@chatluna/tool-image-compress/compress`](https://github.com/ChatLunaLab/v2/blob/fbf23bd75afc5de3e14fb44074f834a61bf4ee83/plugins/transform/tool-image-compress/src/compress.ts)。它会在调用它的进程中执行图片编码。

如果插件运行在 ChatLuna 的主进程里，可以使用两个版本都提供的 [`ToolImageCompressor`](/api/media#tool-image-compressor)，将编码交给子进程。下面的函数在插件加载时创建一个压缩器，返回一个可以多次调用的函数。

```ts
import type { Context } from 'cordis'
import { ToolImageCompressor } from '@chatluna/tool-image-compress'

export function createPreviewer(ctx: Context) {
  const compressor = new ToolImageCompressor()
  ctx.effect(() => () => compressor.close())

  return async (image: Uint8Array) => {
    const preview = await compressor.compress(image, {
      maxSide: 1024,
      quality: 80,
      minBytes: 200 * 1024
    })
    return preview?.bytes ?? image
  }
}
```

将 `@chatluna/tool-image-compress` 加入插件的依赖，在 `apply()` 里调用一次 `createPreviewer(ctx)`。如果图片已经足够小，`compress()` 会返回 `undefined`，这里直接使用原图。

### 监听会话重置 {#session-reset}

如果插件在收到 [`chat/reset`](/api/chat-events#chat-reset) 时清空自己保存的状态，请检查这段逻辑是否也适用于[空闲后自动新开的会话](/architecture/conversations#idle-reset)。

例如，手动执行 `/new -c` 和自动新开会话都会设置 `since`。如果只想在用户手动清空对话时重置角色记忆，可以使用 `since !== undefined && reason !== 'idle'` 作为条件。
