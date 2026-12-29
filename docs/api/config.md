# 插件配置 {#config}

:::info 参考
实例配置记录 Cordis 加载的插件条目。关于条目生效后创建的插件实例及其生命周期，请参阅以下文档。

- [Cordis 插件实例](https://cordis.dev/reference/cordis/cordis/fiber)
- [配置变更](/architecture/configuration)
:::

配置服务读写当前实例的插件树。`id` 指向树上的具体条目，`name` 指向条目使用的模块。

**服务**　`ctx.chatluna_config`　**来源**　[`@chatluna/runtime-config`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/runtime/config/src/service.ts)

## ctx.chatluna_config.entries() {#entries}

列出插件条目或按 ID 查询。相同的模块名可以对应多个条目。

**类型**

```ts
entries(): ConfigEntry[]
entry(id: string): ConfigEntry | undefined
idOf(packageName: string): string | undefined
idOf(packageName: string, fallback: string): string
```

`idOf()` 返回第一个匹配的条目 ID。要操作指定实例，请直接使用该条目的 `id`。`config` 是运行中配置的只读视图，修改配置时请调用 [`save()`](#save)。

**示例**

```ts
const entry = ctx.chatluna_config.entry('koishi')
if (entry) console.log(entry.id)
```

## ctx.chatluna_config.configFor() {#config-for}

读取指定引擎使用的插件配置。服务先取出 `engines`，再把 `engines[engine]` 中的字段浅合并到基础配置上。嵌套对象会整体替换。找不到条目时返回空对象。

```ts
configFor(id: string, engine: string): Record<string, unknown>
```

## ctx.chatluna_config.fileStamp() {#file-stamp}

`fileStamp()` 取得文件版本标识。`read()` 返回整份清单文本。编辑表单时保留读取时的版本标识，以便检测并发修改。

**类型**

```ts
fileStamp(): string
read(): string
```

## ctx.chatluna_config.create() {#create}

创建一个插件条目并返回实际使用的 ID。`name` 指定要加载的包，`parent` 指定父分组，省略时添加到根节点。`by` 记录操作者。

**类型**

```ts
create(input: CreateEntry): Promise<string>
group(input: CreateGroup): Promise<string>
label(id: string, label: string | undefined, options: { by: string }): Promise<void>
move(input: MoveEntry): Promise<void>
```

`group()` 创建分组。`label()` 修改显示名称，传入 `undefined` 可移除自定义名称。`move()` 接收要移动的 `ids`、目标分组 `parent` 和可选的插入位置 `position`。

## ctx.chatluna_config.save() {#save}

保存已有条目的配置。`revision` 是**开始编辑时**取得的文件版本。提交时如果磁盘上的版本已经改变，服务会拒绝保存。

```ts
save(input: SaveEntry): Promise<void>
```

**示例**

```ts
const config = ctx.chatluna_config
const revision = config.fileStamp()
const entry = config.entry('hello')
if (entry) {
  await config.save({
    id: entry.id,
    by: 'greeting-editor',
    revision,
    options: { config: { ...entry.config, greeting: '晚上好' } }
  })
}
```

## ctx.chatluna_config.reset() {#reset}

`reset()` 停用条目并清空它的配置。`erase()` 从插件树删除条目。对已经移除的条目再次调用 `erase()` 会直接返回。

```ts
reset(id: string, options: { by: string }): Promise<void>
erase(id: string, options: { by: string }): Promise<void>
```

## ctx.chatluna_config.change() {#change}

提交单个变更或带有同一批次元数据的一组变更。多个相互依赖的修改应在同一批次提交。

**类型**

```ts
change(input: ConfigurationChange & ChangeBatch): Promise<void>
changeMany(
  changes: readonly ConfigurationChange[],
  meta: ChangeBatch
): Promise<void>
```

`change()` 和 `changeMany()` 对已有条目应用 `options` 中的字段。条目尚不存在时，需要在 `options.name` 中指定模块名。新条目默认添加到 `extensions` 分组，也可以通过 `group` 指定其他分组。

## ctx.chatluna_config.transact() {#transact}

将一组自定义的加载器操作放入配置写入队列。服务在执行 `apply` 前保存快照，等待加载器写入文件后再报告结果。操作失败时会尝试恢复原文件，并调用可选的 `loaderRevert` 恢复运行中的条目。

```ts
transact(input: {
  by: string
  reason?: string
  ids?: readonly string[]
  apply(): Promise<void>
  loaderRevert?(): Promise<void>
}): Promise<void>
```

如果只是同时修改几个插件，请直接使用 [`changeMany()`](#change)。在 `apply` 中等待另一个通过相同队列提交的写操作，会使两个操作相互等待。

**参考** [配置写入](/architecture/configuration)

## ctx.chatluna_config.replace() {#replace}

`replace()` 接受完整清单文本。`reload()` 重新加载磁盘上的清单。`by` 标识操作者。

**类型**

```ts
replace(
  text: string,
  options: { by: string; reason?: string }
): Promise<void>
reload(options: { by: string }): Promise<void>
```
