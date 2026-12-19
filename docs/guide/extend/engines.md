# 执行引擎

将提示词、工具集合、停止条件与每步钩子打包为独立的对话引擎，供用户在场景规则中按会话切换。

## 定义引擎

使用 `@chatluna/engine` 的 `defineEngine()` 包装 `Engine` 规约，返回值本身就是一个标准 Cordis 插件，在清单或代码中加载后会自动注册到 `ctx.engines`：

```ts
import { type InferOutput, Schema } from '@chatluna/schema'
import { defineEngine, type Engine } from '@chatluna/engine'

const FocusConfig = Schema.object({
  maxSteps: Schema.natural().default(6).label('最大步数'),
  instruction: Schema.string().default('保持回答精简。').label('补充指令')
}).role('strict')

type FocusConfig = InferOutput<typeof FocusConfig>

export const focusEngineSpec: Engine<FocusConfig> = {
  id: 'focus',
  label: { zh: '专注', en: 'Focus' },
  description: '限制单轮步数并附带固定指令的轻量引擎。',
  config: FocusConfig,
  routing: {
    'chat.merge': { set: { busy: 'merge', store: 'turn' } }
  },
  apply(ctx, config) {
    ctx.prompt.block({
      id: 'focus:instruction',
      zone: 'system',
      order: 120,
      content: config.instruction
    })
    ctx.agents.stopWhen(({ step }) => step >= config.maxSteps)
  }
}

export const focusEngine = defineEngine(focusEngineSpec)

export const name = focusEngine.name
export const inject = focusEngine.inject
export const Config = focusEngine.Config
export const apply = focusEngine
export default focusEngine
```

## 代理作用域

`Engine.apply(ctx, config)` 运行在**当前会话 Agent 的专属子上下文**中：

- 调用 `ctx.prompt.block()`、`ctx.tools.define()`、`ctx.tools.filter()`、`ctx.agents.prepareStep()` 与 `ctx.agents.stopWhen()` 时，所有注册项仅对该 Agent 生效。
- 切换预设、卸载插件或销毁会话时，该子 Fiber 自动释放。
- 引擎的 `config` 在会话挂载引擎时结合场景规则解析，因此带有 `.role('strict')` 时请确保只声明属于该引擎自身的字段。

## 扩展现有引擎

如果不需要新建整套引擎，只是为已有引擎（如 `agent` 或 `character`）追加独立配置段与挂载逻辑，调用 `ctx.engines.extend(engineId, extension)`：

```ts
import type { Context } from 'cordis'
import { Schema } from '@chatluna/schema'
import '@chatluna/engine'

export const name = 'focus-addon'
export const inject = ['engines'] as const

export function apply(ctx: Context) {
  ctx.engines.extend('agent', {
    id: 'myAddon',
    config: Schema.object({
      tag: Schema.string().default('v1').label('标记')
    }),
    apply(scope, section) {
      scope.prompt.block({
        id: 'addon:tag',
        zone: 'context',
        order: 1050,
        content: `addon=${section.tag}`
      })
    }
  })
}
```

扩展的 `config` 会自动合并进 `ctx.engines.configOf(engineId)` 并在控制台对应引擎的配置表单中显示。

## 状态事件

- `ctx.engines.state(cid)`：获取指定会话通道的 `ChannelState`（`get` / `set` / `delete`），状态变更时触发 `chatluna/engine-state` 事件。
- `chatluna/engine-mount` 与 `chatluna/engine-unmount`：引擎挂载或卸载时触发，携带 `{ agent, engine, ctx, config }`。
- `chatluna/engine-turn`：每回合开始前并行触发，可读取当前 `turn` 与 `input`。

## 注意事项

- `Engine.id` 在全局必须唯一（除非传入 `{ replace: true }` 显式替换）。
- 若引擎仅接受特定类型的预设，请配置 `presets: { accept, check, default }`，框架会在回合开始前校验并拒绝不兼容的预设。

## 下一步

- [会话引擎架构](/architecture/engine)
- [提示词分区](./prompts)
- [路由命名空间](./routing)
