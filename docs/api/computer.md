# 执行环境 {#computer}

:::info 参考
`ctx.chatluna.computer` 由 [`@chatluna/computer`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/plugins/computer/computer/src/index.ts) 提供。

- [执行环境](/architecture/computer)
:::

机器类型定义连接方式，机器配置标识实际执行环境。插件可以按 Agent 绑定的机器执行文件操作。

## ctx.chatluna.computer.kind() {#kind}

注册机器类型或机器配置。多个机器配置可以复用同一种类型。

**类型**

```ts twoslash
import type { MachineConfig, MachineKind } from '@chatluna/computer'
import type { Disposable } from 'cordis'
interface ComputerService {
// ---cut---
kind<C>(name: string, kind: MachineKind<C>): Disposable
machine(config: MachineConfig): Disposable
// ---cut-after---
}
```

## ctx.chatluna.computer.list() {#list}

`list()` 返回已配置的机器。为某次调用列出可选机器时，使用 `usable()` 并传入对应的 Agent 和主体。

**类型**

```ts twoslash
import type { MachineInfo } from '@chatluna/computer'
import type { PermissionSubject } from '@chatluna/permission'
interface ComputerService {
// ---cut---
list(): MachineInfo[]
usable(agent?: object, actor?: PermissionSubject): Promise<MachineInfo[]>
// ---cut-after---
}
```

## ctx.chatluna.computer.of() {#of}

`of()` 解析当前 Agent 使用的机器。`bind()` 修改该 Agent 的机器选择。

**类型**

```ts twoslash
import type { Machine } from '@chatluna/computer'
import type { PermissionSubject } from '@chatluna/permission'
interface ComputerService {
// ---cut---
of(agent?: object | undefined, actor?: PermissionSubject): Promise<Machine>
bind(agent: object, name: string): void
// ---cut-after---
}
```

## ctx.chatluna.computer.workdir() {#workdir}

`bindingOf()` 和 `cwdOf()` 分别读取显式绑定的机器名和工作目录。`workdir()` 返回在指定机器上解析后的默认工作目录。未绑定时返回 `machine.root`。

```ts twoslash
import type { Machine } from '@chatluna/computer'
interface ComputerService {
// ---cut---
bindingOf(agent: object | undefined): string | undefined
bindCwd(agent: object, cwd: string): void
cwdOf(agent: object | undefined): string | undefined
workdir(machine: Machine, agent: object | undefined): string
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type {} from '@chatluna/computer'
import type { PermissionSubject } from '@chatluna/permission'
import type { Context } from 'cordis'
declare const agent: Agent
declare const actor: PermissionSubject
declare const ctx: Context
// ---cut---
const machine = await ctx.chatluna.computer.of(agent, actor)
ctx.chatluna.computer.bindCwd(agent, 'packages/docs')
const cwd = ctx.chatluna.computer.workdir(machine, agent)
```

假设工作区根目录为 `/srv/club`，`cwd` 的值就是 `/srv/club/packages/docs`。`path(machine, 'README.md')` 仍按工作区根目录解析，得到 `/srv/club/README.md`。绑定工作目录时，工作区的访问范围由原有的机器和权限设置决定。

## ctx.chatluna.computer.byName() {#by-name}

按配置名称取得机器，或调用 `test()` 检查指定机器。这两个方法用于管理操作，不应用会话的机器允许列表。代表用户执行工具时，请使用 [`of()`](#of) 并传入调用主体。

**类型**

```ts twoslash
import type { Machine } from '@chatluna/computer'
interface ComputerService {
// ---cut---
byName(name: string): Promise<Machine>
test(name: string): Promise<Machine>
// ---cut-after---
}
```

## ctx.chatluna.computer.path() {#path}

`path()` 按机器的路径规则解析路径。`contains()` 检查路径是否属于工作区。本机路径会解析符号链接。

**类型**

```ts twoslash
import type { Machine } from '@chatluna/computer'
interface ComputerService {
// ---cut---
path(machine: Machine, path: string): string
contains(machine: Machine, path: string): Promise<boolean>
// ---cut-after---
}
```

## Machine.watch() {#watch}

监听机器上的文件变化。这是可选方法。使用本机执行环境时，需要加载[文件监听服务](./watcher)。

```ts twoslash
import type { WatchListener, WatchSubscription } from '@chatluna/runtime-watcher'
interface Machine {
// ---cut---
watch?(path: string, listener: WatchListener): WatchSubscription | undefined
// ---cut-after---
}
```

通过 `machine.watch?.(path, listener)` 发起订阅。取得订阅后，用 `await subscription.ready` 等待初始化，`await subscription.dispose()` 提前取消监听。

## ctx.chatluna.computer.readFile() {#read-file}

读取文件并转换成模型可用的内容。`maxBytes` 限制图片、音频和视频的大小，`maxTextBytes` 单独限制文本，默认 8 MiB。

```ts twoslash
import type { Machine } from '@chatluna/computer'
import type { ChatFileBlock } from '@chatluna/message'
interface ComputerService {
// ---cut---
readFile(
  machine: Machine,
  path: string,
  maxBytes: number,
  maxTextBytes?: number
): Promise<MachineFile>

// ---cut-start---
}
// ---cut-end---
type MachineFile =
  | { type: 'text'; text: string }
  | { type: 'media'; block: ChatFileBlock }
  | { type: 'binary'; mediaType: string; size: number }
```

超出大小限制或无法解码的文件只返回类型和大小。启用[临时文件服务](./files)后，媒体块使用 `storage://` 引用。

**示例**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type {} from '@chatluna/computer'
import type { PermissionSubject } from '@chatluna/permission'
import type { Context } from 'cordis'
declare const agent: Agent
declare const actor: PermissionSubject
declare const ctx: Context
// ---cut---
const machine = await ctx.chatluna.computer.of(agent, actor)
const path = ctx.chatluna.computer.path(machine, 'README.md')
if (await ctx.chatluna.computer.contains(machine, path)) {
  const file = await ctx.chatluna.computer.readFile(machine, path, 1024 * 1024)
  console.log(file)
}
```

## ctx.chatluna.computer.inspectFile() {#inspect-file}

读取元数据，必要时读取文件头来判断媒体类型并生成文本预览。`maxPreviewChars` 限制预览的字符数。

```ts twoslash
import type { InspectMachineFileOptions, Machine } from '@chatluna/computer'
import type { InspectedFileHead } from '@chatluna/storage-files'
interface ComputerService {
// ---cut---
inspectFile(
  machine: Machine,
  path: string,
  options?: InspectMachineFileOptions
): Promise<InspectedFileHead>
// ---cut-after---
}
```

## ctx.chatluna.computer.stageInbound() {#stage-inbound}

将聊天附件暂存到工作区的 `temp/.chatluna-inbound` 目录。传入 `key` 和 `retentionHours`，再用 `buffer` 提供字节，或用 `write` 回调写入文件。

```ts twoslash
import type { Machine, StageInboundOptions, StagedInboundFile } from '@chatluna/computer'
interface ComputerService {
// ---cut---
stageInbound(machine: Machine, options: StageInboundOptions): Promise<StagedInboundFile | undefined>
// ---cut-after---
}
```

当 `key` 和处理后的文件名匹配，且已有文件仍在保留期内时，结果的 `existing` 为 `true`。返回值还包含 `path`、`size`、`mediaType` 和可选的 `preview`。写入回调返回 `{ ok: false }` 时，结果为 `undefined`。

## ctx.chatluna.computer.writeViaLocalPath() {#write-via-local-path}

供只能写入本地路径的程序使用。在本机上，`writer` 直接取得目标文件的绝对路径。在远程机器上，`writer` 先写入本地临时文件，返回 `ok: true` 后再把文件传给目标机器。方法返回 `writer` 提供的 `result`。

```ts twoslash
import type { Machine } from '@chatluna/computer'
interface ComputerService {
// ---cut---
writeViaLocalPath<T>(
  machine: Machine,
  targetPath: string,
  writer: (localPath: string) => Promise<{ ok: boolean; result: T }>,
  agent?: object
): Promise<T>
// ---cut-after---
}
```

## ctx.chatluna.computer.close() {#close}

关闭指定机器的连接。提供 `session` 时限定到相应会话。

**类型**

```ts twoslash
interface ComputerService {
// ---cut---
close(name: string, session?: string): Promise<void>
// ---cut-after---
}
```

## ctx.chatluna.fs_history.undo() {#undo}

由 [`@chatluna/computer-history`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/plugins/computer/computer-history/src/service.ts) 提供。使用 `callId` 限定一次工具调用，或用 `turn` 指定回合。`lastUndoableCallId()` 返回最近仍有可撤销改动的调用 ID。

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { UndoOptions, UndoResult } from '@chatluna/computer-history'
import type { CallId } from '@chatluna/symbol'
interface FsHistoryService {
// ---cut---
lastUndoableCallId(agent: object): Promise<CallId | undefined>
undo(
  agent: Pick<Agent, 'session'> & Partial<Pick<Agent, 'receive'>>,
  options?: UndoOptions
): Promise<UndoResult>
// ---cut-after---
}
```

返回值的 `restored` 和 `conflicts` 分别列出已还原的路径和存在冲突的路径。出现冲突时默认取消整批还原。`force: true` 允许覆盖后续修改。缺少原文件内容的路径仍会列在 `conflicts` 中。详见[文件版本回退](/architecture/computer#history)。
