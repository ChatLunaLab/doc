# 技能服务 {#skills}

:::info 参考
`ctx.skills` 由 [`@chatluna/skill`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/skill/skill/src/service.ts) 提供。

- [技能](/manual/usage/skills)
:::

技能服务按 Agent 作用域汇总技能来源。技能目录只包含发现技能所需的信息，完整指令和附属文件按需读取。

## ctx.skills.source() {#source}

注册技能来源。`addSource()` 可明确指定所属对象和注册来源。随插件卸载时，返回的清理函数移除本次注册。

**类型**

```ts
source(source: SkillSource): Disposable
addSource(
  source: SkillSource,
  owner: object | undefined,
  registrant?: Registrant
): Disposable
```

## ctx.skills.list() {#list}

获取目录快照或目录条目。返回类型也包括 `SkillObservation`，使用前需要按结果形态区分。

**类型**

```ts
list(
  agent?: object | undefined
): Promise<SkillCatalogSnapshot | SkillObservation>
catalog(
  agent?: object | undefined
): Promise<readonly SkillCatalogEntry[] | SkillObservation>
```

## ctx.skills.read() {#read}

`read()` 读取解析后的技能定义。读取主文件时，第二个参数传 `undefined`。`readFile()` 按文件名读取原始字节。

**类型**

```ts
read(
  name: string,
  file: string | undefined,
  agent?: object | undefined
): Promise<SkillDefinition | undefined>
readFile(
  name: string,
  file: string,
  agent?: object | undefined
): Promise<Uint8Array | undefined>
```

**示例**

```ts
const skill = await ctx.skills.read('translation', undefined, agent)
if (skill) console.log(skill)
```

## ctx.skills.runScript() {#run-script}

按技能名运行脚本。传入 `agent` 和 `actor` 以确定执行环境和操作主体，返回执行结果。

**类型**

```ts
runScript(
  name: string,
  input: SkillRunInput,
  agent?: object | undefined,
  actor?: PermissionSubject
): Promise<ExecResult>
```

## ctx.skills.enable() {#enable}

启停技能时指定 `agent` 或 `global` 作用域。`setPreload()` 控制是否预加载指定技能。

**类型**

```ts
enable(
  name: string,
  where: 'agent' | 'global',
  agent: object | undefined
): Promise<void>
disable(
  name: string,
  where: 'agent' | 'global',
  agent: object | undefined
): Promise<void>
setPreload(name: string, preload: boolean): Promise<void>
```

## ctx.skills.install() {#install}

按市场条目 ID 安装技能。需要启用技能市场并指定可写的技能目录。`by` 记录操作来源。

**类型**

```ts
install(id: string, options?: { by?: string }): Promise<SkillRecord>
```

实际写入文件后，服务会请求[技能检查](./plugin-events#chatluna-skill-check)。如果报告中有错误，已写入的文件会保留，技能在全局范围内停用。没有注册检查器时，`check.errors` 也会为空。

## ctx.skills.update() {#update}

按技能名更新从市场安装的技能。

```ts
update(name: string, options?: { by?: string }): Promise<SkillRecord>
```

上游内容未变时，返回 `upToDate: true`。更新时，已在本地修改的文件会保留，下载的新版本写到同目录下带 `.local` 后缀的文件中。例如，本地改过 `SKILL.md` 时，可以从 `SKILL.md.local` 读取上游内容。

`keptLocal` 列出另存的文件。对于上游已经删除的文件，只有本地没有修改的副本才会被删除，路径记录在 `removed` 中。
