# 执行引擎 {#engines}

:::info 参考
ChatLuna 使用 Cordis 子插件为每个代理挂载执行引擎。关于插件实例和服务的作用域，请参阅以下文档。

- [Cordis 插件实例](https://cordis.dev/reference/cordis/cordis/fiber)
- [Cordis 上下文](https://cordis.dev/reference/cordis/cordis/context)
- [执行引擎](/guide/extend/engines)
:::

一个引擎定义一类会话使用的配置、预设和执行钩子。引擎注册在实例上，挂载时为具体的 Agent 创建运行作用域。

**服务**　`ctx.engines`　**来源**　[`@chatluna/engine`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/engine/core/src/service.ts)

## ctx.engines.register() {#register}

注册引擎定义，或向指定引擎追加扩展。替换同名定义时需显式指定 `replace`。注销函数只管理本次注册。

**类型**

```ts
register<C = unknown>(
  engine: Engine<C>,
  options?: { replace?: boolean }
): Disposable
extend<C = unknown>(
  engineId: string,
  extension: EngineExtension<C>
): Disposable
```

## ctx.engines.list() {#list}

`list()` 列出已注册的定义。`enabled()` 只返回已启用的引擎。`resolve()` 按 ID 查询定义，`isEnabled()` 检查启用状态。

**类型**

```ts
list(): readonly Engine<any>[]
enabled(): readonly Engine<any>[]
isEnabled(id: string): boolean
resolve(id: string): Engine<any> | undefined
```

**示例**

```ts
const ids = ctx.engines.enabled().map(engine => engine.id)
```

## ctx.engines.configOf() {#config-of}

查询引擎的配置构型或读取已挂载 Agent 的引擎配置。读取前者无需启动会话。

**类型**

```ts
configOf(engineId: string): Schema | undefined
agentConfigOf(agent: Agent, engineId?: string | undefined): unknown
```

## ctx.engines.presetsFor() {#presets-for}

`presetsFor()` 按引擎筛选兼容的预设。`presetOf()` 查询当前 Agent 使用的预设，`switchPreset()` 修改该实例的选择。

**类型**

```ts
presetsFor(id: string): readonly PresetRecord[]
presetOf(agent: Agent): string | undefined
switchPreset(agent: Agent, presetId: string | undefined): void
```

## ctx.engines.mount() {#mount}

在传入的上下文中为 Agent 挂载引擎，异步返回清理函数。常规聊天流程由会话服务负责挂载。

**类型**

```ts
mount(
  ctx: Context,
  agent: Agent,
  engineId: string,
  rawConfig?: unknown,
  presetId?: string | undefined
): Promise<Disposable>
```
