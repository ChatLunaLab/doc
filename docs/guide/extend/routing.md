# 路由命名空间

为插件注册支持按群聊、机器人或用户分层继承与覆写的配置命名空间，并自动接入控制台「场景规则」页面。

## 定义命名空间

通过 `ctx.routing.define()` 注册命名空间，并借助模块增强扩展 `@chatluna/routing` 的 `RuleValueMap`，使读取配置具备完整的 TypeScript 类型：

```ts
import type { Context } from 'cordis'
import { type InferOutput, Schema } from '@chatluna/schema'
import '@chatluna/routing'

const WelcomeSettings = Schema.object({
  enabled: Schema.boolean().default(false).label('启用欢迎语'),
  message: Schema.string().default('欢迎加入对话').label('欢迎文本')
}).label({ zh: '迎新设置', en: 'Welcome' })

declare module '@chatluna/routing' {
  interface RuleValueMap {
    welcome: InferOutput<typeof WelcomeSettings>
  }
}

export const name = 'welcome-routing'
export const inject = ['routing'] as const

export function apply(ctx: Context) {
  ctx.routing.define('welcome', {
    schema: WelcomeSettings,
    ui: { tab: 'rules.capabilities', order: 60 },
    applies: 'live'
  })
}
```

| 参数 | 说明 |
| --- | --- |
| `schema` | 命名空间配置构型，用于合并默认值、校验输入与渲染场景规则表单 |
| `ui.tab` | 挂载的标签页（内置包括 `rules.basic`、`rules.reply`、`rules.capabilities`、`rules.safety`、`rules.plugins` 等） |
| `ui.place` | 设为 `'page'` 时生成独立子页面 `/routing/<ns>`；设为 `'/path'` 时跳转自定义 WebUI 路由 |
| `applies` | `'live'`（立即生效）或 `'session'`（新会话生效），用于在控制台提示生效时机 |
| `merge` | `'deep'`（默认，对象递归合并、数组替换）或 `'replace'` |

如果需要独立的大标签页，可先调用 `ctx.routing.tab({ id: 'welcome', order: 80 })`，再在 `define` 中指定 `ui: { tab: 'welcome' }`。

## 读取规则值

处理消息或对话请求时，不要直接读取数据库或配置文件，统一调用 `ctx.routing.get(session, ns)`（也可传入 `RoutingSubject`）：

```ts
const settings = ctx.routing.get(session, 'welcome')
if (settings.enabled) {
  await session.send(settings.message)
}
```

`ctx.routing.get()` 会从 `global` 规则起按匹配优先级逐层合并，尊重路径锁（`locked`），并补齐 Schema 默认值后返回冻结对象。

## 条件谓词

当规则需要匹配自定义的运行时条件时，使用 `ctx.routing.predicate()` 注册轻量级同步判断器：

```ts
ctx.routing.predicate('welcome:work-hours', {
  evaluate: () => {
    const hour = new Date().getHours()
    return hour >= 9 && hour < 18
  }
})
```

自定义谓词不会进入按会话身份缓存的静态匹配分支，因此 `evaluate` 必须保持同步、快速且无副作用。

## 规则迁移

当命名空间字段结构发生不兼容变更时，在 `define` 中递增 `version` 并提供 `migrate` 步进函数：

```ts
ctx.routing.define('welcome', {
  schema: WelcomeSettings,
  version: 2,
  migrate: {
    2: (rule) => {
      // 将 rule.values['welcome'] 从 v1 升级到 v2
    }
  }
})
```

## 注意事项

- Schema 中声明的 `.default()` 是运行时默认值的唯一来源，请勿在读取代码里写与 Schema 冲突的兜底值。
- 当命名空间需要同时挂载于「设置」页面时，可在 `ctx.schemas.section({ surface: 'settings', key: 'welcome', ... })` 中复用同一命名空间键。

## 下一步

- [配置构型](../plugin/schema)
- [执行引擎](./engines)
- [消息管线](/architecture/chat-pipeline)
