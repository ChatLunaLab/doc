# 包管理服务 {#installer}

:::info 参考
[`@chatluna/runtime-packages`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/runtime/packages/src/service.ts) 通过 `ctx.chatluna_installer` 管理当前实例的依赖。一个 npm 包可以包含多个插件入口，每个入口又可以在[插件树](/guide/develop/config#plugin-tree)中有多个实例。

- [插件市场服务](./market)
- [插件配置](./config)
- [插件包实现](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/runtime/packages/src/bundles.ts)
:::

## ctx.chatluna_installer.dependencies() {#dependencies}

异步读取实例中的依赖。返回值以包名为键，`request` 是声明的版本范围，`resolved` 是实际安装的版本。

**类型**

```ts
dependencies(forced?: boolean): Promise<Record<string, Dependency>>
manifest(name: string): Promise<Record<string, unknown> | undefined>
installed(): Promise<InstalledPackage[]>
```

**示例**

```ts
const deps = await ctx.chatluna_installer.dependencies()
const version = deps['@chatluna/skill']?.resolved
```

并发读取会共用同一次扫描。在实例目录中手动安装了依赖后，可以用 `dependencies(true)` 重新扫描。`installed()` 还会列出 `node_modules` 中能解析到的其他包，包括本地工作区的插件。`manifest()` 返回已安装包的 `package.json` 内容，找不到时返回 `undefined`。

## ctx.chatluna_installer.install() {#install}

修改实例的依赖并运行包管理器。同一实例中的安装请求按提交顺序执行。

```ts
install(
  deps: Record<string, string | null>,
  options?: InstallOptions
): Promise<InstallResult>
```

`deps` 的键是包名。值为版本范围或 npm 标签时安装该版本，为 `null` 时移除依赖。工作区包、本地链接和随内核更新的依赖由各自的项目管理，对这些包调用 `install()` 会抛出错误。

`options.signal` 用于取消操作，`requestId` 用于关联[安装日志](./runtime-events#chatluna-installer-log)。包管理器的超时时间默认是 10 分钟。

返回值的 `code` 是退出码，`output` 是命令输出。调用方还可以检查 `cancelled`、`timedOut` 和 `restart`。包管理器执行失败、超时或被取消时，服务会恢复原有的 `package.json` 和锁文件。成功后如果已加载的包发生变化，`restart` 会提示调用方重启实例。

## ctx.chatluna_installer.installAndEnable() {#install-and-enable}

安装依赖，并通过[配置服务](./config)创建或启用对应的插件条目。

```ts
installAndEnable(
  deps: Record<string, string | null>,
  options: InstallAndEnableOptions
): Promise<InstallResult>
```

`options.by` 记录操作者。`mount` 指定要添加到插件树的包名，省略时默认处理这次安装的所有包。可以用 `parent(name)` 为每个新条目选择父分组，返回 `null` 时放在根节点。

## ctx.chatluna_installer.dependents() {#dependents}

查询移除一组包会影响哪些插件。`dependents` 列出缺少必需服务的条目，`optionalDependents` 列出会失去可选服务的条目。每个条目的 `missing` 给出相应的服务名。

```ts
dependents(names: readonly string[]): Promise<RemovalImpact>
stopAndRemove(
  names: readonly string[],
  options: UninstallOptions
): Promise<InstallResult>
```

`stopAndRemove()` 先停用受影响的条目并等待它们释放资源，再卸载包。卸载失败时会尝试恢复条目。`options.by` 为必填项。

## ctx.chatluna_installer.bundles {#bundles}

管理[插件包](/guide/develop/bundles)。`catalog()` 返回市场和本地提供的插件包。`list()` 和 `detail()` 还会读取当前实例的安装状态。

```ts
catalog(): MarketEntry[]
list(filter?: BundleListFilter): Promise<BundleView[]>
detail(name: string): Promise<BundleView | undefined>
install(name: string, options: BundleInstallOptions): Promise<BundleInstallResult>
uninstall(name: string, options: {
  by: string
  removePackages?: boolean
  signal?: AbortSignal
  requestId?: string
}): Promise<BundleUninstallResult>
```

**示例**

```ts
const packs = await ctx.chatluna_installer.bundles.list({ installedOnly: true })
const updatable = packs.filter(pack => pack.updateAvailable)
```

`bundles.install()` 的 `by` 为必填项。`optionalMembers` 可以补充要安装的可选成员。新装时，`enable` 默认是 `true`。设为 `false` 时，服务会停用整个分组，保留组内各成员自己的启用状态。

升级已有成员时，服务只补充尚未设置的配置，`preservedDiffs` 记录与新默认值不同而被保留的字段。卸载时可以传入 `removePackages: false`，只从插件树移除分组和成员，保留已安装的依赖。
