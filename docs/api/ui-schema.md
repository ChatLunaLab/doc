# 动态构型 {#ui-schema}

:::info 参考
[`@chatluna/ui-schema-registry`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/ui/schema-registry/src/index.ts) 提供 `ctx.chatluna.schemas`。它允许插件在运行时提供选项列表，或将配置的一部分添加到控制台已有的设置面板。

- [指南 · 配置构型](/guide/plugin/schema)
- [表单元数据](./schema#form)
- [路由配置视图](/guide/extend/routing-views)
:::

## ctx.chatluna.schemas.define() {#define}

注册一个具名的构型。选项取决于当前实例时，可以传入一个函数，在控制台请求这个构型时再获取选项。

**类型**

```ts twoslash
import type { Schema } from '@chatluna/schema'
import type { Context, Disposable } from 'cordis'
interface SchemaRegistryService {
// ---cut---
define(name: string, source: SchemaResolver): Disposable
define(name: string, source: Schema): Disposable

// ---cut-start---
}
// ---cut-end---
type SchemaResolver = (input: {
  doc: Record<string, unknown>
  path?: string
  ctx: Context
}) => Schema | Promise<Schema>
```

**示例**

假设一个插件允许管理员选择执行任务的机器。用字符串保存机器名，表单中的选项则从[执行环境](./computer#list)中读取。

```ts twoslash
import type { Context } from 'cordis'
import { Schema } from '@chatluna/schema'
import type {} from '@chatluna/computer'
import type {} from '@chatluna/ui-schema-registry'

export const inject = ['chatluna:schemas', 'chatluna:computer']

export const Config = Schema.object({
  machine: Schema.string().role('dynamic', { name: 'club.machine' }).default('local')
})

export function apply(ctx: Context) {
  ctx.chatluna.schemas.define('club.machine', () => {
    const names = ctx.chatluna.computer.list().map(machine => machine.name)
    return Schema.union(names.map(name => Schema.const(name)))
  })
  ctx.on('chatluna/computer-machines-change', () => {
    ctx.chatluna.schemas.invalidate('club.machine')
  })
}
```

`role('dynamic', { name })` 选择表单控件。这里声明的字段仍然是字符串。内置的工作区插件已经注册了 `machine` 和 `machines` 两个名称。如果只需要现成的单选或多选列表，可以直接[复用它们](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/computer/computer/src/plugins/routing.ts)。

同名构型以最后注册的定义为准。撤销这次注册后，之前的定义重新生效。

## ctx.chatluna.schemas.resolve() {#resolve}

解析当前定义，合并已经注册的扩展。`doc` 是当前表单的数据，`path` 标识字段位置。动态函数的求值超时为 3 秒。名称没有对应的定义或扩展时，调用会抛出错误。

```ts twoslash
import type { Schema } from '@chatluna/schema'
interface SchemaRegistryService {
// ---cut---
resolve(name: string, doc?: Record<string, unknown>, path?: string): Promise<Schema>
staticSchema(name: string): Schema | undefined
snapshot(): Record<string, Schema>
names(): readonly string[]
// ---cut-after---
}
```

`staticSchema()` 只读取静态构型。以上面的 `club.machine` 为例，`staticSchema('club.machine')` 返回 `undefined`，而 `await ctx.chatluna.schemas.resolve('club.machine')` 返回当前可选机器的构型。`snapshot()` 只收录静态结果，`names()` 则包括所有定义和扩展的名称。

## ctx.chatluna.schemas.extend() {#extend}

为已命名的构型添加字段。扩展按 `order` 从小到大排列，再与原构型通过 `Schema.intersect()` 合并。默认顺序为 `0`。

```ts twoslash
import type { Schema } from '@chatluna/schema'
import type { Disposable } from 'cordis'
interface SchemaRegistryService {
// ---cut---
extend(name: string, schema: Schema, order?: number): Disposable
// ---cut-after---
}
```

## ctx.chatluna.schemas.invalidate() {#invalidate}

通知订阅者重新获取指定的构型。例如上面的机器列表在新增执行环境后就需要刷新。一次可以传入多个名称。

```ts twoslash
interface SchemaRegistryService {
// ---cut---
invalidate(...names: string[]): void
// ---cut-after---
}
```

**参考** [`schemas/changed`](./webui-events#schemas-changed)

## ctx.chatluna.schemas.section() {#section}

将一个配置区块注册到设置面板。`surface` 为 `'settings'`，`scope` 指定目标面板的作用域，省略时使用 `chatluna.chat`。`order` 默认为 `100`。

```ts twoslash
import type { ResolvedSection, SectionDecl } from '@chatluna/ui-schema-registry'
import type { Disposable } from 'cordis'
interface SchemaRegistryService {
// ---cut---
section(decl: SectionDecl): Disposable
sections(surface: 'settings', scope?: { engine?: string }): Promise<ResolvedSection[]>
// ---cut-after---
}
```

例如，在上面的 `apply()` 中加入下面这段代码，就能将执行环境选项注册到「智能体」设置的作用域。请将 `plugin` 换成你自己的包名。

```ts twoslash
import { Schema } from '@chatluna/schema'
import type {} from '@chatluna/ui-schema-registry'
import type { Context } from 'cordis'
const Config = Schema.object({ machine: Schema.string().default('local') })
declare const ctx: Context
// ---cut---
ctx.chatluna.schemas.section({
  surface: 'settings',
  scope: 'chatluna.agent',
  id: 'club.machine',
  plugin: 'chatluna-plugin-club',
  schema: Config
})
```

`sections()` 返回按顺序排列的可见区块。可以通过 `engines` 限制适用的引擎，通过 `vary(engine)` 为不同引擎提供不同的构型。

## ctx.chatluna.panel.registerTab() {#register-tab}

[`@chatluna/ui-panel-registry`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/ui/ui-panel-registry/src/index.ts) 提供 `ctx.chatluna.panel`，按作用域将配置区块组合到同一个标签页。注册新标签页时，请在插件中注入这个服务。客户端可以通过 `panel.sections` 列出面板，再用 `panel.section` 按 ID 读取表单。要在「对话设置」中增加一个可按群配置的标签页，请用 [`ctx.chatluna.routing.tab()`](/guide/extend/routing-views#tabs)。

```ts twoslash
import type { PanelTab } from '@chatluna/ui-panel-registry'
import type { Disposable } from 'cordis'
interface ChatLunaPanel {
// ---cut---
registerTab(input: PanelTabInput): Disposable
tabs(): readonly PanelTab[]
tab(id: string): PanelTab | undefined

// ---cut-start---
}
// ---cut-end---
interface PanelTabInput {
  id: string
  title: string
  description?: string
  order?: number
  scope?: string
}
```

`scope` 默认为 `id`，`order` 默认为 `100`。`registerTab()` 返回撤销注册的函数，可以用 `ctx.effect()` 在插件卸载时调用它。

```ts twoslash
import type {} from '@chatluna/ui-panel-registry'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.effect(() => ctx.chatluna.panel.registerTab({
  id: 'club',
  title: '天文社',
  scope: 'club.settings'
}))
```

将上一个例子的 `scope` 改为 `'club.settings'` 后，这个区块就属于新标签页了。面板通过 `plugin` 查找实际的配置条目。找不到对应条目时，该区块只读。启用凭据服务时，保存前会对有配置构型的条目[校验完整配置](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/ui/ui-panel-registry/src/data.ts)，再通过 [`changeMany()`](./config#change) 一次提交修改。
