# 包管理服务 {#installer}

:::info 参考
[`@chatluna/runtime-packages`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/runtime/packages/src/service.ts) 通过 `ctx.chatluna.installer` 管理当前实例的依赖。一个 npm 包可以包含多个插件入口，每个入口又可以在[插件树](/guide/develop/config#plugin-tree)中有多个实例。

- [插件市场服务](./market)
- [插件配置](./config)
- [插件包实现](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/runtime/packages/src/bundles.ts)
:::

## ctx.chatluna.installer.snapshot() {#snapshot}

取得一次扫描产生的包信息、依赖、服务和版本解析规则。`packages` 以安装名为键。使用 npm 别名安装时，`name` 是安装名，`packageName` 是包清单里声明的名称。

```ts twoslash
import type { PackageSnapshot } from '@chatluna/runtime-packages'
interface Installer {
// ---cut---
snapshot(forced?: boolean): Promise<PackageSnapshot>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/runtime-packages'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const snapshot = await ctx.chatluna.installer.snapshot()
const pkg = snapshot.packages.get('chatluna-plugin-hello')
console.log(pkg?.version, pkg?.chatluna)
```

连续读取时，服务会复用同一次扫描结果。安装完成或手动调用 `snapshot(true)` 后，服务会发布新的 [`packages/change`](./runtime-events#packages-change) 事件。可以用 `generation` 区分前后两份快照。

## ctx.chatluna.installer.dependencies() {#dependencies}

异步读取实例中的依赖。返回值以包名为键，`request` 是声明的版本范围，`resolved` 是实际安装的版本。

**类型**

```ts twoslash
import type { Dependency, InstalledPackage } from '@chatluna/runtime-packages'
interface Installer {
// ---cut---
dependencies(forced?: boolean): Promise<Record<string, Dependency>>
installed(): Promise<InstalledPackage[]>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/runtime-packages'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const deps = await ctx.chatluna.installer.dependencies()
const version = deps['@chatluna/skill']?.resolved
```

并发读取会共用同一次扫描。在实例目录中手动安装了依赖后，可以用 `dependencies(true)` 重新扫描。`installed()` 还会列出 `node_modules` 中能解析到的其他包，包括本地工作区的插件。需要读取某个包的声明时，使用 [`snapshot()`](#snapshot) 的 `packages.get(name)`。

## ctx.chatluna.installer.ensure() {#ensure}

确保实例可以使用指定的包。对同一个包的并发请求会在安装队列里重新检查当前状态。

```ts twoslash
import type { EnsureOptions, InstallResult } from '@chatluna/runtime-packages'
interface Installer {
// ---cut---
ensure(name: string, options?: EnsureOptions): Promise<InstallResult & { added: boolean }>
// ---cut-after---
}
```

`options.intent` 默认为 `'direct'`，要求包是实例的直接依赖。如果只要能加载模块即可，传入 `'loadable'`，此时传递依赖也可以满足要求。只有这次操作新增了直接依赖时，`added` 才为 `true`。

## ctx.chatluna.installer.install() {#install}

通过 `ctx.std.packageManager.install()` 修改实例的依赖。项目根目录由 `ctx.std.packageManager.root` 指定。同一实例中的安装请求按提交顺序执行。

```ts twoslash
import type { InstallOptions, InstallResult } from '@chatluna/runtime-packages'
interface Installer {
// ---cut---
install(
  deps: Record<string, string | null>,
  options?: InstallOptions
): Promise<InstallResult>
// ---cut-after---
}
```

`deps` 的键是包名。值为版本范围或 npm 标签时安装该版本，为 `null` 时移除依赖。工作区包、本地链接和随内核更新的依赖由各自的项目管理，对这些包调用 `install()` 会抛出错误。

`options.signal` 用于取消操作，`requestId` 用于关联[安装日志](./runtime-events#chatluna-installer-log)。默认情况下，包管理器连续 10 分钟没有输出时，安装才会超时。

返回值的 `code` 是退出码，`output` 是命令输出。调用方还可以检查 `cancelled`、`timedOut` 和 `restart`。包管理器执行失败、超时或被取消时，服务会恢复原有的 `package.json` 和锁文件。成功后如果已加载的包发生变化，`restart` 会提示调用方重启实例。

## ctx.chatluna.installer.installAndEnable() {#install-and-enable}

安装依赖，并通过[配置服务](./config)创建或启用对应的插件条目。安装成功后，如果加载条目失败，配置事务会尝试恢复原来的插件树，已经安装的依赖会保留。

```ts twoslash
import type { InstallAndEnableOptions, InstallResult } from '@chatluna/runtime-packages'
interface Installer {
// ---cut---
installAndEnable(
  deps: Record<string, string | null>,
  options: InstallAndEnableOptions
): Promise<InstallResult>
// ---cut-after---
}
```

单独安装带有有效提供商或平台声明的包时，[`packages/before-mount`](./runtime-events#packages-before-mount) 会将创建实例的工作交给相应的配置页。

`options.by` 记录操作者。`mount` 指定要添加到插件树的包名，省略时默认处理这次安装的所有包。可以用 `parent(name)` 为每个新条目选择父分组，返回 `null` 时放在根节点。

## ctx.chatluna.installer.dependents() {#dependents}

查询移除一组包会影响哪些插件。`dependents` 列出缺少必需服务的条目，`optionalDependents` 列出会失去可选服务的条目。每个条目的 `missing` 给出相应的服务名。

```ts twoslash
import type { InstallResult, RemovalImpact, UninstallOptions } from '@chatluna/runtime-packages'
interface Installer {
// ---cut---
dependents(names: readonly string[]): Promise<RemovalImpact>
stopAndRemove(
  names: readonly string[],
  options: UninstallOptions
): Promise<InstallResult>
// ---cut-after---
}
```

`stopAndRemove()` 先停用受影响的条目并等待它们释放资源，再卸载包。卸载失败时会尝试恢复条目。`options.by` 为必填项。

## ctx.chatluna.installer.bundles {#bundles}

管理[插件包](/guide/develop/bundles)。`catalog()` 返回市场和本地提供的插件包。`list()` 和 `detail()` 还会读取当前实例的安装状态。

```ts twoslash
import type { MarketEntry } from '@chatluna/market'
import type { BundleInstallOptions, BundleInstallResult, BundleListFilter, BundleUninstallResult, BundleView } from '@chatluna/runtime-packages'
interface BundleManager {
// ---cut---
catalog(): Promise<MarketEntry[]>
list(filter?: BundleListFilter): Promise<BundleView[]>
detail(name: string): Promise<BundleView | undefined>
install(name: string, options: BundleInstallOptions): Promise<BundleInstallResult>
uninstall(name: string, options: {
  by: string
  removePackages?: boolean
  signal?: AbortSignal
  requestId?: string
}): Promise<BundleUninstallResult>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/runtime-packages'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const packs = await ctx.chatluna.installer.bundles.list({ installedOnly: true })
const updatable = packs.filter(pack => pack.updateAvailable)
```

`bundles.install()` 的 `by` 为必填项。`optionalMembers` 可以补充要安装的可选成员。新装时，`enable` 默认是 `true`。设为 `false` 时，服务会停用整个分组，保留组内各成员自己的启用状态。

升级已有成员时，服务只补充尚未设置的配置，`preservedDiffs` 记录与新默认值不同而被保留的字段。卸载时可以传入 `removePackages: false`，只从插件树移除分组和成员，保留已安装的依赖。
