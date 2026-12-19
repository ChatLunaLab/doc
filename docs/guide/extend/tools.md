# 工具开发

向模型注册可调用工具，定义强类型参数、权限判定、运行特征与可见性过滤。

## 定义工具

使用 `@chatluna/tool` 的 `defineTool` 构造工具定义，并通过 `ctx.tools.define()` 注册到上下文。参数校验统一使用 `Schema.args()`，名称必须匹配 `^[a-zA-Z0-9_-]{1,64}$`：

```ts
import type { Context } from 'cordis'
import { Schema } from '@chatluna/schema'
import { defineTool } from '@chatluna/tool'

export const name = 'weather-tool'
export const inject = ['tools'] as const

export function apply(ctx: Context) {
  ctx.tools.define(
    defineTool({
      name: 'get_weather',
      description: 'Get current weather for a city.',
      locales: {
        zh: {
          description: '查询指定城市的当前天气',
          args: { city: '城市名称' }
        }
      },
      args: Schema.args({
        city: Schema.string().description('City name')
      }),
      traits: { effect: 'read', parallel: true },
      async run({ city }) {
        return { city, weather: 'Sunny 26°C' }
      }
    })
  )
}
```

- `description` 与 `args` 描述面向模型，建议使用英文；中文界面展示文本写在 `locales.zh` 中。
- `ctx.tools.define()` 返回 `Disposable` 并自动绑定到当前 Fiber，插件卸载时自动移除工具。

## 权限策略

未显式指定 `permission` 时，工具默认映射为 `tool:<name>`（`effect: 'read'` 默认从信任等级 1 允许，写入或执行类从等级 2 起）。需要按参数细化权限目标时，提供 `permission` 函数：

```ts
defineTool({
  name: 'deploy_service',
  description: 'Deploy a service to an environment.',
  args: Schema.args({ env: Schema.enum(['staging', 'prod']) }),
  traits: { effect: 'exec' },
  permission: ({ env }) => ({
    name: 'deploy:run',
    target: { env },
    risk: env === 'prod' ? 'high' : 'low'
  }),
  async run({ env }) {
    return { status: 'triggered', env }
  }
})
```

如果需要在执行前按动态条件要求人工审批或拦截调用，监听 `chatluna/tool-before` 并操作 `call.review(reason)`、`call.ask(reason)` 或 `call.deny(reason)`：

```ts
ctx.on('chatluna/tool-before', ({ call }) => {
  if (call.tool.name === 'deploy_service') {
    call.review('生产部署前需要确认')
  }
})
```

## 运行特征

`traits` 字段控制并发、超时与工具加载模式：

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `effect` | — | 副作用分类：`'read' \| 'write' \| 'exec' \| 'owner'`，用于权限与文件历史扫描 |
| `parallel` | `false` | 是否允许与其他工具在同一轮并行执行 |
| `timeout` | `180000` | 同步等待毫秒上限（启用 `@chatluna/background` 时超时会转入后台任务） |
| `background` | `true` | 设为 `false` 时超时直接中止，不转入后台任务 |
| `modes` | 全部模式 | 限制工具在 `'native' \| 'search' \| 'code'` 哪些模式下向模型提供 |

## 可见性过滤

使用 `ctx.tools.filter()` 或 `ctx.tools.available()` 在当前作用域收窄可用工具，例如按会话或模型能力动态隐藏不兼容的工具：

```ts
ctx.tools.available({
  tools: ['get_weather'],
  when: (_owner, caps) => (caps?.tools ? undefined : '当前模型不支持工具调用')
})
```

## 注意事项

- 工具参数禁止直接用普通 `Schema.object()` 跳过必填标记；请使用 `Schema.args()`，使模型看到的 JSON Schema 与运行时校验保持一致。
- 如需自定义控制台或轨迹页的展示视图，可补充 `render.call` 与 `render.result` 钩子。

## 下一步

- [提示词分区](./prompts)
- [能力体系](/architecture/tools)
- [权限系统](/architecture/permissions)
