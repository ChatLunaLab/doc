# 平台适配器 {#adapters}

:::info 参考
ChatLuna 的聊天平台适配器基于 Satori。关于建立连接、管理机器人账号和收发消息，请参阅以下文档。

- [Satori 适配器](https://satori.chat/zh-CN/sdk/adapter.html)
- [Satori 机器人](https://satori.chat/zh-CN/sdk/bot.html)
- [Koishi 适配器](https://koishi.chat/zh-CN/api/core/adapter.html)
- [编写平台适配器](/guide/extend/adapters)
- [平台能力](/guide/extend/platform-features)
:::

ChatLuna 的 `ctx.chatluna_adapters` 管理控制台中的适配器描述符和账号配置。描述符声明平台标识、配置构型和插件包名。一个插件包可以对应多个账号条目。

**服务**　`ctx.chatluna_adapters`　**来源**　[`@chatluna/platform`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/platform/core/src/service.ts)

## ctx.chatluna_adapters.register() {#register}

注册适配器描述符。`id` 标识描述符，`platform` 是平台名，`entryId` 用于生成插件条目 ID。

**类型**

```ts
register(descriptor: AdapterDescriptor): Disposable
```

## ctx.chatluna_adapters.list() {#list}

列出可供配置的适配器，或按 ID 取得描述符。

**类型**

```ts
list(): readonly AdapterDescriptor[]
descriptor(id: string): AdapterDescriptor
```

**示例**

```ts
const names = ctx.chatluna_adapters.list().map(item => item.platform)
```

## ctx.chatluna_adapters.states() {#states}

读取账号配置状态、运行状态，或按插件条目 ID 查询机器人列表。一个适配器包可以对应多个账号。

**类型**

```ts
states(): readonly AdapterState[]
statuses(): readonly AdapterStatus[]
bots(entryId: string): readonly AdapterBotStatus[]
```

## ctx.chatluna_adapters.enable() {#enable}

启停指定条目。`by` 记录操作者，返回变更后的状态。

**类型**

```ts
enable(id: string, by: string): Promise<AdapterState>
disable(id: string, by: string): Promise<AdapterState>
```
