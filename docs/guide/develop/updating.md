# 更新已有插件 {#updating-plugins}

如果你在维护自己编写的插件，可以先在[更新日志](/releases/)中查看目标版本的接口变更，再对照下文调整代码。在控制台中更新已安装的插件，请参阅[插件市场](/manual/usage/plugins#updating-plugins)。

## 查看依赖版本 {#versions}

在项目根目录中运行下面的命令，可以查看项目实际使用的版本，以及哪些包依赖它们。

```sh
yarn why chatluna
yarn why cordis
yarn why @chatluna/server
```

ChatLuna 的各个包独立发布。举例来说，`chatluna@2.0.0-alpha.2` 的模板使用的是 `@chatluna/server@2.0.0-alpha.1`。检查接口变动时，请以提供该接口的包为准。

如果旧项目还在引用 `vendor/` 下的压缩包，可以把自己编写的插件复制到[新项目](./setup)的 `external/` 目录中。将插件 `package.json` 中指向这些压缩包的依赖改成对应的 npm 版本，再运行 `yarn install`。

## 升级到 alpha.5 {#alpha-5}

从 [v2.0.0-alpha.5](/releases/v2.0.0-alpha.5.md) 起，网页聊天会在 [`useConversation()`](/api/chat-ui#conversation) 中合并历史消息、待处理的输入和正在生成的回复。`ConversationState` 移除了 `messages`、`pending` 和 `draft` 三个字段。

### 显示对话 {#conversation-state}

如果你的组件原先将这三个字段传给 `projectTurns()`，现在可以直接读取 `turns`。要为每次提问生成导航项，读取 `anchors` 即可。

```tsx twoslash
import { useConversation } from '@chatluna/chat-ui/client'

export function ConversationProgress({ sessionId }: { sessionId: string }) {
  const { anchors, running } = useConversation(sessionId)
  return <span>已提问 {anchors.length} 次{running && '，正在回复'}</span>
}
```

独立的后台回复也会占用一个回合，因此 `turns.length` 可能大于 `anchors.length`。判断回合是否正在执行时，使用 `running`。只有需要显示开始时间时才读取 `runningSince`。

### 读取历史消息 {#message-query}

如果插件需要逐条处理已提交的消息，可以订阅聊天窗口正在使用的查询。

```tsx twoslash
import { messagesQuery } from '@chatluna/chat-ui/client'
import { useQuery } from '@tanstack/react-query'

export function useSavedMessages(sessionId: string) {
  const { data } = useQuery(messagesQuery(sessionId))
  return data?.messages
}
```

这里读取的是[已加载的消息](/api/chat-ui#cache)。导出完整历史时还需要用 `nextCursor` [向前翻页](/api/http-messages#list)。

服务端的 `web-chat/live` 事件已移除。要接收代理的实时输出，改为监听 [`chatluna/agent-output`](/api/agent-events#chatluna-agent-output)。外部客户端可以继续订阅 [`/live` 事件流](/api/http-streams#live)。

## 升级到 alpha.4 {#alpha-4}

[v2.0.0-alpha.4](/releases/v2.0.0-alpha.4.md) 的启动器可以[迁移已有实例](/manual/ops/updates#migrate)。如果你的插件直接调用了下列接口，还需要修改插件源码。

### 等待文件监听就绪 {#watch-subscription}

[`watch()`](/api/watcher#watch) 现在返回一个订阅对象。以前在注册完所有监听器之后调用 `watcher.ready()` 的地方，改为等待相应订阅的 `ready` 属性。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/runtime-watcher'
declare const ctx: Context
declare const directory: string
declare function reload(path: string): void
// ---cut---
const subscription = ctx.chatluna.watcher.watch(directory, {}, change => {
  reload(change.path)
})
await subscription.ready
```

初始化完成时，服务已经记录了目录中已有文件的版本。只有依赖这个结果的代码才需要等待。插件卸载时订阅会自动释放。原先手动调用 `stop()` 的地方改用 `await subscription.dispose()`。[`Machine.watch()`](/api/computer#watch) 也采用这个接口，但执行环境可能没有提供监听能力。

### 读写临时文件 {#file-storage}

[`storage.create()`](/api/files#create) 合并了原来的 `createTempFile()` 和 `createTempFileFromStream()`。文件名现在放在第二个参数的 `filename` 字段中。取回文件时，先调用 `resolve()`，再选择读取字节或打开流。

```ts twoslash
import type { Context } from 'cordis'
declare const ctx: Context
declare const bytes: Uint8Array
// ---cut---
import { fileStream } from '@chatluna/storage-files'

const storage = ctx.chatluna.storage
const file = await storage.create(bytes, { filename: 'dictionary.json' })
const stored = await storage.resolve(file.id)
if (stored) {
  const stream = fileStream(stored)
  // 将 stream 交给需要读取词典的代码
}
```

找不到文件时，`resolve()` 返回 `undefined`。删除文件使用 `await storage.remove(file.id)`。原来的 `storage://` 引用仍然有效。

如果插件提供自己的文件协议，原来的 `ai/resolve-file` 和 `ai/locate-file` 合并为 [`file/resolve`](/api/runtime-events#file-resolve)。要将已有的 `Buffer` 包装成资源，可以用 `blobFile(reference, bytes, mediaType)`。内容变化时触发 `file/invalidate`。完整示例见[解析文件引用](../extend/files#resolving-references)。

### 转换附件 {#media}

对于要写入消息的附件，原先调用 `transform.storeBytes()`、`storeStream()` 或 `download()` 的地方，改用 [`transform.media.ingest()`](/api/transform#media-ingest)。已有的文件块可以交给 `media.resolve()`。两个方法都返回 `MediaResult`，其中的 `block` 可以写入消息，`status` 为 `'stored'` 时还可以直接读取 `file`。

- 读取内联数据或文件引用时，用 `readFileData(ctx, block.data)` 代替 `transform.readFileBytes()`。
- 处理语音时，用 [`transform.media.voice`](/api/media#voice-for-model) 的 `toModel()` 和 `toPlatform()` 代替 `voiceForModel()` 和 `transcodeVoice()`。
- 原来用 `replaceBlock()` 覆盖出站转换的插件，改用 [`block(type, handler, priority)`](../extend/messages#transform)。将优先级设为正数，就可以先于内置处理函数运行。返回 `undefined` 让后面的处理函数继续转换。

### 处理图片 {#image-encoder}

`@chatluna/image-preview`、`@chatluna/image-describe` 和 `@chatluna/tool-image-compress` 已合并为 `@chatluna/image`。如果你只需要压缩工具返回的图片，启用[工具图片压缩](/api/defaults#images)即可。

如果你的插件直接使用 `ToolImageCompressor`，请将依赖改为 `@chatluna/image`，并在插件加载时创建一个 [`ImageEncoder`](/api/media#image-encoder)。下面的函数返回一个可重复使用的编码函数。

```ts twoslash
import type { Context } from 'cordis'
import { ImageEncoder } from '@chatluna/image'

export function createPreviewer(ctx: Context) {
  const encoder = new ImageEncoder()
  ctx.effect(() => () => encoder.close())

  return (image: Uint8Array) => encoder.encode(image, {
    mode: 'tool',
    maxSide: 1024,
    quality: 80,
    minBytes: 200 * 1024
  })
}
```

检查返回值的 `type`。`'jpeg'` 表示使用 `bytes` 中的新图片，`'original'` 表示沿用输入，`'unreadable'` 表示图片无法解码。

### 读取提供商和账号 {#templates}

控制台的 `providers` 和 `adapters` 都包含 `templates` 和 `instances`。添加时显示可用模板，编辑时从已配置的实例中选择。打开表单后，再分别订阅 `providers.config` 或 `adapters.config`。

服务端读取[提供商模板](/api/providers#recipes)时，`recipes()` 返回 `ProviderTemplate[]` 的只读视图。只有需要配置构型时才调用 `resolve()`。

```ts twoslash
import type {} from '@chatluna/provider-registry'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const providers = ctx.chatluna.providers
const template = providers.recipes().find(item => item.id === 'club-ai')
if (template) {
  const recipe = await providers.resolve(template)
  console.log(recipe.config)
}
```

[平台适配器](/api/adapters#states)用 `{ adapterId }` 指定模板，用 `{ entryId }` 指定账号。`state()` 和 `states()` 现在都返回 Promise。只读列表时使用 `catalog()`。启停账号使用 `setEnabled(ref, enabled, by)`。查询、验证或取消扫码时，传入的是[本次扫码的 `attemptId`](/api/adapters#login)。

### 查询已安装的包 {#package-snapshot}

用 [`installer.snapshot()`](/api/installer#snapshot) 读取包声明，替换原来的 `installer.manifest(name)`。插件市场的 `snapshot()`、`entry()`、`entries()`、`serviceProviders()` 和插件包的 `bundles.catalog()` 也改为异步查询。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/runtime-packages'
declare const ctx: Context
// ---cut---
const { packages } = await ctx.chatluna.installer.snapshot()
const declaration = packages.get('chatluna-plugin-hello')?.chatluna
```

### 访问代理 {#agent}

- 用 `agent.session` 替换 `agent.log`。原先传给 `agent.abort()` 的 `pending: 'record'` 改为 [`pending: 'admit'`](/api/agent#abort)。
- 需要取得本轮实际使用的预设时，读取 [`agent.preset`](/api/agent#preset)。`agent.options.presetId` 记录创建代理时的选项。
- 浏览器插件从 [`@chatluna/agent/capabilities`](/api/agent-runtime#capabilities) 导入 `RuntimeCapabilities` 和 `LOOP_RUNTIME_CAPABILITIES`。
- 跟踪正在执行的模型调用时，改为监听 [`ai/calls-change`](/api/runtime-events#ai-calls-change)，通过 `ctx.ai.calls` 查询调用记录。

### 在回复中显示组件 {#interactive-replies}

如果预设或技能要求模型调用 `show_widget`，请改为让它在回复中生成 [`ui` 代码块](/api/chat-ui#markup)。旧的 HTML 组件接口和 `chat/widget-present` 事件已经移除。仪表盘上的[小组件](../extend/slots#widgets)仍使用 `ctx.slots.widget()` 注册。

## 升级到 alpha.3 {#development}

[v2.0.0-alpha.3](/releases/v2.0.0-alpha.3.md) 将 Cordis 升级到了 4.0.0-rc.16。首次启动时，启动器会自动迁移实例清单中的 `inject`、`isolate` 和 `intercept`。插件作者还需要更新依赖声明和访问服务的代码。

### 更新依赖 {#dependencies}

在插件的 `package.json` 中声明[兼容的版本](./publish#peer-dependencies)。下面是 alpha.3 启动器生成的声明。

```json [package.json]
{
  "peerDependencies": {
    "chatluna": "^2.0.0-alpha.3",
    "cordis": "^4.0.0-rc.16"
  }
}
```

同时更新 `devDependencies` 里的 `cordis`。Cordis 的基础包去掉了 `plugin-` 前缀。例如，`@cordisjs/plugin-server` 现在是 `@cordisjs/server`。包名用在依赖、导入语句和插件清单中，这几处都需要更新。

[项目模板](./setup#project-structure)使用 `schemastery@3.18.1` 和 Yakumo 6。如果你在维护旧模板，可以对照新模板更新根目录的 `package.json` 和 `yakumo.yml`。其中 `yakumo-tsc` 也升级到了 6，`@dingyi222666/yakumo-rolldown` 升级到了 2。

### 访问服务 {#service-keys}

假设插件在加载时记录可用的预设数量。原先的 `presets` 和 `logger` 现在分别属于 `chatluna` 和 `std` 命名空间。**声明依赖时使用冒号，读取属性时使用点号**。

```ts{5,8,9} twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/preset'
import type {} from '@cordisjs/logger'

export const inject = ['chatluna:presets', 'std:logger']

export function apply(ctx: Context) {
  const presets = ctx.chatluna.presets.list()
  ctx.std.logger.info('Loaded %d presets', presets.length)
}
```

- 文件系统、请求、服务器、日志、定时器和包管理器分别使用 `std:fs`、`std:http`、`std:server`、`std:logger`、`std:timer` 和 `std:packageManager`。
- 原来的 `ctx.routing`、`ctx.prompt` 和 `ctx.chatluna_config` 等改为 `ctx.chatluna.routing`、`ctx.chatluna.prompt` 和 `ctx.chatluna.config`。完整列表见[服务索引](/api/core-services)。
- `ctx.chat`、`ctx.ai`、`ctx.agents`、`ctx.sessions`、`ctx.tools` 等仍然挂载在根上下文上。按原来的名称注入即可。

`ctx.draw` 和 `ctx.speak` 分别改为 `ctx.chatluna.image` 和 `ctx.chatluna.tts`。如果调用的是模型运行时提供的 [`ctx.chatluna.draw()` 和 `ctx.chatluna.speak()`](/api/chatluna)，可以继续使用原来的方法。

服务名还会出现在 `ctx.inject()`、`ctx.get()`、`ctx.intercept()` 和 `package.json` 的 `cordis.service` 中。如果插件自己提供服务，还要更新 [`declare module 'cordis'` 和服务构造函数](../plugin/service)。事件名、工具名和路由命名空间各有独立的定义。例如，搜索工具的服务名是 `chatluna:tool_search`，模型调用的工具仍叫 `tool_search`。

### 插件生命周期 {#plugin-lifecycle}

- 用 [`ctx.use()`](../plugin/lifecycle#child-plugins) 挂载子插件。要手动卸载子插件，保存调用返回的 Fiber。`await` 这个 Fiber 得到的是插件的实例值。
- 在 [`ctx.fiber.on('update', …)`](../plugin/lifecycle#updating-config) 中处理当前实例的配置更新。如果需要优先执行事件监听器，将 `ctx.on()` 的第三个参数从 `true` 改成 `{ prepend: true }`。
- [`ctx.serial()` 和 `ctx.bail()`](/api/events#serial) 遇到 `false` 也会停止分发。要让后面的监听器继续执行，请省略返回值或返回 `undefined`。

### 保存配置 {#saving-config}

[`fileStamp()`](/api/config#file-stamp) 和 `read()` 现在都返回 Promise。编辑单个条目时，传入条目 ID，以便取得它所在文件的版本。提交修改时，把这个值传给 `save()` 的 `revision`。

```ts twoslash
import type {} from '@chatluna/runtime-config'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const config = ctx.chatluna.config
const revision = await config.fileStamp('hello')
//    ^?
await config.save({
  id: 'hello',
  by: 'greeting-editor',
  revision,
  options: { label: '问候' }
})
```

同时修改多个条目时，可以直接使用 [`changeMany()`](/api/config#change)。需要自己决定创建顺序时，在 [`edit()`](/api/config#edit) 的回调中使用传入的事务对象操作插件树。

### 组合提供商 {#composite-providers}

模型发现记录由各自的[提供商注册表](/api/providers#composite)管理。原先从 `@chatluna/provider-registry` 导入的 `compositeDiscovered()`、`discoverComposite()` 和 `releaseCompositeDiscovery()` 分别改为 `discovery.formats()`、`discovery.discover()` 和 `discovery.release()`。读取版本号时，使用 `discovery.version` 代替 `compositeDiscoveryVersion()`。

```ts twoslash
import type {} from '@chatluna/provider-registry'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const discovery = ctx.chatluna.providers.discovery
const formats = discovery.formats('campus', 'writer')
```

### 预设图片 {#preset-images}

如果插件生成的预设中有希望模型看到的图片，请使用 `<preset-img>` 或 [Markdown 图片语法](/manual/usage/presets#media)。普通的 `<img>` 会作为消息格式示例保留在文本中。

### 工具图片压缩 {#tool-images}

在 alpha.3 中，同步函数 `compressToolImage()` 移到了 [`@chatluna/tool-image-compress/compress`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/transform/tool-image-compress/src/compress.ts)。升级到 alpha.4 时，请直接使用[图片处理插件](#image-encoder)。

### 监听会话重置 {#session-reset}

如果插件在收到 [`chat/reset`](/api/chat-events#chat-reset) 时清空自己保存的状态，请检查这段逻辑是否也适用于[空闲后自动新开的会话](/architecture/conversations#idle-reset)。

例如，手动执行 `/new -c` 和自动新开会话都会设置 `since`。如果只想在用户手动清空对话时重置角色记忆，可以使用 `since !== undefined && reason !== 'idle'` 作为条件。

## 升级到 alpha.2 {#alpha-2}

### 异步服务 {#async-services}

从 `@chatluna/server@2.0.0-alpha.1` 开始，[`authenticate()`](/api/server#authenticate) 返回 `Promise<void>`。如果插件在自己的 HTTP 处理函数里检查身份，**一定要等认证完成后再读取数据**。

下面的接口先校验请求，再查询问候插件的版本。示例使用了 `alpha.3` 的服务名。

```ts{12,13} twoslash
import type { Context } from 'cordis'
import type {} from '@cordisjs/server'
import type {} from '@chatluna/runtime-packages'
import { handler, ok } from '@chatluna/server'

export const inject = ['std:server', 'chatluna:server', 'chatluna:installer']

export function apply(ctx: Context) {
  ctx.std.server.get(
    '/hello/version',
    handler(async (req, res) => {
      await ctx.chatluna.server.authenticate(req)
      const deps = await ctx.chatluna.installer.dependencies()
      ok(res, { version: deps['chatluna-plugin-hello']?.resolved })
    })
  )
}
```

认证失败时，`authenticate()` 会抛出错误。`handler()` 将错误转换为 HTTP 响应，后面的依赖查询也就不会执行了。使用默认配置时，如果没有带上凭据，请求会得到 `401`。如果路由已经由 [`protect()`](/api/server#protect) 保护，认证会在进入处理函数之前完成。

[包管理服务](/api/installer#dependencies)中的 `dependencies()` 和 `installed()` 从这个版本起返回 Promise。读取单个包的声明时，alpha.4 使用[安装快照](#package-snapshot)。例如，要取得已安装的包的数量，可以这样写。

```ts twoslash
import type {} from '@chatluna/runtime-packages'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const packages = await ctx.chatluna.installer.installed()
const count = packages.length
```

### 协议类型 {#protocol}

从 `@chatluna/protocol@2.0.0-alpha.1` 开始，`jsonValueSchema` 和 `createUuidV7` 需要从各自的包中导入。只用到类型的地方仍然可以从 `@chatluna/protocol` 导入 `JsonValue`、`ConversationRoute` 和 `RouteTarget` 等类型。

```ts twoslash
import type { JsonValue } from '@chatluna/protocol'
import { jsonValueSchema } from '@chatluna/schema'
import { createUuidV7 } from '@chatluna/utils'
```

`RouteTargetSchema`、`parseRouteTarget()` 和 `@chatluna/protocol/error-schema` 已移除。插件如果接收外部输入，请根据接口接受的字段声明[配置构型](../plugin/schema)。

## 从早期源码版更新 {#source-builds}

在首个 npm 预发布版之前开发的插件，还可能用到以下接口。

### 阻止发言 {#can-speak}

[`chat/can-speak`](/api/chat-events#chat-can-speak) 的监听器原先可以返回 `false` 来阻止发言。现在要返回 `true` 或一段非空的原因。允许继续检查时，省略返回值即可。

```ts twoslash
import type {} from '@chatluna/chat'
import type { Context } from 'cordis'
declare const mutedRoutes: ReadonlySet<string>
declare const ctx: Context
// ---cut---
ctx.on('chat/can-speak', ({ routeId }) => {
  if (mutedRoutes.has(routeId)) return '该会话已静音'
})
```

这里的 `mutedRoutes` 是保存已静音路由 ID 的集合。如果你的插件是调用 [`ctx.chat.canSpeak()`](/api/chat#can-speak) 查询最终结果，`true` 仍然表示允许发言。

### 监听模型请求 {#model-requests}

如果以前给 `ctx.chatluna.ask()` 传入了 `beforeDispatch`，现在可以在 `apply()` 中监听 [`ai/before-dispatch`](/api/runtime-events#ai-before-dispatch)。

```ts twoslash
import type {} from '@chatluna/ai-runtime'
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.on('ai/before-dispatch', ({ resolved, params }) => {
  ctx.std.logger.debug('%s received %d messages', resolved.model, params.messages.length)
})
```

示例中的插件需要注入 `std:logger`。这个监听器会收到当前上下文中发往提供商的对话请求。只关心某一次调用时，可以用 [`ctx.chatluna.chat()`](/api/chatluna#chat) 指定 `callId`，再在监听器中按 `callId` 筛选。

### 读取会话数据 {#session-data}

要读取最近的消息，请将 `recentOfConversation()` 换成 [`recent()`](/api/observer#recent)。条数上限现在通过 `limit` 选项传入。

```ts twoslash
import type {} from '@chatluna/chat-observer'
import type { Context } from 'cordis'
declare const key: string
declare const ctx: Context
// ---cut---
const messages = ctx.chatluna.chat_observer.recent(key, { limit: 10 })
```

[`ctx.chatluna.subagents.continuable(agent)`](/api/subagents#continuable) 会从会话日志中读取委派记录。用 `await` 取得列表后，再从中选择要继续的子代理。
