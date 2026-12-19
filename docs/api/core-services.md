# 核心服务

核心服务由内核包直接挂载到 Cordis 上下文，承担会话索引、追加式日志、Agent 循环、模型运行时、提示词、路由与预设管理。

## 服务总览

| 上下文属性 | 所属包 | 核心职责 |
| :--- | :--- | :--- |
| `ctx.conversations` | `@chatluna/conversations` | 会话键到 `SessionId` 头指针映射、分页目录与活跃 Agent 缓存 |
| `ctx.sessions` | `@chatluna/session` | 只追加会话日志（`message` / `cut` / `mark`）、只读视图与分支 |
| `ctx.agents` | `@chatluna/agent` | Agent 生命周期注册、收件箱循环、`prepareStep` 与 `stopWhen` |
| `ctx.ai` / `ctx.chatluna` | `@chatluna/ai-runtime` / `@chatluna/core` | 七模态模型驱动注册、解析绑定与 `ask` / `chat` 等易用动词 |
| `ctx.prompt` | `@chatluna/prompt` | `system` / `context` / `input` 三区装配、模板变量与环境贡献 |
| `ctx.routing` | `@chatluna/routing` | 分层命名空间定义、规则存取、身份/谓词匹配解析 |
| `ctx.presets` | `@chatluna/preset` | 预设目录扫描、预览、乐观锁保存与旧格式迁移 |

## `ctx.conversations`（`@chatluna/conversations`）

| 方法 / 事件 | 签名或说明 |
| :--- | :--- |
| `head(key, options?)` | 解析或创建逻辑会话键对应的当前 `SessionId` 头指针 |
| `current(key)` | 查询当前 `ConversationHead`（`sessionId` 与 `presetId`） |
| `reset(key, next)` / `switch(key, to)` | 将头指针切换至新会话或已有会话 |
| `fork(key, options?)` | 从当前头会话分叉新 `SessionId`（支持指定条目序号 `at`） |
| `history(key, page?)` / `list(filter?)` | 分页查询会话历史与目录索引 |
| `archive(sessionId)` / `unarchive(sessionId)` | 归档或恢复指定会话 |
| `setPreset(key, presetId)` | 更新当前会话绑定的预设 |

```ts
export const inject = ['conversations']

export async function resetChat(ctx: Context, key: string) {
  const childId = await ctx.conversations.fork(key, { title: '分支对话' })
  await ctx.conversations.switch(key, childId)
}
```

## `ctx.sessions`（`@chatluna/session`）

| 方法 / 事件 | 签名或说明 |
| :--- | :--- |
| `open(id, options?)` / `create(id?, options?)` | 打开或新建可写 `Session` 实例 |
| `view(id)` | 打开无写锁的 `ReadonlySession` 视图（安全回放或搜索） |
| `branch(source, at?, options?)` | 基于源会话序号 `at` 派生子分支（触发 `chatluna/session-branch`） |
| `define(name, schema)` / `retain(name, options?)` | 注册 `mark` 校验 Schema，或声明在 `cut` 后保留内存中的 `mark` |
| `head(id)` / `updateTitle(id, title)` / `delete(id)` | 查询头摘要、重命名或删除会话 |

```ts
export const inject = ['sessions']

export async function readRecent(ctx: Context, sessionId: string) {
  const ro = await ctx.sessions.view(sessionId)
  return ro ? ro.messages() : []
}
```

## `ctx.agents`（`@chatluna/agent`）

| 方法 / 事件 | 签名或说明 |
| :--- | :--- |
| `open(sessionId, options, at?)` / `create(...)` | 按 `SessionId` 打开或新建活跃 `Agent` |
| `spawn(input)` | 创建一次性或隔离模型/工具的派生 `Agent` |
| `get(sessionId)` | 获取内存中已加载的活跃 `Agent` |
| `prepareStep(fn, options?)` / `stopWhen(cond)` | 挂载每步上下文装配钩子与自定义停止条件 |
| 事件 `agent/before-step` / `agent/before-turn` / `agent/after-turn` | 拦截单步或单轮执行前后状态 |
| 事件 `chatluna/agent-open` / `chatluna/agent-close` / `chatluna/agent-status` | 监听 Agent 启停与空闲状态变化 |

```ts
export const inject = ['agents']

export function apply(ctx: Context) {
  ctx.agents.stopWhen(({ stepNumber }) => stepNumber >= 10)
}
```

## `ctx.ai` / `ctx.chatluna`（`@chatluna/ai-runtime`）

| 接口 | 说明 |
| :--- | :--- |
| `ctx.ai.provide(id, provider)` | 注册模型提供商驱动，返回带 `replace()` 与 `dispose()` 的句柄（归属当前 Fiber） |
| `ctx.ai.use(interceptor)` | 注册 `before` / `around` / `after` 模型调用拦截器 |
| `ctx.ai.degrade(rule)` / `ctx.ai.capsWith(hook)` | 注册模型能力降级规则与动态能力覆写 |
| `ctx.chatluna.ask(options)` / `chat(options)` / `extract(options)` | 由 `@chatluna/ai-runtime/ops` 注入的便捷单次调用动词（返回可 `await` 或流式读取的 `Run`） |
| `ctx.chatluna.embed` / `rerank` / `draw` / `speak` / `listen` / `decide` / `judge` | 对应模态的单次调用动词 |
| 事件 `ai/unavailable` / `ai/providers-change` | 提供商缺失回退钩子与注册表变更通知 |

```ts
export const inject = ['chatluna']

export async function summarize(ctx: Context, text: string) {
  const result = await ctx.chatluna.ask({
    model: '@small',
    prompt: `用一句话概括：\n${text}`,
    maxOutputTokens: 200,
  })
  return result.text
}
```

## `ctx.prompt`（`@chatluna/prompt`）

| 方法 / 事件 | 签名或说明 |
| :--- | :--- |
| `block(decl)` | 向 `system`、`context` 或 `input` 区注册提示词片段 |
| `variable(decl, provider)` | 注册模板变量；必须声明 `mutable` 与允许的 `zones` |
| `environment(contributor)` | 注入环境属性贡献者 |
| 事件 `prompt/variables` | 变量注册表变更通知 |

```ts
export const inject = ['prompt']

export function apply(ctx: Context) {
  ctx.prompt.block({
    id: 'my-plugin:tone',
    zone: 'system',
    order: 120,
    content: '回答简洁，优先给结论。',
  })
}
```

## `ctx.routing`（`@chatluna/routing`）

| 方法 / 事件 | 签名或说明 |
| :--- | :--- |
| `define(ns, options)` / `view(ns, options)` / `tab(input)` | 注册命名空间校验构型、UI 视图与设置页签 |
| `resolve(input)` / `get(subject, ns)` | 按匹配输入解析完整生效配置或读取单命名空间值 |
| `save(input)` / `patch(id, ns, patch)` / `remove(id)` / `reorder(ids)` | 持久化新增、修补、删除或重排路由规则 |
| 事件 `chatluna/rules-change` | 规则树更新并完成缓存失效后触发 |

```ts
export const inject = ['routing']

export function apply(ctx: Context) {
  const modelRule = ctx.routing.get({ platform: 'web', isDirect: true }, 'chat.model')
  ctx.logger.info('default model: %s', modelRule.model)
}
```

## `ctx.presets`（`@chatluna/preset`）

| 方法 / 事件 | 签名或说明 |
| :--- | :--- |
| `kind(decl)` / `loader(decl)` | 注册自定义预设类型或文件解析器 |
| `contribute(preset)` | 由插件贡献只读内置预设 |
| `list(kind?)` / `get(id)` / `source(id)` / `raw(id)` | 查询预设清单、源码文本（含乐观锁 `revision`）或原始字节 |
| `save(id, text, revision, actor?)` / `create(...)` / `remove(...)` | 带并发冲突检测的持久化读写 |
| 事件 `presets/change` | 预设目录增删改通知 |

```ts
export const inject = ['presets']

export function apply(ctx: Context) {
  const all = ctx.presets.list()
  ctx.logger.info('loaded %d presets', all.length)
}
```
