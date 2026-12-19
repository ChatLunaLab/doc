# 扩展服务

扩展服务负责外部工具、技能、MCP、工作区、子代理、权限审批、长期记忆、定时后台、观测轨迹以及平台适配器目录。按需在插件 `inject` 中声明即可注入。

## 服务总览

| 上下文属性 | 所属包 | 核心职责 |
| :--- | :--- | :--- |
| `ctx.tools` | `@chatluna/tool` | 工具定义、五阶过滤、中间件与工具调用执行 |
| `ctx.skills` | `@chatluna/skill` | 宿主/工作区技能目录、渐进式读取与环境变量 |
| `ctx.mcp` | `@chatluna/mcp` | `stdio` / `http` MCP 服务器连接池与资源读取 |
| `ctx.computer` | `@chatluna/computer` | `local` / `ssh` / `e2b` 执行后端与文件操作接口 |
| `ctx.subagents` | `@chatluna/subagent` | 子代理 Profile 管理、会话派发与外部 CLI 后端 |
| `ctx.permissions` | `@chatluna/permission` | `0–5` 等级计算、规则评估、审批与审计 |
| `ctx.memory` | `@chatluna/memory` | 多后端长期记忆读写、混合检索、提取与整理 |
| `ctx.schedule` | `@chatluna/schedule` | `at` / `every` / `cron` 定时任务与条件唤醒 |
| `ctx.background` | `@chatluna/background` | 长运行后台任务句柄、输出缓冲与完成通知 |
| `ctx.trace` | `@chatluna/trace` | 因果 Span 树记录与脱敏请求载荷持久化 |
| `ctx.chatluna_adapters` | `@chatluna/platform` | 适配器目录、状态视图与扫码登录流 |

## 工具、技能、MCP

### `ctx.tools`（`@chatluna/tool`）

- **关键方法**：`define(def)` 注册工具；`filter(layer, agent?)` 叠加可见性过滤；`available(rule)` 注册动态可用性；`use(middleware, opts?)` 挂载执行中间件。
- **关键事件**：`chatluna/tool-before`、`chatluna/tool-after`、`chatluna/tool-authorize`、`chatluna/tool-change`。

```ts
import { Schema } from '@chatluna/schema'

export const inject = ['tools']

export function apply(ctx: Context) {
  ctx.tools.define({
    name: 'ping_host',
    description: '检查目标主机延迟。',
    args: Schema.object({ host: Schema.string().required() }),
    traits: { effect: 'read', parallel: true },
    async run({ host }) {
      return { content: [{ type: 'text', text: `ok: ${host}` }] }
    },
  })
}
```

### `ctx.skills`（`@chatluna/skill`）

- **关键方法**：`addSource(source)` 挂载额外技能目录；`list()` / `get(name)` 查询技能；`readFile(name, path)` 读取技能文件；`disable()` / `enable()` / `setPreload()` 控制可见与预加载；`install()` / `update()` 管理市场技能。
- **关键事件**：`chatluna/skill-change`、`chatluna/skill-check`（`bail` 校验钩子）。

### `ctx.mcp`（`@chatluna/mcp`）

- **关键方法**：`registerServer(spec)` 注册服务器；`registerTransport(kind, handler)` 扩展传输；`listServers()` / `listTools(id)` / `callTool(id, name, args)` / `readResource(id, uri)` / `reconnect(id)`。
- **关键事件**：`mcp/servers-change`、`chatluna/tool-change`。

## 执行环境、子代理

### `ctx.computer`（`@chatluna/computer`）

- **关键方法**：`kind(name, impl)` 注册机器后端（内置 `local` / `ssh` / `e2b`）；`machine(config)` 注册具名机器；`of(agent?)` 获取当前 Agent 绑定的机器实例执行 `read` / `write` / `exec`。
- **关键事件**：`chatluna/computer-machines-change`、`chatluna/fs-change`。

### `ctx.subagents`（`@chatluna/subagent`）

- **关键方法**：`profile(spec)` 注册预设子代理 Profile；`backend(impl)` 注册外部 CLI 后端（如 `claude`、`codex`、`opencode`、`pi`）；`run(options)` 启动子代理并返回可续接的 `SubagentRun`；`get(id)` / `listRuns()`。
- **关键事件**：`chatluna/subagent-backends-change`、`chatluna/subagent-start`、`chatluna/subagent-stop`。

## 权限、长期记忆

### `ctx.permissions`（`@chatluna/permission`）

- **关键方法**：`define(pattern, opts)` 定义权限项；`provide(pattern, check)` 自定义判定；`rule(input)` / `save(input)` 注册临时或持久规则；`levelOf(subject)` 查询等级；`evaluate(name, input)` / `authorize(name, input)` 执行裁决。
- **关键事件**：`chatluna/permission-settle`（向交互等待器广播裁决结果）。

```ts
export const inject = ['permissions']

export function apply(ctx: Context) {
  ctx.permissions.define('plugin:deploy', {
    description: '允许触发部署流程',
    allow: 4,
    ask: 3,
  })
}
```

### `ctx.memory`（`@chatluna/memory`）

- **关键方法**：`backend(id, factory)` 注册存储后端；`create()` / `update()` / `archive()` / `merge()` 管理条目；`search(input)` 执行向量（`@chatluna/luna-vdb`）与 BM25 混合检索；`extract()` 与 `dream()` 手动触发提取或整理。
- **关键事件**：`chatluna/before-memory-write`、`chatluna/memory-change`。

## 定时、后台、观测、平台

### `ctx.schedule`（`@chatluna/schedule`）

- **关键方法**：`create(input, opts?)` / `set(input)` / `update(id, patch)` / `remove(id)` / `cancel(id)` / `list(filter?)` / `fire(id)`。
- **关键事件**：`chatluna/schedule-fire`。

### `ctx.background`（`@chatluna/background`）

- **关键方法**：`start(input)` 创建后台作业并返回可写入日志与进度的 `BackgroundItem`；`get(id)` / `list()` / `consume(item)`；`item.wait({ timeout, signal })` 等待终态。
- **关键事件**：`chatluna/background-settle`。

### `ctx.trace`（`@chatluna/trace`）

- **关键方法**：`span(ctx, input)` 基于当前上下文创建子 Span（无父 Span 时新建树）；`current(ctx)` 获取当前 Span；`savePayload()` / `getPayload()` 读写脱敏后的请求载荷。
- **关键事件**：`chatluna/span-start`、`chatluna/span-end`。

```ts
export const inject = ['trace']

export async function runWithTrace(ctx: Context) {
  const span = ctx.trace.span(ctx, { name: 'custom:task' })
  try {
    return await span.run(() => doWork())
  } finally {
    span.end()
  }
}
```

### `ctx.chatluna_adapters`（`@chatluna/platform`）

- **关键方法**：`register(descriptor)` 注册新平台适配器描述；`list()` / `states()` / `statuses()` 查询配置状态与在线机器人；`login`（`AdapterLogins`）管理扫码登录轮询流。
- **关键事件**：随机器人启停与配置变更联动刷新 WebUI 状态视图。
