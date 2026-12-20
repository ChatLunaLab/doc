# 执行环境 {#computer}

:::info 参考
`ctx.computer` 由 [`@chatluna/computer`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/computer/computer/src/index.ts) 提供。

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

## ctx.computer.byName() {#by-name}

按配置名称取得机器，或调用 `test()` 检查指定机器。连接失败时处理返回的 Promise 拒绝。

**类型**

```ts
byName(name: string): Promise<Machine>
test(name: string): Promise<Machine>
```

## ctx.computer.path() {#path}

`path()` 按机器的路径规则解析路径。`contains()` 检查路径是否属于工作区。`readFile()` 的最后一个参数是允许读取的最大字节数。

**类型**

```ts
path(machine: Machine, path: string): string
contains(machine: Machine, path: string): Promise<boolean>
readFile(
  machine: Machine,
  path: string,
  maxBytes: number
): Promise<MachineFile>
```

**示例**

```ts
const machine = await ctx.computer.of(agent, actor)
const path = ctx.computer.path(machine, 'README.md')
if (await ctx.computer.contains(machine, path)) {
  const file = await ctx.computer.readFile(machine, path, 1024 * 1024)
  console.log(file)
}
```

## ctx.computer.close() {#close}

关闭指定机器的连接。提供 `session` 时限定到相应会话。

**类型**

```ts
close(name: string, session?: string): Promise<void>
```
