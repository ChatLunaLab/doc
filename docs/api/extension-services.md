# 扩展点索引 {#extension-services}

:::info 参考
插件通过 Cordis 上下文注册扩展，使用事件参与执行过程。关于注册作用域和监听器的用法，请参阅以下文档。

- [Cordis 上下文](https://cordis.dev/reference/cordis/cordis/context)
- [Cordis 事件分发](https://cordis.dev/reference/cordis/cordis/events)
:::

注册方法用于提供实现，事件用于参与某个执行阶段。返回 `Disposable` 的接口可以提前注销。插件卸载时，绑定到该插件上下文的注册也会一并清理。

## 消息处理 {#chat}

- 过滤输入或替换文字　[`chat/before-receive`](./chat-events#chat-before-receive)
- 注册唤醒判断器　[`ctx.chat.decider()`](./chat#decider)
- 处理消息元素　[`ctx.chatluna.transform.element()`](./transform#element)
- 修改整条模型回复　[`chat/before-reply`](./chat-events#chat-before-reply)
- 检查即将发送或编辑的片段　[`chat/before-send`](./chat-events#chat-before-send)

## 会话配置 {#routing}

- 声明路由命名空间　[`ctx.chatluna.routing.define()`](./routing#define)
- 注册配置视图　[`ctx.chatluna.routing.view()`](./routing#view)
- 添加规则条件　[`ctx.chatluna.routing.predicate()`](./routing#matches)
- 定义日志标记　[`ctx.sessions.define()`](./sessions#define)

## 代理执行 {#agent}

- 定义引擎或扩展已有引擎　[`ctx.engines.register()`](./engines#register)
- 实现代理运行时　[`ctx.agents.runtime()`](./agents#runtime)
- 选择本步可用的工具　[`ctx.agents.prepareStep()`](./agents#prepare-step)
- 指定停止条件　[`ctx.agents.stopWhen()`](./agents#stop-when)
- 处理回合、步骤和请求　[代理事件](./agent-events)
- 注册子代理后端　[`ctx.chatluna.subagents.backend()`](./subagents#backend)

## 提示词 {#prompt}

- 添加提示词区块　[`ctx.chatluna.prompt.block()`](./prompt#block)
- 声明模板变量　[`ctx.chatluna.prompt.variable()`](./prompt#variable)
- 提供预设加载器　[`ctx.chatluna.presets.loader()`](./presets#kind)
- 注册压缩步骤　[`ctx.chatluna.compaction.use()`](./compaction#use)

## 模型调用 {#model}

- 注册模型实现　[`ctx.ai.provide()`](./ai#provide)
- 添加模型配方　[`ctx.chatluna.providers.register()`](./providers#register)
- 拦截模型请求　[`ctx.ai.use()`](./ai#use)
- 读取发送前的请求参数　[`ai/before-dispatch`](./runtime-events#ai-before-dispatch)
- 解析文件引用　[`file/resolve`](./runtime-events#file-resolve)
- 记录实际使用的密钥　[`provider/key-used`](./runtime-events#provider-key-used)

## 工具执行 {#tools}

- 注册工具　[`ctx.tools.define()`](./tools#define)
- 按条件常驻工具　[`ctx.chatluna.tool_search.preferResident()`](./tool-search#prefer-resident)
- 注册权限检查函数　[`ctx.permissions.provide()`](./permissions#define)
- 添加技能来源　[`ctx.skills.source()`](./skills#source)
- 注册 MCP 服务器　[`ctx.mcp.registerServer()`](./mcp#register-server)
- 订阅技能、记忆和任务变更　[扩展插件事件](./plugin-events)

## 插件管理 {#plugin-management}

- 注册市场来源　[`ctx.chatluna.market.source()`](./market#source)
- 查询实例已安装的包　[`ctx.chatluna.installer.installed()`](./installer#dependencies)
- 管理插件包　[`ctx.chatluna.installer.bundles`](./installer#bundles)
- 修改插件树　[`ctx.chatluna.config.changeMany()`](./config#change)
- 监听本地文件　[`ctx.chatluna.watcher.watch()`](./watcher#watch)

## 控制台 {#webui}

- 声明共享状态　[`ctx.chatluna.webui.state()`](./webui#state)
- 注册服务端操作　[`ctx.chatluna.webui.action()`](./webui#action)
- 提供动态选项　[`ctx.chatluna.schemas.define()`](./ui-schema#define)
- 向控制台发送通知　[`ctx.chatluna.notify.push()`](./webui#notifications)
- 在组件内订阅状态　[`useLive()`](./webui-client#use-live)
- 从浏览器发起操作　[`callAction()`](./webui-client#call-action)
- 注册页面和插槽组件　[`ctx.slots`](./slots)
- 扩展网页聊天　[聊天插槽](./chat-ui#slots) · [详情面板](./chat-ui#panel) · [代码块渲染器](/guide/extend/slots#markdown-code)
