# 服务索引 {#core-services}

:::info 参考
ChatLuna 的服务注入基于 Cordis。关于服务声明和上下文提供的通用属性，请参阅以下文档。

- [Cordis 服务](https://cordis.dev/reference/cordis/cordis/service)
- [Koishi 上下文](https://koishi.chat/zh-CN/api/core/context.html)
:::

使用服务时，将完整名称写入 `inject`，再通过上下文访问相应的属性。例如，`conversations` 对应 `ctx.conversations`，`chatluna:presets` 对应 `ctx.chatluna.presets`，`std:logger` 对应 `ctx.std.logger`。TypeScript 项目还需引入服务所在包的类型声明。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/conversations'
import type {} from '@cordisjs/logger'

export const inject = ['conversations', 'std:logger']

export function apply(ctx: Context) {
  const active = ctx.conversations.lives()
  ctx.std.logger.info('active sessions: %d', active.length)
}
```

`inject` 只声明依赖。只有实例已加载对应插件并提供服务，依赖它的插件才会启动。`ctx.slots` 属于浏览器端的上下文。

## 框架接口 {#framework}

- [Cordis 插件上下文](./cordis)
- [Cordis 标准服务](./cordis#standard-services)
- [Koishi 指令注册](./commands)
- [平台事件对象](./platform-session)
- [Satori 适配器](./adapters)

服务页中的类型签名省略了接收对象。例如，`current(key: string)` 的调用形式是 `ctx.conversations.current(key)`。返回 `Disposable` 的注册方法可通过调用返回值提前注销。

## 内核服务 {#core}

- [`ctx.agents`](./agents)　代理服务，`@chatluna/agent`
- [`ctx.ai`](./ai)　模型运行时，`@chatluna/ai-runtime`
- [`ctx.chat`](./chat)　聊天服务，`@chatluna/chat`
- [`ctx.chatluna.chat_observer`](./observer)　消息观察器，`@chatluna/chat-observer`
- [`ctx.chatluna.core`](./chatluna)　ChatLuna 核心服务，`@chatluna/core`
- [`ctx.chatluna.adapters`](./adapters)　平台适配器，`@chatluna/platform`
- [`ctx.chatluna.config`](./config)　插件配置，`@chatluna/runtime-config`
- [`ctx.chatluna.installer`](./installer)　包管理服务，`@chatluna/runtime-packages`
- [`ctx.chatluna.market`](./market)　插件市场服务，`@chatluna/market`
- [`ctx.chatluna.interaction`](./interaction)　交互服务，`@chatluna/interaction`
- [`ctx.chatluna.notify`](./webui#notifications)　控制台通知，`@chatluna/notify`
- [`ctx.chatluna.providers`](./providers)　提供商配方，`@chatluna/provider-registry`
- [`ctx.chatluna.server`](./server)　认证服务，`@chatluna/server`
- [`ctx.chatluna.storage`](./files)　临时文件，`@chatluna/storage-files`
- [`ctx.chatluna.webui`](./webui)　控制台服务，`@chatluna/ui-server`
- [`ctx.chatluna.compaction`](./compaction)　上下文压缩，`@chatluna/compaction`
- [`ctx.conversations`](./conversations)　会话服务，`@chatluna/conversations`
- [`ctx.database`](./database)　数据库服务，`@cordisjs/database`
- [`ctx.engines`](./engines)　执行引擎，`@chatluna/engine`
- [`ctx.chatluna.model_selection`](./model-selection)　模型选择，`@chatluna/agent-model-selection`
- [`ctx.permissions`](./permissions)　权限服务，`@chatluna/permission`
- [`ctx.chatluna.presets`](./presets)　预设服务，`@chatluna/preset`
- [`ctx.chatluna.prompt`](./prompt)　提示词渲染，`@chatluna/prompt`
- [`ctx.chatluna.routing`](./routing)　消息路由，`@chatluna/routing`
- [`ctx.chatluna.schemas`](./ui-schema)　动态构型，`@chatluna/ui-schema-registry`
- [`ctx.sessions`](./sessions)　会话存储服务，`@chatluna/session`
- [`ctx.chatluna.session_store`](./sessions#store)　会话存储后端，`@chatluna/session-persistence-database`
- [`ctx.tools`](./tools)　工具服务，`@chatluna/tool`
- [`ctx.trace`](./trace)　调用追踪，`@chatluna/trace`
- [`ctx.chatluna.transform`](./transform)　消息转换器，`@chatluna/transform`

## 扩展插件服务 {#plugins}

- [`ctx.chatluna.background`](./background)　后台任务，`@chatluna/background`
- [`ctx.chatluna.fs_history`](./computer#undo)　文件修改记录，`@chatluna/computer-history`
- [`ctx.chatluna.panel`](./ui-schema#register-tab)　设置面板，`@chatluna/ui-panel-registry`
- [`ctx.chatluna.watcher`](./watcher)　文件监听服务，`@chatluna/runtime-watcher`
- [`ctx.chatluna.computer`](./computer)　执行环境，`@chatluna/computer`
- [`ctx.mcp`](./mcp)　MCP 客户端，`@chatluna/mcp`
- [`ctx.chatluna.memory`](./memory)　长期记忆，`@chatluna/memory`
- [`ctx.chatluna.schedule`](./schedule)　定时任务，`@chatluna/schedule`
- [`ctx.chatluna.search`](./search)　联网搜索，`@chatluna/search`
- [`ctx.chatluna.session_reference`](./session-reference)　会话引用，`@chatluna/session-reference`
- [`ctx.skills`](./skills)　技能服务，`@chatluna/skill`
- [`ctx.chatluna.subagents`](./subagents)　子代理，`@chatluna/subagent`
- [`ctx.chatluna.tool_search`](./tool-search)　工具检索，`@chatluna/tool-search`
- [`ctx.chatluna.vector`](./vector)　向量检索，`@chatluna/vector`

## 客户端服务 {#client}

- [`ctx.slots`](./slots)　客户端插槽，`@chatluna/ui-client/client`
