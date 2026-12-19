# Cordis 基础

ChatLuna v2 直接运行在官方 Cordis 4 微内核上，插件通过 `Context` 声明生命周期与依赖，通过 `Service` 暴露跨包能力，通过事件系统解耦协作，并使用 `@chatluna/schema` 统一描述配置与工具参数。

## `Context` 生命周期

每个插件都是一个导出的模块（或对象），包含 `name`、`inject`、`Config` 与同步 `apply(ctx, config)` 入口。所有注册行为（监听器、路由、定时器、服务）都应绑定到当前上下文的 `ctx.effect()`，以便插件卸载或热重载时自动释放。

| API | 作用 |
| :--- | :--- |
| `ctx.plugin(plugin, config?)` | 在当前 Fiber 下挂载子插件，返回清理函数 |
| `ctx.inject(deps, callback)` | 声明式等待 `deps` 服务全部就绪后再挂载子树；依赖失效时自动回收 |
| `ctx.get(name)` | 按需读取可选服务，未加载时返回 `undefined`（禁止用于必需依赖或轮询） |
| `ctx.effect(fn, label?)` | 绑定同步初始化与清理逻辑；卸载时按自下而上顺序执行返回的函数 |
| `ctx.logger` | 获取当前插件作用域日志器（插件名建议以 `chatluna-` 开头） |

```ts
import type { Context } from 'cordis'

export const name = 'chatluna-example'
export const inject = ['database']

export function apply(ctx: Context) {
  ctx.inject(['tools'], (scoped) => {
    scoped.effect(() => {
      const timer = setInterval(() => scoped.logger.debug('tick'), 60_000)
      return () => clearInterval(timer)
    })
  })
}
```

## `Service` 声明注入

服务继承 `cordis` 的 `Service` 基类，通过 `super(ctx, 'service_name')` 注册到全局容器（命名规范为 `snake_case`），并通过 TypeScript 模块增强补全类型。

```ts
import { Context, Service } from 'cordis'

export default class GreetingService extends Service {
  static inject = ['database']

  constructor(ctx: Context) {
    super(ctx, 'greeting')
  }

  hello(target: string) {
    return `Hello, ${target}`
  }
}

declare module 'cordis' {
  interface Context {
    greeting: GreetingService
  }
}
```

## `Events` 调度模式

Cordis 4 支持四种事件分发机制，并可通过可选首参（如 `Session` 或带 `[Context.filter]` 的上下文载体）限定匹配作用域：

| 方法 | 执行语义 | 适用场景 |
| :--- | :--- | :--- |
| `ctx.emit(name, ...args)` | 同步触发广播，不等待异步监听器返回值 | 状态通知（如 `chatluna/agent-status`） |
| `ctx.parallel(name, ...args)` | 并行等待全部异步监听器完成 | 并行钩子（如 `character/prepare`、`chatluna/rules-change`） |
| `ctx.serial(name, ...args)` | 按顺序串行执行；返回真值可中断（如 veto） | 有序拦截（如 `chat/before-receive`、`character/before-turn`） |
| `ctx.bail(name, ...args)` | 串行执行，首个返回非空结果的监听器直接截断并返回 | 校验与回退链（如 `ai/unavailable`、`chatluna/skill-check`） |
| `ctx.waterfall(name, ...args)` | 洋葱模型，监听器需调用 `next()` 将载荷向下传递 | 出站改写（如 `chat/before-send`） |

```ts
declare module 'cordis' {
  interface Events {
    'greeting/before-send'(payload: { text: string }): Promise<boolean | void>
  }
}

export function apply(ctx: Context) {
  ctx.on('greeting/before-send', async (payload) => {
    if (!payload.text.trim()) return true
  })
}
```

## `@chatluna/schema`

`@chatluna/schema` 封装了 `Schema`（底层基于 Schemastery），用于同一份定义同时驱动 **TypeScript 类型推导（`InferOutput`）、运行时校验、JSON Schema 导出（工具参数）与 WebUI 表单渲染**。项目中禁止引入 `zod`。

| 构造器 / 修饰器 | 用途 |
| :--- | :--- |
| `Schema.string()` / `Schema.number()` / `Schema.natural()` / `Schema.boolean()` | 基础标量类型（`natural` 为非负整数） |
| `Schema.const(v)` / `Schema.union([...])` / `Schema.intersect([...])` | 字面量与组合类型 |
| `Schema.object({...})` / `Schema.array(s)` / `Schema.dict(s)` | 对象、数组与字典 |
| `.default(v)` / `.required()` / `.min(n)` / `.max(n)` / `.pattern(re)` | 默认值与约束校验 |
| `.label(text)` / `.description(text)` / `.collapse()` | WebUI 表单标签、说明与折叠分组 |
| `.role('secret' \| 'textarea' \| ...)` / `.i18n({ zh, en })` | 凭据脱敏存储标记、控件形态与双语词条 |
| `modelAddressSchema(...)` / `judgeModelSchema(...)` | ChatLuna 专属模型选择器构型 |

```ts
import { type InferOutput, Schema } from '@chatluna/schema'

export const Config = Schema.object({
  endpoint: Schema.string().default('https://api.example.com').description('服务地址'),
  apiKey: Schema.string().role('secret').required().description('访问密钥'),
  timeout: Schema.number().min(1).default(30).description('请求超时（秒）'),
})

export type Config = InferOutput<typeof Config>
```

## 相关页面

- [核心服务](./core-services)：查看基于 Cordis 构建的内核服务契约。
- [插件生命周期指南](/guide/plugin/lifecycle)：面向开发者的详细示例与常见陷阱。
