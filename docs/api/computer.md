# 执行环境 {#computer}

:::info 参考
`ctx.computer` 由 [`@chatluna/computer`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/computer/computer/src/index.ts) 提供。

- [执行环境](/architecture/computer)
:::

机器类型定义连接方式，机器配置标识实际执行环境。插件可以按 Agent 绑定的机器执行文件操作。

## ctx.computer.kind() {#kind}

注册机器类型或机器配置。多个机器配置可以复用同一种类型。

**类型**

```ts
kind<C>(name: string, kind: MachineKind<C>): Disposable
machine(config: MachineConfig): Disposable
```

## ctx.computer.list() {#list}

`list()` 返回已配置的机器。为某次调用列出可选机器时，使用 `usable()` 并传入对应的 Agent 和主体。

**类型**

```ts
list(): MachineInfo[]
usable(agent?: object, actor?: PermissionSubject): Promise<MachineInfo[]>
```

## ctx.computer.of() {#of}

`of()` 解析当前 Agent 使用的机器。`bind()` 修改该 Agent 的机器选择。

**类型**

```ts
of(agent?: object | undefined, actor?: PermissionSubject): Promise<Machine>
bind(agent: object, name: string): void
```

## ctx.computer.workdir() {#workdir}

`bindingOf()` 和 `cwdOf()` 分别读取显式绑定的机器名和工作目录。`workdir()` 返回在指定机器上解析后的默认工作目录。未绑定时返回 `machine.root`。

```ts
bindingOf(agent: object | undefined): string | undefined
bindCwd(agent: object, cwd: string): void
cwdOf(agent: object | undefined): string | undefined
workdir(machine: Machine, agent: object | undefined): string
```

**示例**

```ts
const machine = await ctx.computer.of(agent, actor)
ctx.computer.bindCwd(agent, 'packages/docs')
const cwd = ctx.computer.workdir(machine, agent)
```

假设工作区根目录为 `/srv/club`，`cwd` 的值就是 `/srv/club/packages/docs`。`path(machine, 'README.md')` 仍按工作区根目录解析，得到 `/srv/club/README.md`。绑定工作目录时，工作区的访问范围由原有的机器和权限设置决定。

## ctx.computer.byName() {#by-name}

按配置名称取得机器，或调用 `test()` 检查指定机器。这两个方法用于管理操作，不应用会话的机器允许列表。代表用户执行工具时，请使用 [`of()`](#of) 并传入调用主体。

**类型**

```ts
byName(name: string): Promise<Machine>
test(name: string): Promise<Machine>
```

## ctx.computer.path() {#path}

`path()` 按机器的路径规则解析路径。`contains()` 检查路径是否属于工作区。本机路径会解析符号链接。

**类型**

```ts
path(machine: Machine, path: string): string
contains(machine: Machine, path: string): Promise<boolean>
```

## ctx.computer.readFile() {#read-file}

读取文件并转换成模型可用的内容。`maxBytes` 限制图片、音频和视频的大小，`maxTextBytes` 单独限制文本，默认 8 MiB。

```ts
readFile(
  machine: Machine,
  path: string,
  maxBytes: number,
  maxTextBytes?: number
): Promise<MachineFile>

type MachineFile =
  | { type: 'text'; text: string }
  | { type: 'media'; block: ChatFileBlock }
  | { type: 'binary'; mediaType: string; size: number }
```

超出大小限制或无法解码的文件只返回类型和大小。启用[临时文件服务](./files)后，媒体块使用 `storage://` 引用。

**示例**

```ts
const machine = await ctx.computer.of(agent, actor)
const path = ctx.computer.path(machine, 'README.md')
if (await ctx.computer.contains(machine, path)) {
  const file = await ctx.computer.readFile(machine, path, 1024 * 1024)
  console.log(file)
}
```

## ctx.computer.inspectFile() {#inspect-file}

读取元数据，必要时读取文件头来判断媒体类型并生成文本预览。`maxPreviewChars` 限制预览的字符数。

```ts
inspectFile(
  machine: Machine,
  path: string,
  options?: { mediaType?: string; fallbackSize?: number; maxPreviewChars?: number }
): Promise<InspectedFileHead>
```

## ctx.computer.stageInbound() {#stage-inbound}

将聊天附件暂存到工作区的 `temp/.chatluna-inbound` 目录。传入 `key` 和 `retentionHours`，再用 `buffer` 提供字节，或用 `write` 回调写入文件。

```ts
stageInbound(machine: Machine, options: StageInboundOptions): Promise<StagedInboundFile | undefined>
```

当 `key` 和处理后的文件名匹配，且已有文件仍在保留期内时，结果的 `existing` 为 `true`。返回值还包含 `path`、`size`、`mediaType` 和可选的 `preview`。写入回调返回 `{ ok: false }` 时，结果为 `undefined`。

## ctx.computer.writeViaLocalPath() {#write-via-local-path}

供只能写入本地路径的程序使用。在本机上，`writer` 直接取得目标文件的绝对路径。在远程机器上，`writer` 先写入本地临时文件，返回 `ok: true` 后再把文件传给目标机器。方法返回 `writer` 提供的 `result`。

```ts
writeViaLocalPath<T>(
  machine: Machine,
  targetPath: string,
  writer: (localPath: string) => Promise<{ ok: boolean; result: T }>,
  agent?: object
): Promise<T>
```

## ctx.computer.close() {#close}

关闭指定机器的连接。提供 `session` 时限定到相应会话。

**类型**

```ts
close(name: string, session?: string): Promise<void>
```

## ctx.chatluna_fs_history.undo() {#undo}

由 [`@chatluna/computer-history`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/computer/computer-history/src/service.ts) 提供。使用 `callId` 限定一次工具调用，或用 `turn` 指定回合。`lastUndoableCallId()` 返回最近仍有可撤销改动的调用 ID。

```ts
lastUndoableCallId(agent: object): Promise<CallId | undefined>
undo(
  agent: Pick<Agent, 'session'> & Partial<Pick<Agent, 'receive'>>,
  options?: { callId?: CallId | string; turn?: string; force?: boolean }
): Promise<{ restored: string[]; conflicts: string[] }>
```

出现冲突时默认取消整批还原。`force: true` 允许覆盖后续修改。缺少原文件内容的路径仍会列在 `conflicts` 中。详见[文件版本回退](/architecture/computer#history)。
