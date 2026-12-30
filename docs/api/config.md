# 插件配置 {#config}

:::info 参考
实例配置记录 Cordis 加载的插件条目。关于条目生效后创建的插件实例及其生命周期，请参阅以下文档。

- [Cordis 插件实例](https://cordis.dev/reference/cordis/cordis/fiber)
- [配置变更](/architecture/configuration)
:::

配置服务读写当前实例的插件树。`id` 指向树上的具体条目，`name` 指向条目使用的模块。

**服务**　`ctx.chatluna.config`　**来源**　[`@chatluna/runtime-config`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/runtime/config/src/service.ts)

## ctx.chatluna.config.entries() {#entries}

列出插件条目或按 ID 查询。相同的模块名可以对应多个条目。

**类型**

```ts twoslash
import type { ConfigEntry } from '@chatluna/runtime-config'
interface ConfigurationService {
// ---cut---
entries(): ConfigEntry[]
entry(id: string): ConfigEntry | undefined
idOf(packageName: string): string | undefined
idOf(packageName: string, fallback: string): string
// ---cut-after---
}
```

`entries()` 返回清单中各条目的声明，包括已停用的条目。`config` 是声明中配置的只读视图。分组和没有配置的条目返回空对象。修改配置请用 [`save()`](#save)。

在同一个文件中，条目 ID 与分组层级无关。例如，`extensions` 分组下的 `hello` 仍然叫 `hello`。如果通过 ID 为 `club` 的 `@cordisjs/include` 加载了另一个文件，其中的 `hello` 就是 `club:hello`。`entry('hello')` 会优先匹配主清单中的 `hello`，其次才在子清单中查找唯一的同名条目。找不到或存在歧义时返回 `undefined`。

`idOf()` 按模块名查找第一个匹配的条目。要操作指定实例，请直接使用它的完整 ID。

**示例**

```ts twoslash
import type {} from '@chatluna/runtime-config'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const entry = ctx.chatluna.config.entry('koishi')
if (entry) console.log(entry.id)
```

## ctx.chatluna.config.configFor() {#config-for}

读取指定引擎使用的插件配置。服务先取出 `engines`，再把 `engines[engine]` 中的字段浅合并到基础配置上。嵌套对象会整体替换。找不到条目时返回空对象。

```ts twoslash
interface ConfigurationService {
// ---cut---
configFor(id: string, engine: string): Record<string, unknown>
// ---cut-after---
}
```

## ctx.chatluna.config.fileStamp() {#file-stamp}

`fileStamp(id)` 返回条目所在文件的版本标识。传入的 ID 无法唯一确定条目时，调用会抛出错误。省略 `id` 时取得主清单的版本。`read()` 返回主清单的文本。

**类型**

```ts twoslash
interface ConfigurationService {
// ---cut---
fileStamp(id?: string): Promise<string>
read(): Promise<string>
// ---cut-after---
}
```

## ctx.chatluna.config.create() {#create}

创建一个插件条目并返回实际使用的 ID。`name` 指定要加载的包，`parent` 指定父分组，省略时添加到根节点。`by` 记录操作者。

**类型**

```ts twoslash
import type { CreateEntry, CreateGroup, MoveEntry } from '@chatluna/runtime-config'
interface ConfigurationService {
// ---cut---
create(input: CreateEntry): Promise<string>
group(input: CreateGroup): Promise<string>
label(id: string, label: string | undefined, options: { by: string }): Promise<void>
move(input: MoveEntry): Promise<void>
// ---cut-after---
}
```

`group()` 创建分组。`label()` 修改显示名称，传入 `undefined` 可移除自定义名称。`move()` 只能在同一个文件中移动条目。它先从原位置取出 `ids` 指定的条目，再按 `position` 插入目标分组 `parent`。`position` 从 0 开始，省略时追加到末尾。

## ctx.chatluna.config.save() {#save}

保存已有条目的配置。`revision` 是**开始编辑时**取得的文件版本。提交时如果磁盘上的版本已经改变，服务会拒绝保存。

```ts twoslash
import type { SaveEntry } from '@chatluna/runtime-config'
interface ConfigurationService {
// ---cut---
save(input: SaveEntry): Promise<void>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/runtime-config'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const config = ctx.chatluna.config
const revision = await config.fileStamp('hello')
const entry = config.entry('hello')
//    ^?
if (entry) {
  await config.save({
    id: entry.id,
    by: 'greeting-editor',
    revision,
    options: { config: { ...entry.config, greeting: '晚上好' } }
  })
}
```

## ctx.chatluna.config.reset() {#reset}

`reset()` 停用条目并清空它的配置。`erase()` 从插件树删除条目。对已经移除的条目再次调用 `erase()` 会直接返回。

```ts twoslash
interface ConfigurationService {
// ---cut---
reset(id: string, options: { by: string }): Promise<void>
erase(id: string, options: { by: string }): Promise<void>
// ---cut-after---
}
```

## ctx.chatluna.config.change() {#change}

提交单个变更或带有同一批次元数据的一组变更。多个相互依赖的修改应在同一批次提交。

**类型**

```ts twoslash
import type { ChangeBatch, ConfigurationChange } from '@chatluna/runtime-config'
interface ConfigurationService {
// ---cut---
change(input: ConfigurationChange & ChangeBatch): Promise<void>
changeMany(
  changes: readonly ConfigurationChange[],
  meta: ChangeBatch
): Promise<void>
// ---cut-after---
}
```

`change()` 和 `changeMany()` 对已有条目应用 `options` 中的字段。条目尚不存在时，需要在 `options.name` 中指定模块名。新条目默认添加到 `extensions` 分组，也可以通过 `group` 指定其他分组。

## ctx.chatluna.config.edit() {#edit}

在同一次编辑中依次修改插件树。`apply` 接收一个 `ConfigTransaction`，它的方法可以使用前一步返回的条目 ID。编辑成功后，`edit()` 返回 `apply` 的结果。

```ts twoslash
import type { ConfigWriteInput } from '@chatluna/runtime-config'
interface ConfigurationService {
// ---cut---
edit<T>(input: ConfigWriteInput<T> | ((
  write: (change: ConfigWriteInput<T>) => Promise<T>
) => Promise<T>)): Promise<T>
// ---cut-after---
}
```

**示例**

下面的代码新建一个分组，再把问候插件加入这个分组。如果创建插件失败，写入器会尝试将涉及的文件恢复到本次编辑前的状态。

```ts twoslash
import type {} from '@chatluna/runtime-config'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const id = await ctx.chatluna.config.edit({
  by: 'greeting-editor',
  async apply(tx) {
    const parent = await tx.group({ label: '问候' })
    return tx.create({ name: 'chatluna-plugin-hello', parent })
  }
})
```

编辑现有条目时可以使用 `tx.save()`、`tx.move()` 和 `tx.erase()`。如果还要在提交前后执行其他操作，可以给 `edit()` 传入函数，在其中调用并等待 `write(input)`。整个回调共用一个队列位置。

:::warning
在回调中直接调用并等待 `ctx.chatluna.config.save()` 等写入方法会造成死锁。这些方法要等当前编辑退出队列后才能执行。
:::

## ctx.chatluna.config.transact() {#transact}

将涉及主清单的写入操作加入队列。`transact()` 在调用 `apply` 前就保存主清单的原文。[`edit()`](#edit) 在第一次修改某个文件的条目时才保存该文件。

```ts twoslash
import type { ConfigWriteInput } from '@chatluna/runtime-config'
interface ConfigurationService {
// ---cut---
transact<T>(input: ConfigWriteInput<T>): Promise<T>
// ---cut-after---
}
```

如果只是同时修改几个插件，可以直接使用 [`changeMany()`](#change)。

**参考** [配置变更](/architecture/configuration)

## ctx.chatluna.config.replace() {#replace}

`replace()` 接受完整清单文本。`reload()` 重新加载磁盘上的清单。`by` 标识操作者。

**类型**

```ts twoslash
interface ConfigurationService {
// ---cut---
replace(
  text: string,
  options: { by: string; reason?: string }
): Promise<void>
reload(options: { by: string }): Promise<void>
// ---cut-after---
}
```
