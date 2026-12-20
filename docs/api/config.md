# 插件配置 {#config}

:::info 参考
实例配置记录 Cordis 加载的插件条目。关于条目生效后创建的插件实例及其生命周期，请参阅以下文档。

- [Cordis 插件实例](https://cordis.dev/reference/cordis/cordis/fiber)
- [配置变更](/architecture/configuration)
:::

配置服务读写当前实例的插件树。`id` 指向树上的具体条目，`name` 指向条目使用的模块。

**服务**　`ctx.chatluna_config`　**来源**　[`@chatluna/runtime-config`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/runtime/config/src/index.ts)

## ctx.chatluna_config.entries() {#entries}

列出插件条目或按 ID 查询。相同的模块名可以对应多个条目。

**类型**

```ts
entries(): ConfigEntry[]
entry(id: string): ConfigEntry | undefined
```

**示例**

```ts
const entry = ctx.chatluna_config.entry('koishi')
if (entry) console.log(entry.id)
```

## ctx.chatluna_config.fileStamp() {#file-stamp}

`fileStamp()` 取得文件版本标识。`read()` 返回整份清单文本。编辑表单时保留读取时的版本标识，以便检测并发修改。

**类型**

```ts
fileStamp(): string
read(): string
```

## ctx.chatluna_config.create() {#create}

创建条目并返回新 ID，或保存已有条目的配置。`save()` 接受 `id`、`options` 和 `by`。传入 `revision: ctx.chatluna_config.fileStamp()` 时，应使用开始编辑时获取的值。磁盘版本不一致时保存失败。

**类型**

```ts
create(input: CreateEntry): Promise<string>
save(input: SaveEntry): Promise<void>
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
