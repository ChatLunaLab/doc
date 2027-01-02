# API 参考 {#index}

:::info 参考
ChatLuna v2 基于 Cordis 4 构建，使用 Koishi 处理指令，通过 Satori 接入聊天平台。下面列出了插件升级说明和相关框架的接口文档。

- [更新已有插件](/guide/develop/updating)
- [Cordis 文档](https://cordis.dev/)
- [Koishi API 参考](https://koishi.chat/zh-CN/api/)
- [Satori 中文文档](https://satori.chat/zh-CN/)
:::

ChatLuna 插件通过上下文访问服务，使用事件参与消息处理。[服务索引](./core-services)按属性名列出服务及其所属包，[扩展点索引](./extension-services)按处理阶段列出可用的注册方法和事件。

## 插件基础 {#plugin}

- [ChatLuna 插件](./cordis)　声明服务依赖、挂载子插件、清理资源
- [配置构型](./schema)　`Schema`
- [指令注册](./commands)　`Command`
- [事件分发](./events)
- [ChatLuna 事件](./chatluna-events)　查询事件的触发时机、参数和返回值

## 调用服务 {#core}

- [ChatLuna 服务](./chatluna)　调用模型、读取流式输出、提取结构化数据
- [聊天服务](./chat)　`ctx.chat`
- [会话服务](./conversations)　查找会话、切换日志、管理历史
- [会话运行时](./conversation-runtime)　打开运行中的会话、访问代理实例、释放资源
- [工具服务](./tools)　`ctx.tools`
- [权限服务](./permissions)　`ctx.permissions`

## 消息处理 {#messaging}

- [平台适配器](./adapters)　`ctx.chatluna.adapters`
- [平台事件对象](./platform-session)
- [消息路由](./routing)　`ctx.chatluna.routing`
- [消息观察器](./observer)　`ctx.chatluna.chat_observer`
- [消息转换器](./transform)　`ctx.chatluna.transform`
- [媒体处理](./media)　语音转码、压缩工具返回的图片、读取文件头
- [模型消息](./message)　`ChatMessage`

## 会话管理 {#conversations}

- [会话存储服务](./sessions)　`ctx.sessions`
- [会话日志](./session)　`Session`
- [会话引用](./session-reference)　`ctx.chatluna.session_reference`
- [执行引擎](./engines)　`ctx.engines`
- [代理服务](./agents)　`ctx.agents`
- [代理实例](./agent)　`Agent`
- [代理运行时](./agent-runtime)　`AgentRuntime`、`AgentRuntimeTurn`
- [子代理](./subagents)　`ctx.chatluna.subagents`

## 大语言模型 {#models}

- [模型运行时](./ai)　`ctx.ai`
- [模型选择](./model-selection)　`ctx.chatluna.model_selection`
- [提供商配方](./providers)　`ctx.chatluna.providers`
- [预设服务](./presets)　`ctx.chatluna.presets`
- [提示词渲染](./prompt)　`ctx.chatluna.prompt`
- [上下文压缩](./compaction)　`ctx.chatluna.compaction`
- [长期记忆](./memory)　`ctx.chatluna.memory`

## 扩展服务 {#extensions}

### 工具扩展 {#tools}

- [工具检索](./tool-search)　`ctx.chatluna.tool_search`
- [技能服务](./skills)　`ctx.skills`
- [MCP 客户端](./mcp)　`ctx.mcp`
- [执行环境](./computer)　`ctx.chatluna.computer`
- [联网搜索](./search)　`ctx.chatluna.search`

### 任务调度 {#tasks}

- [定时任务](./schedule)　`ctx.chatluna.schedule`
- [后台任务](./background)　`ctx.chatluna.background`

### 数据存储 {#storage}

- [数据库服务](./database)　`ctx.database`
- [临时文件](./files)　`ctx.chatluna.storage`
- [文件监听服务](./watcher)　`ctx.chatluna.watcher`
- [向量检索](./vector)　`ctx.chatluna.vector`

### 控制台 {#webui}

- [控制台服务](./webui)　`ctx.chatluna.webui`、`ctx.chatluna.notify`
- [动态构型](./ui-schema)　`ctx.chatluna.schemas`、`ctx.chatluna.panel`
- [控制台客户端](./webui-client)　`useLive()`、`useAction()`、`usePreference()`
- [网页聊天客户端](./chat-ui)　`useConversation()`、`messagesQuery()`、`useChatActions()`、`useChatPanel()`
- [客户端插槽](./slots)　`ctx.slots`
- [交互服务](./interaction)　`ctx.chatluna.interaction`
- [调用追踪](./trace)　`ctx.trace`

## 事件参考 {#hooks}

- [聊天事件](./chat-events)
- [代理事件](./agent-events)
- [引擎事件](./engine-events)
- [运行时事件](./runtime-events)
- [控制台事件](./webui-events)
- [扩展插件事件](./plugin-events)

## 实例管理 {#runtime}

- [插件配置](./config)　`ctx.chatluna.config`
- [插件市场服务](./market)　`ctx.chatluna.market`
- [包管理服务](./installer)　`ctx.chatluna.installer`
- [认证服务](./server)　`ctx.chatluna.server`

### HTTP 接口 {#http}

- [请求认证](./http)
- [会话接口](./http-sessions)
- [消息接口](./http-messages)
- [事件流](./http-streams)
- [模型接口](./http-models)
- [插件接口](./http-plugins)

### 命令行 {#cli}

- [启动器命令](./cli)
- [插件管理命令](./cli-plugins)
- [维护命令](./cli-maintenance)

### 实例配置 {#configuration}

- [实例清单](./configuration)
- [配置默认值](./defaults)
- [环境变量](./environment)

## 索引 {#reference}

- [服务索引](./core-services)
- [扩展点索引](./extension-services)
- [术语表](./glossary)
