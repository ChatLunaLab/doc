# 会话存储服务 {#sessions}

:::info 参考
`ctx.sessions` 由 [`@chatluna/session`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/session/core/src/service.ts) 提供。

- [会话运行时](./conversation-runtime)
- [持久化存储](/architecture/storage)
:::

会话存储服务按 ID 创建、打开和查询[会话日志](./session)。显式传入的 `store` 优先于 `ctx.session_store`。没有注册存储后端时，日志保存在进程内存中。

## ctx.sessions.view() {#view}

打开只读视图。日志不存在时返回 `undefined`。读取其他 Agent 正在使用的日志时，优先使用这个方法。

**类型**

```ts
view(
  id: SessionId | string,
  store?: SessionStore
): Promise<ReadonlySession | undefined>
```

**示例**

```ts
const log = await ctx.sessions.view(id)
const recent = await log?.read({ kind: 'message', last: 10 })
```

## ctx.sessions.head() {#head}

只读取头信息和日志长度。`length` 包含标记和压缩边界，因此可能大于消息数。

**类型**

```ts
head(
  id: SessionId | string,
  store?: SessionStore
): Promise<SessionHead | undefined>
```

## ctx.sessions.open() {#open}

`open()` 打开可写日志，缺失时创建。`openExisting()` 在日志缺失时返回 `undefined`。每次打开都有自己的写入快照。

**类型**

```ts
open(
  id: SessionId | string,
  options?: SessionOpenOptions
): Promise<Session>
openExisting(
  id: SessionId | string,
  store?: SessionStore
): Promise<Session | undefined>
```

## ctx.sessions.create() {#create}

创建新日志。省略 `id` 时生成 UUID。`seed` 提供初始消息，`meta` 提供元数据。

**类型**

```ts
create(
  id?: SessionId | string,
  options?: SessionOpenOptions
): Promise<Session>
```

**示例**

```ts
const log = await ctx.sessions.create()
const header = await ctx.sessions.head(log.id)
```

## ctx.sessions.branch() {#branch}

创建共享历史前缀的分支。`at` 是保留的条目数，取值范围为 `0` 到父日志的 `length`。

**类型**

```ts
branch(
  source: Session | SessionId | string,
  at?: number,
  options?: SessionBranchOptions & { store?: SessionStore }
): Promise<Session>
```

**示例**

```ts
const child = await ctx.sessions.branch(log, 0)
```

## ctx.sessions.define() {#define}

`define()` 为指定的标记注册构型。写入时校验标记数据。`retain()` 声明需要随会话保留的标记。两者都返回注销函数。

**类型**

```ts
define<K extends MarkName>(name: K, schema: Schema<Marks[K]>): Disposable
define(name: string, schema: Schema<unknown>): Disposable
retain(name: string, options?: RetainOptions): Disposable
```

## ctx.sessions.list() {#list}

列出日志头。可以按父日志过滤分支或限制条数。后端未实现列表查询时返回空数组。

**类型**

```ts
list(options?: {
  parent?: SessionId
  limit?: number
  store?: SessionStore
}): Promise<readonly SessionHeader[]>
```

## ctx.sessions.updateTitle() {#update-title}

修改标题或删除日志。后端未实现相应操作时返回 `false`。需要同时维护会话索引时使用 [ctx.conversations](./conversations)。

**类型**

```ts
updateTitle(
  id: SessionId | string,
  title: string,
  store?: SessionStore
): Promise<boolean>
delete(id: SessionId | string, store?: SessionStore): Promise<boolean>
```
