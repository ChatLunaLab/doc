# 消息路由 {#routing}

:::info 参考
路由服务使用 Satori 事件中的平台、账号、频道和用户标识匹配场景规则。关于这些字段的含义，请参阅以下文档。

- [Satori 会话对象](https://satori.chat/zh-CN/sdk/session.html)
- [Koishi 会话对象](https://koishi.chat/zh-CN/api/core/session.html)
- [路由配置视图](/guide/extend/routing-views)
- [路由解析](/architecture/routing)
:::

路由服务根据消息的来源和内容匹配规则，再按命名空间合并配置。插件通常在 `apply` 中声明命名空间，在处理消息时读取生效值。

**服务**　`ctx.routing`　**来源**　[`@chatluna/routing`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/routing/core/src/service.ts)

## ctx.routing.define() {#define}

注册命名空间。`schema` 定义完整的配置构型，`ui` 控制表单位置。命名空间名称必须唯一。

**类型**

```ts
define(ns: string, options: RoutingNamespaceOptions): Disposable
```

要为 `get()` 提供静态类型，还需在 `@chatluna/routing` 的 `RuleValueMap` 中声明同名字段。详见[注册命名空间](/guide/extend/routing#registering-settings)。

**示例**

```ts
ctx.routing.define('greetings', {
  schema: Schema.object({ greeting: Schema.string().default('你好') }),
  ui: { tab: 'rules.reply', order: 30 }
})
```

## ctx.routing.view() {#view}

`view()` 为已定义的命名空间添加视图。多个视图可以编辑同一份配置的不同字段。`tab()` 注册标签页，其 `id` 可用于 `ui.tab`。

**类型**

```ts
view(ns: string, options: RoutingViewOptions): Disposable
tab(input: RoutingTab): Disposable
```

## ctx.routing.namespace() {#namespace}

按名称查询声明，或分别列出命名空间、附加视图和标签页。找不到指定声明时，`namespace()` 返回 `undefined`。

**类型**

```ts
namespace(ns: string): RoutingDeclaration | undefined
namespaces(): RoutingDeclaration[]
views(): RoutingDeclaration[]
tabs(): {
  id: string
  order: number
  label?:
    | string
    | Readonly<Record<string, string | undefined>>
    | undefined
}[]
```

## ctx.routing.get() {#get}

读取当前消息或路由主体在指定命名空间中的生效值。返回类型由命名空间名称推导。

**类型**

```ts
get<K extends keyof RuleValueMap>(
  at: Session | RoutingSubject,
  ns: K
): RuleValueMap[K]
```

**示例**

```ts
const { start, busy } = ctx.routing.get(session, 'chat.merge')
```

## ctx.routing.matches() {#matches}

`matches()` 判断主体是否满足单个条件。`predicate()` 注册自定义条件并返回注销函数。

**类型**

```ts
matches(at: Session | RoutingSubject, filter: Predicate): boolean
predicate(id: string, decl: PredicateDecl): Disposable
```

## ctx.routing.matchInput() {#match-input}

将平台事件转换为匹配输入。已有身份信息时，可以直接传入身份和路由 ID。

**类型**

```ts
matchInput(session: Session): RoutingMatchInput
matchInput(
  identity: MatchIdentity,
  routeId: string,
  session?: Session
): RoutingMatchInput
```

## ctx.routing.resolve() {#resolve}

`resolve()` 返回合并后的值及字段来源。`explain()` 还提供命中规则和覆盖诊断，适合在调试时调用。

**类型**

```ts
resolve(input: RoutingMatchInput): Resolution
explain(input: RoutingMatchInput): Explanation
```

**示例**

```ts
const input = ctx.routing.matchInput(session)
const { matched, sources, suppressed } = ctx.routing.explain(input)
```

## ctx.routing.inherited() {#inherited}

计算指定规则从较低优先级规则继承的值。编辑表单时，单独保留继承值和当前规则填写的字段。

**类型**

```ts
inherited(
  target: {
    id?: string
    filter?: Predicate
    engine?: string | undefined
  },
  includeSelf?: boolean
): Resolution
```

## ctx.routing.rules() {#rules}

列出规则或按 ID 查询。`rule()` 返回的 `revision` 可用于下一次条件写入。

**类型**

```ts
rules(): readonly RoutingRule[]
rule(id: string): RoutingRule | undefined
```

## ctx.routing.save() {#save}

创建或保存规则。写入已有规则时传入读取时的版本号。版本冲突会产生 `CONFLICT`，此时应重新读取规则。

**类型**

```ts
save(
  input: RuleInput,
  options?: MutationOptions
): Promise<RoutingRule & { migrated?: string[] }>
```

## ctx.routing.patch() {#patch}

修改一条规则中指定命名空间的部分字段。将字段设为 `undefined` 可以恢复继承。

**类型**

```ts
patch(
  id: string,
  ns: string,
  patch: NamespacePatch,
  options?: MutationOptions
): Promise<RoutingRule>
```

**示例**

```ts
const rule = ctx.routing.rule(id)
if (rule) {
  await ctx.routing.patch(
    id, 'chat.merge', { busy: undefined }, { revision: rule.revision }
  )
}
```

## ctx.routing.remove() {#remove}

`remove()` 按 ID 删除规则。`reorder()` 接受规则 ID 序列。最终匹配仍受优先级、条件和字段锁定约束。

**类型**

```ts
remove(id: string, options?: MutationOptions): Promise<void>
reorder(ids: readonly string[], options?: MutationOptions): Promise<void>
```

## ctx.routing.overlay() {#overlay}

在当前插件的生命周期内添加临时规则。默认层 `override` 高于用户规则。`default` 位于全局规则之下。

**类型**

```ts
overlay(input: {
  id: string
  filter: Predicate
  values: Record<string, JsonValue>
  layer?: 'override' | 'default'
}): Disposable
```

## ctx.routing.invalidate() {#invalidate}

清空[路由解析缓存](/architecture/routing#caching)，并发出 [`chatluna/rules-change`](./runtime-events#chatluna-rules-change) 事件。例如，注册或移除引擎后，即使场景规则没有修改，原来不可用的引擎也可能已经可用。

```ts
invalidate(): void
```

保存规则时，路由服务会自动使缓存失效。单独调用 `invalidate()` 会传出当前的 `revision`，无需写入规则文件。

## ctx.routing.peers {#peers}

查询实例记录过的机器人、群、频道和用户。要按名称或 ID 查找对象，可以使用 `search()`。结果按最近更新时间倒序排列，默认返回 50 项。

```ts
search(query: PeerSearch): Promise<PeerRef[]>
get(keys: readonly string[]): Promise<Map<string, PeerRef>>
profile(key: string): Promise<PeerProfile>
```

**示例**

```ts
const groups = await ctx.routing.peers.search({
  platform: 'qq',
  kind: 'guild',
  q: '天文社',
  limit: 5
})
```

`get()` 使用记录的 `key` 批量读取。未启用数据库时，`search()` 返回空数组，`get()` 返回空的 Map。`profile()` 可以通过机器人查询名称和头像，并触发 [`routing/peer-profile`](./runtime-events#routing-peer-profile)。有结果的查询默认缓存 10 分钟。

## ctx.routing.versionOf() {#version-of}

读取命名空间版本，或等待规则迁移写入存储。命名空间版本用于迁移字段，规则的 `revision` 用于并发写入检查。

**类型**

```ts
versionOf(ns: string): number
whenMigrationsPersisted(): Promise<void>
```
