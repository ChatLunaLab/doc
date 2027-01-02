# 提供商配方 {#providers}

:::info 参考
提供商配方基于 ChatLuna 的模型接口，为控制台提供配置项。关于模型适配器的实现和配置方式，请参阅以下文档。

- [组合提供商的模型发现](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/provider/registry/src/composite-discovery.ts)
- [提供商接口定义](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/ai/core/src/provider.ts)
- [编写模型提供商](/guide/extend/provider)
- [提供商配方](/guide/extend/recipes)
- [模型运行时](./ai)
:::

`@chatluna/provider-registry` 管理模型提供商的配置配方。驱动负责将一份用户配置转换成插件条目。一个配方可以创建多个实例。

**服务**　`ctx.chatluna.providers`　**来源**　[`@chatluna/provider-registry`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/provider/registry/src/service.ts)

## ctx.chatluna.providers.register() {#register}

注册配方或驱动。共用协议的多个配方可以复用同一个驱动。

**类型**

```ts twoslash
import type { ProviderDriver, ProviderRecipe } from '@chatluna/provider-registry'
import type { Disposable } from 'cordis'
interface ChatLunaProviders {
// ---cut---
register(recipe: ProviderRecipe): Disposable
registerDriver(driver: ProviderDriver): Disposable
// ---cut-after---
}
```

## ctx.chatluna.providers.recipes() {#recipes}

列出用于添加提供商的模板。包清单中的 [`chatluna.provider`](/guide/extend/recipes#declaration) 也会出现在列表中。要取得包含配置构型的配方，调用 `resolve()`。

**类型**

```ts twoslash
import type { ProviderRecipe, ProviderTemplate } from '@chatluna/provider-registry'
interface ChatLunaProviders {
// ---cut---
recipes(): readonly ProviderTemplate[]
resolve(template: ProviderTemplate): Promise<ProviderRecipe>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/provider-registry'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const providers = ctx.chatluna.providers
const template = providers.recipes().find(item => item.id === 'club-ai')
if (template) {
  const recipe = await providers.resolve(template)
  console.log(recipe.config)
}
```

同名模板按运行时注册、已安装的声明、内置配方的优先级选取。卸载注册配方的插件后，下一层同名模板会重新出现。读取已有实例时，请用 `catalog()` 找到它实际使用的配方。

## ctx.chatluna.providers.catalog() {#catalog}

读取一次插件树，返回当前提供商目录的快照。传入 `candidates` 时，使用给定的[插件条目](./config#entries)构建目录。

```ts twoslash
import type { ProviderCatalog } from '@chatluna/provider-registry'
import type { ConfigEntry } from '@chatluna/runtime-config'
interface ChatLunaProviders {
// ---cut---
catalog(candidates?: readonly ConfigEntry[]): ProviderCatalog
// ---cut-after---
}
```

手写的模型路由也可以出现在目录中。根据这类路由推断出的配方只存在于本次快照里。`templates` 保存可供新增的模板，`configured` 列出已配置的提供商，`instances` 按配方 ID 将这些实例分组。

**示例**

```ts twoslash
import type {} from '@chatluna/provider-registry'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const catalog = ctx.chatluna.providers.catalog()
const target = catalog.target('campus')
if (target) {
  const { entryId, providerId } = target.provider
  console.log(entryId, providerId)
}
```

`entryId` 标识清单里的插件条目，`providerId` 是模型地址中冒号前的登记名。一条配置可以声明多个提供商。`catalog.providersFor(entryId)` 可以取得这一条目下的全部提供商。修改配置后，请重新调用 `catalog()` 获取最新结果。

## ctx.chatluna.providers.entryId() {#entry-id}

从配方 ID 计算条目 ID，或结合具体条目定位运行时提供商。`instanceOf()` 找不到对应实例时返回 `undefined`。

**类型**

```ts twoslash
import type { DeclaredRoute } from '@chatluna/provider-registry'
interface ChatLunaProviders {
// ---cut---
entryId(id: string): string
providerId(
  recipeId: string,
  entryId: string,
  routes?: readonly DeclaredRoute[]
): string
instanceOf(recipeId: string, entryId: string): string | undefined
// ---cut-after---
}
```

## ctx.chatluna.providers.probe() {#probe}

`probe()` 查询端点支持的模型。`checkEndpoints()` 分别检查组合提供商的各个端点。`testModel()` 根据模型用途选择检查方式。例如，对话模型会发起一次对话请求，绘图模型则检查配置和密钥绑定。

**类型**

```ts twoslash
import type { ModelInfo } from '@chatluna/ai'
import type { EndpointCheck, ModelTestResult, ProviderConfig, ProviderDraftOptions, ProviderModelTestInput, ProviderTemplate, ProbeResult } from '@chatluna/provider-registry'
interface ChatLunaProviders {
// ---cut---
probe(
  id: string | ProviderTemplate,
  config?: ProviderConfig,
  entryId?: string | ProviderDraftOptions,
  providerId?: string
): Promise<readonly ModelInfo[]>
probeWithCatalog(
  id: string | ProviderTemplate,
  config?: ProviderConfig,
  options?: ProviderDraftOptions
): Promise<ProbeResult>
checkEndpoints(
  config: ProviderConfig,
  options?: ProviderDraftOptions & { detect?: boolean }
): Promise<EndpointCheck[]>
testModel(
  recipe: ProviderTemplate,
  input: ProviderModelTestInput
): Promise<ModelTestResult>
// ---cut-after---
}
```

新建配置时，将 `probe()` 的第三个参数设为 `{ create: true }`。编辑已有配置时，可以传入 `{ entryId, providerId }`，也可以依次传入这两个字符串。注册表先找到要编辑的路由，再用草稿里的值覆盖原配置。

复用已保存的密钥时，注册表会核对 SDK 实际使用的请求地址。手写的 `settings.baseURL` 优先于路由地址。

## ctx.chatluna.providers.setup() {#setup}

应用提供商配置或移除对应配置。多实例配方应显式选择要修改的实例。

**类型**

```ts twoslash
import type { ProviderConfig, ProviderTemplate, ProviderSetupOptions, SetupResult } from '@chatluna/provider-registry'
interface ChatLunaProviders {
// ---cut---
setup(
  id: string | ProviderTemplate,
  config: ProviderConfig,
  options?: ProviderSetupOptions
): Promise<SetupResult>
remove(id: string, options?: ProviderSetupOptions): Promise<void>
// ---cut-after---
}
```

`options.create` 要求新建一个条目。编辑或删除已有路由时，用 `options.entryId` 和 `options.providerId` 一起定位它。提交时会在[配置写入队列](./config#edit)中重新检查目标。如果其他人已经移除了这条路由，操作会失败。同一条目里的其他路由和仍在使用的凭据引用会保留。

## 组合提供商 {#composite}

组合提供商可以为同一模型配置多个协议端点。`ctx.chatluna.providers.discovery` 保存当前注册表发现的模型和协议。临时测试的记录会在测试结束时释放。

### discovery.formats() {#composite-discovered}

查询指定模型出现过的协议。例如，两个端点都列出了同一模型时，结果可能是 `['chat', 'responses']`。还没有发现记录，或传入的 `config` 与发现时使用的地址、密钥不匹配时，返回 `undefined`。

```ts twoslash
import type { CompositeFormat, ProviderConfig } from '@chatluna/provider-registry'
interface CompositeDiscovery {
// ---cut---
formats(
  providerId: string,
  modelId: string,
  config?: ProviderConfig
): readonly CompositeFormat[] | undefined
// ---cut-after---
}
```

**示例**

```ts twoslash
import type {} from '@chatluna/provider-registry'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const protocols = ctx.chatluna.providers.discovery.formats('campus', 'writer')
```

### discovery.release() {#release-composite-discovery}

移除一个提供商的发现记录。只有 `config` 仍与原记录匹配时才会移除。这样，即使旧实例在新实例启动后才卸载，也能保留新地址的查询结果。

```ts twoslash
import type { ProviderConfig } from '@chatluna/provider-registry'
interface CompositeDiscovery {
// ---cut---
release(providerId: string, config: ProviderConfig): void
// ---cut-after---
}
```

### discovery.discover() {#discover-composite}

从各端点取得模型列表，合并同名模型并保存每个模型对应的协议。发现记录使用 `config.name` 作为提供商 ID，未指定时使用 `recipe.id`。普通配方插件可以直接调用 [`probe()`](#probe)。

```ts twoslash
import type { ModelInfo } from '@chatluna/ai'
import type { ProviderConfig, ProviderRecipe } from '@chatluna/provider-registry'
import type { Http } from '@cordisjs/http'
interface CompositeDiscovery {
// ---cut---
discover(
  recipe: ProviderRecipe,
  config: ProviderConfig,
  http: Http,
  signal: AbortSignal
): Promise<readonly ModelInfo[]>
// ---cut-after---
}
```

### discovery.version {#composite-discovery-version}

当前发现记录的版本号，类型为 `number`。重新发现模型或移除匹配的记录时，版本号会递增。缓存了[模型解析结果](/architecture/models#composite)的插件可以据此判断是否需要重新解析。
