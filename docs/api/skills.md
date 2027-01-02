# 技能服务 {#skills}

:::info 参考
`ctx.skills` 由 [`@chatluna/skill`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/skill/skill/src/service.ts) 提供。

- [技能](/manual/usage/skills)
:::

技能服务按 Agent 作用域汇总技能来源。技能目录只包含发现技能所需的信息，完整指令和附属文件按需读取。

## ctx.skills.source() {#source}

注册技能来源。`addSource()` 可明确指定所属对象和注册来源。随插件卸载时，返回的清理函数移除本次注册。

**类型**

```ts twoslash
import type { SkillSource } from '@chatluna/skill'
import type { Registrant } from '@chatluna/utils'
import type { Disposable } from 'cordis'
interface SkillService {
// ---cut---
source(source: SkillSource): Disposable
addSource(
  source: SkillSource,
  owner: object | undefined,
  registrant?: Registrant
): Disposable
// ---cut-after---
}
```

`SkillSource.chatPlatforms` 限定整个来源适用的聊天平台。单份技能也可以在 [`SKILL.md`](/manual/usage/skills#scope) 中声明 `chatPlatforms`。构建 Agent 的技能目录时，服务会先按来源过滤，再检查单份技能的平台和启停设置。

## ctx.skills.list() {#list}

获取目录快照或目录条目。返回类型也包括 `SkillObservation`，使用前需要按结果形态区分。

**类型**

```ts twoslash
import type { SkillCatalogEntry, SkillCatalogSnapshot, SkillObservation } from '@chatluna/skill'
interface SkillService {
// ---cut---
list(
  agent?: object | undefined
): Promise<SkillCatalogSnapshot | SkillObservation>
catalog(
  agent?: object | undefined
): Promise<readonly SkillCatalogEntry[] | SkillObservation>
// ---cut-after---
}
```

## ctx.skills.inspect() {#inspect}

读取技能详情，适合在设置页预览技能。`inspect(name, agent?, sourceId?)` 会按当前代理的可见范围查找技能。存在同名技能时，可以用第三个参数指定来源。找不到时返回 `undefined`。

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type {} from '@chatluna/skill'
import type { Context } from 'cordis'
declare const agent: Agent
declare const ctx: Context
// ---cut---
const detail = await ctx.skills.inspect('chatluna', agent)
if (detail) {
  console.log(detail.body, detail.files)
}
```

`raw` 保留主文件原文，`body` 是去掉文件头的正文，`files` 是附带的文件列表。预览时不会激活技能的环境变量。

## ctx.skills.read() {#read}

`read()` 读取解析后的技能定义。读取主文件时，第二个参数传 `undefined`。如果存在当前代理，服务还会激活技能所需的环境变量，并在 `missingEnv` 中列出缺少的变量。`readFile()` 按文件名读取原始字节。

**类型**

```ts twoslash
import type { SkillDefinition } from '@chatluna/skill'
interface SkillService {
// ---cut---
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
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type {} from '@chatluna/skill'
import type { Context } from 'cordis'
declare const agent: Agent
declare const ctx: Context
// ---cut---
const skill = await ctx.skills.read('translation', undefined, agent)
if (skill) console.log(skill)
```

## ctx.skills.runScript() {#run-script}

按技能名运行脚本。传入 `agent` 和 `actor` 以确定执行环境和操作主体，返回执行结果。远程执行时，脚本会上传到[当前环境配置的目录](/manual/usage/skills#remote-scripts)，默认为 `/tmp/chatluna-skills`。

**类型**

```ts twoslash
import type { ExecResult } from '@chatluna/computer'
import type { PermissionSubject } from '@chatluna/permission'
import type { SkillRunInput } from '@chatluna/skill'
interface SkillService {
// ---cut---
runScript(
  name: string,
  input: SkillRunInput,
  agent?: object | undefined,
  actor?: PermissionSubject
): Promise<ExecResult>
// ---cut-after---
}
```

## ctx.skills.enable() {#enable}

启停技能时指定 `agent` 或 `global` 作用域。`setPreload()` 控制是否预加载指定技能。

**类型**

```ts twoslash
interface SkillService {
// ---cut---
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
// ---cut-after---
}
```

## ctx.skills.install() {#install}

按市场条目 ID 安装技能。需要启用技能市场并指定可写的技能目录。`by` 记录操作来源。

**类型**

```ts twoslash
import type { SkillRecord } from '@chatluna/skill'
interface SkillService {
// ---cut---
install(id: string, options?: { by?: string }): Promise<SkillRecord>
// ---cut-after---
}
```

实际写入文件后，服务会请求[技能检查](./plugin-events#chatluna-skill-check)。如果报告中有错误，已写入的文件会保留，技能在全局范围内停用。没有注册检查器时，`check.errors` 也会为空。

## ctx.skills.update() {#update}

按技能名更新从市场安装的技能。

```ts twoslash
import type { SkillRecord } from '@chatluna/skill'
interface SkillService {
// ---cut---
update(name: string, options?: { by?: string }): Promise<SkillRecord>
// ---cut-after---
}
```

上游内容未变时，返回 `upToDate: true`。更新时，已在本地修改的文件会保留，下载的新版本写到同目录下带 `.local` 后缀的文件中。例如，本地改过 `SKILL.md` 时，可以从 `SKILL.md.local` 读取上游内容。

`keptLocal` 列出另存的文件。对于上游已经删除的文件，只有本地没有修改的副本才会被删除，路径记录在 `removed` 中。
