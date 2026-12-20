# 控制台服务 {#webui}

:::info 参考
`ctx.chatluna_webui` 由 [`@chatluna/ui-server`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/ui/server/src/index.ts) 提供。

- [共享状态](/guide/extend/webui-data)
:::

WebUI 插件通过 `ctx.chatluna_webui` 提供静态入口、可订阅的状态和操作。客户端通过 [ctx.slots](./slots) 注册页面组件。

## ctx.chatluna_webui.addEntry() {#add-entry}

声明插件客户端入口文件，返回注册的入口对象。`id` 用于区分同一插件的多个入口。

**类型**

```ts
addEntry(files: EntryFiles, id?: string): Entry
```

## ctx.chatluna_webui.state() {#state}

注册状态数据源。`get` 读取快照，`params` 校验订阅参数，`refreshOn` 列出触发刷新的事件。

**类型**

```ts
state<K extends keyof States>(key: K, options: StateOptions<K>): Disposable
```

`throttle` 的单位为毫秒，默认 `100`。按登录身份返回不同结果时，应使用 `principalScoped: true` 分隔订阅。可选的 `diff` 返回增量，返回 `undefined` 时发送完整快照。

## ctx.chatluna_webui.refresh() {#refresh}

`refresh()` 重新读取已订阅的状态。提供 `match` 可以只刷新部分参数对应的订阅。数组状态可以用 `append()` 推送追加项。

**类型**

```ts
refresh(key: keyof States, match?: (params: unknown) => boolean): void
append<K extends keyof States>(
  key: K,
  items: States[K] extends readonly (infer T)[] ? T[] : never
): void
```

## ctx.chatluna_webui.action() {#action}

注册由客户端发起的操作。使用模块增强声明 `Actions` 后，`name` 决定处理函数的参数和返回类型。操作处理函数负责检查调用权限。

**类型**

```ts
action<K extends keyof Actions>(
  name: K,
  options: ActionOptions,
  fn: ActionHandler<K>
): Disposable
```
