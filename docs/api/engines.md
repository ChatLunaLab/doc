# 执行引擎 {#engines}

:::info 参考
ChatLuna 使用 Cordis 子插件为每个代理挂载执行引擎。关于插件实例和服务的作用域，请参阅以下文档。

- [Cordis 插件实例](https://cordis.dev/reference/cordis/cordis/fiber)
- [Cordis 上下文](https://cordis.dev/reference/cordis/cordis/context)
- [执行引擎](/guide/extend/engines)
- [引擎事件](./engine-events)
:::

一个引擎定义一类会话使用的配置、预设和执行钩子。引擎注册在实例上，挂载时为具体的 Agent 创建运行作用域。

**服务**　`ctx.engines`　**来源**　[`@chatluna/engine`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/engine/core/src/service.ts)

## ctx.engines.register() {#register}

注册引擎定义，或向指定引擎追加扩展。替换同名定义时需显式指定 `replace`。注销函数只管理本次注册。

**类型**

```ts twoslash
import type { Engine, EngineExtension } from '@chatluna/engine'
import type { Disposable } from 'cordis'
interface EnginesService {
// ---cut---
register<C = unknown>(
  engine: Engine<C>,
  options?: { replace?: boolean }
): Disposable
extend<C = unknown>(
  engineId: string,
  extension: EngineExtension<C>
): Disposable
// ---cut-after---
}
```

`extend()` 的第二个参数可以声明 `inject`。每个 Agent 挂载引擎时，Cordis 会在扩展自己的子插件中解析这些依赖，并将子上下文传给 `apply`。扩展仅在部分功能中使用某项服务时，也可以在 `apply` 里调用 `ctx.inject()`。示例见[扩展已有引擎](/guide/extend/engines#extending-an-engine)。

## ctx.engines.list() {#list}

`list()` 列出已注册的定义。`enabled()` 只返回已启用的引擎。`resolve()` 按 ID 查询定义，`isEnabled()` 检查启用状态。

**类型**

```ts twoslash
import type { Engine } from '@chatluna/engine'
interface EnginesService {
// ---cut---
list(): readonly Engine<any>[]
enabled(): readonly Engine<any>[]
isEnabled(id: string): boolean
resolve(id: string): Engine<any> | undefined
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/engine'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const ids = ctx.engines.enabled().map(engine => engine.id)
```

## ctx.engines.runtimeOf() {#runtime-of}

读取引擎绑定的运行时 ID，或取得经过引擎限制的[运行时能力](./agent-runtime#capabilities)。省略 `Engine.runtime` 时使用 `loop`。查询未注册的引擎也会得到默认值，需要确认引擎存在时先调用 `resolve()`。

```ts twoslash
import type { RuntimeCapabilities } from '@chatluna/agent'
interface EnginesService {
// ---cut---
runtimeOf(id: string): string
capabilitiesOf(id: string): RuntimeCapabilities
// ---cut-after---
}
```

`ctx.agents.capabilitiesOf()` 接收**运行时 ID**，`ctx.engines.capabilitiesOf()` 接收**引擎 ID**。例如，两个引擎都使用 `loop`，其中一个可以单独关闭分叉。浏览器通过 [GET /api/engines](./http-models#engines) 取得各引擎的实际能力。

## ctx.engines.configOf() {#config-of}

查询引擎的配置构型或读取已挂载 Agent 的引擎配置。读取前者无需启动会话。

**类型**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { Schema } from '@chatluna/schema'
interface EnginesService {
// ---cut---
configOf(engineId: string): Schema | undefined
agentConfigOf(agent: Agent, engineId?: string | undefined): unknown
// ---cut-after---
}
```

## ctx.engines.presetsFor() {#presets-for}

`presetsFor(id)` 列出指定引擎支持的预设。`presetOf(agent)` 返回当前生效的预设 ID。要读取对应的预设记录，使用 [`agent.preset`](./agent#preset)。

**类型**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { PresetRecord } from '@chatluna/preset'
interface EnginesService {
// ---cut---
presetsFor(id: string): readonly PresetRecord[]
presetOf(agent: Agent): string | undefined
switchPreset(agent: Agent, presetId: string | undefined): void
// ---cut-after---
}
```

**详细信息**

`switchPreset()` 为已挂载引擎的 Agent 指定下一轮要使用的预设。传入 `undefined` 时，引擎会改用默认预设。没有挂载引擎时，调用会直接返回。

例如，当前回合正在使用 `proofread`。调用 `ctx.engines.switchPreset(agent, 'translate')` 后立即读取 `ctx.engines.presetOf(agent)`，结果仍是 `'proofread'`。直到[下一轮开始](/architecture/engine#turn-preset)，引擎才会检查并挂载新预设。要在切换成功后收到通知，可以监听 [`chatluna/engine-preset`](./engine-events#chatluna-engine-preset)。

## ctx.engines.mount() {#mount}

在传入的上下文中为 Agent 挂载引擎，异步返回清理函数。常规聊天流程由会话服务负责挂载。

**类型**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { Context, Disposable } from 'cordis'
interface EnginesService {
// ---cut---
mount(
  ctx: Context,
  agent: Agent,
  engineId: string,
  rawConfig?: unknown,
  presetId?: string | undefined
): Promise<Disposable>
// ---cut-after---
}
```
