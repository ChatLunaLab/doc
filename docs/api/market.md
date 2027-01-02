# 插件市场服务 {#market}

:::info 参考
[`@chatluna/market`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/market/core/src/service.ts) 合并各个来源的插件索引。插件可以通过 `ctx.chatluna.market` 查询包信息，通过 [`ctx.chatluna.installer`](./installer) 读取当前实例实际安装的版本。

- [指南 · 发布插件](/guide/develop/publish)
- [手册 · 插件市场](/manual/usage/plugins)
- [市场条目类型](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/market/core/src/types.ts)
:::

## ctx.chatluna.market.snapshot() {#snapshot}

异步读取当前索引。首次查询时会从磁盘加载缓存，并发查询共用这次读取。如果缓存过期，服务会在后台刷新。要等刷新完成后再读取，请先调用 [`refresh()`](#refresh)。

**类型**

```ts twoslash
import type { MarketCategory, MarketEntry, SourceState } from '@chatluna/market'
interface Market {
// ---cut---
snapshot(): Promise<MarketSnapshot>

// ---cut-start---
}
// ---cut-end---
interface MarketSnapshot {
  revision: number
  at: number
  loading: boolean
  objects: MarketEntry[]
  categories: MarketCategory[]
  sources: SourceState[]
}
```

`revision` 标识当前索引的版本。`objects` 按包名合并各个来源的结果。每项的 `package.name` 是完整包名，`manifest` 中包含[服务声明](/guide/develop/dependencies#package-dependencies)、[适配平台](/guide/develop/publish#platforms)和[插件包成员](/guide/develop/bundles)。`sources` 列出每个来源的更新时间和最近的错误。

控制台会为索引结果计算[推荐顺序](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/market/webui/src/catalog.ts#L254)。搜索框为空时，`chatluna` 和 `@chatluna/*` 排在其他插件之后。输入关键词后，这些包也参与匹配，推荐分数再乘以 `0.2`。

## ctx.chatluna.market.entry() {#entry}

按完整包名查找一个或多个条目。`entry()` 找不到条目时返回 `undefined`，`entries()` 只返回找到的条目。

```ts twoslash
import type { MarketEntry } from '@chatluna/market'
interface Market {
// ---cut---
entry(name: string): Promise<MarketEntry | undefined>
entries(names: readonly string[]): Promise<Record<string, MarketEntry>>
serviceProviders(services: readonly string[]): Promise<MarketEntry[]>
// ---cut-after---
}
```

`serviceProviders()` 返回在 `service.implements` 中声明提供任意一项指定服务的插件。要判断服务在当前上下文中是否可用，请参阅[服务注入](/guide/plugin/service)。

**示例**

```ts twoslash
import type {} from '@chatluna/market'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const providers = await ctx.chatluna.market.serviceProviders(['chatluna:greeter'])
const names = providers.map(entry => entry.package.name)
```

## ctx.chatluna.market.refresh() {#refresh}

刷新索引并等待本次收集结束。默认缓存时间为 30 分钟。传入 `true` 可以提前刷新。已有刷新任务时，并发调用会等待同一个任务。

```ts twoslash
interface Market {
// ---cut---
refresh(forced?: boolean): Promise<void>
// ---cut-after---
}
```

各个来源并行刷新，分别缓存条目和用于条件请求的标记。所有远程来源都读取失败时，市场会保留上一次的磁盘缓存。某个来源读取失败时，市场会保留它上一次取得的条目。可从 `snapshot().sources` 的 `error` 字段查看原因。刷新期间可能多次发出 [`chatluna/market-change`](./runtime-events#chatluna-market-change)。

## ctx.chatluna.market.detail() {#detail}

读取包的版本、依赖和维护者信息。`compatible` 表示根据当前 Cordis 版本筛选出的兼容版本。对声明了 `peerDependencies.cordis` 的插件，候选版本还会检查[版本范围的下限](/guide/develop/publish#peer-dependencies)。查看说明和更新记录时，可以单独调用 `readme()` 和 `changelog()`。

```ts twoslash
import type { PackageChangelog, PackageDetail } from '@chatluna/market'
interface Market {
// ---cut---
detail(name: string): Promise<PackageDetail>
readme(name: string, version?: string): Promise<string>
changelog(name: string, version?: string): Promise<PackageChangelog>
// ---cut-after---
}
```

[`versions`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/market/core/src/registry.ts) 会忽略标记为 `stub: true` 的版本和发布过程中用于占位的 `0.0.0-stage`。

`changelog()` 的 `entries` 是按版本整理的更新记录。如果作者只提供了外部链接，可以从 `url` 读取地址。Markdown 中没有可识别的版本标题时，`raw` 会保留原文。详细格式请参阅[发布更新日志](/guide/develop/publish#changelog)。

## ctx.chatluna.market.source() {#source}

注册一个索引来源，返回撤销注册的函数。重复使用同一个来源名称会抛出错误。

```ts twoslash
import type { MarketSource } from '@chatluna/market'
import type { Disposable } from 'cordis'
interface Market {
// ---cut---
source(name: string, definition: MarketSource): Disposable
// ---cut-after---
}
```

**选项**

- `label` 是在界面上显示的名称。`priority` 默认为 `25`。一个包出现在多个来源中时，较高优先级的条目会覆盖较低优先级的同名条目。
- `collect(signal, cache)` 返回一个异步可迭代对象，每次提供一批 `MarketEntry`。`signal` 用于取消读取。
- `resolved: true` 表示条目已经包含安装版本，收集时可跳过逐个查询包信息的步骤。
- `local: true` 表示本地来源。例如，离线时仍然可以读取随实例提供的插件包。

如果来源支持条件请求，可以读取 `cache?.validator`，内容没有变化时调用 `cache?.markUnchanged()`，让市场沿用已有条目。收到新内容后可用 `cache?.updateValidator()` 保存下一次请求需要的标记。
