# 提供商配方 {#providers}

:::info 参考
提供商配方基于 ChatLuna 的模型接口，为控制台提供配置项。关于模型适配器的实现和配置方式，请参阅以下文档。

- [组合提供商的模型发现](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/provider/registry/src/composite-discovery.ts)
- [提供商接口定义](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ai/core/src/provider.ts)
- [编写模型提供商](/guide/extend/provider)
- [提供商配方](/guide/extend/recipes)
- [模型运行时](./ai)
:::

`@chatluna/provider-registry` 管理模型提供商的配置配方。驱动负责将一份用户配置转换成插件条目。一个配方可以创建多个实例。

**服务**　`ctx.chatluna_providers`　**来源**　[`@chatluna/provider-registry`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/provider/registry/src/service.ts)

## ctx.chatluna_providers.register() {#register}

注册配方或驱动。共用协议的多个配方可以复用同一个驱动。

**类型**

```ts
register(recipe: ProviderRecipe): Disposable
registerDriver(driver: ProviderDriver): Disposable
```

## ctx.chatluna_providers.recipes() {#recipes}

返回当前已注册的配方定义。

**类型**

```ts
recipes(): readonly ProviderRecipe[]
```

**示例**

```ts
const recipes = ctx.chatluna_providers.recipes()
console.log(recipes.map(recipe => recipe.id))
```

## ctx.chatluna_providers.entryId() {#entry-id}

从配方 ID 计算条目 ID，或结合具体条目定位运行时提供商。`instanceOf()` 找不到对应实例时返回 `undefined`。

**类型**

```ts
entryId(id: string): string
providerId(
  recipeId: string,
  entryId: string,
  routes?: readonly DeclaredRoute[]
): string
instanceOf(recipeId: string, entryId: string): string | undefined
```

## ctx.chatluna_providers.probe() {#probe}

`probe()` 查询端点支持的模型。`testModel()` 使用给定配方和测试参数验证某个模型。

**类型**

```ts
probe(
  id: string,
  config: ProviderConfig,
  entryId?: string
): Promise<readonly ModelInfo[]>
testModel(
  recipe: ProviderRecipe,
  input: ProviderModelTestInput
): Promise<ModelTestResult>
```

## ctx.chatluna_providers.setup() {#setup}

应用提供商配置或移除对应配置。多实例配方应显式选择要修改的实例。

**类型**

```ts
setup(
  id: string,
  userConfig: ProviderConfig,
  options?: ProviderSetupOptions
): Promise<SetupResult>
remove(id: string, options?: ProviderSetupOptions): Promise<void>
```

## 组合提供商 {#composite}

一个组合提供商可以同时配置多种协议的端点。同一个模型可能出现在多个端点的模型列表中。`@chatluna/provider-registry` 导出以下函数，用于查询和管理这些记录。

### compositeDiscovered() {#composite-discovered}

返回指定模型出现过的协议列表。例如，两个端点都列出了同一个模型时，结果可能是 `['chat', 'responses']`。没有发现记录，或传入的 `config` 与发现时使用的地址、密钥不符时，返回 `undefined`。

```ts
function compositeDiscovered(
  providerId: string,
  modelId: string,
  config?: ProviderConfig,
  ctx?: Context
): readonly CompositeFormat[] | undefined
```

记录按 Cordis 根上下文隔离。在插件中查询时，请传入当前的 `ctx`。省略它会查询独立的默认缓存。

### releaseCompositeDiscovery() {#release-composite-discovery}

移除指定提供商的发现记录。只有 `config` 仍与这份记录匹配时才会移除。这样，即使旧实例在新实例启动后才卸载，也能保留新地址的查询结果。

```ts
function releaseCompositeDiscovery(
  ctx: Context,
  providerId: string,
  config: ProviderConfig
): void
```

### discoverComposite() {#discover-composite}

:::info 开发版
`discoverComposite()` 和 `compositeDiscoveryVersion()` 从 `2.0.0-alpha.2` 之后的[开发版](https://github.com/ChatLunaLab/v2/blob/fbf23bd75afc5de3e14fb44074f834a61bf4ee83/packages/provider/registry/src/index.ts)开始导出。一般的配方插件可以直接使用 [`probe()`](#probe)。
:::

从各端点获取模型列表，合并同名模型并保存每个模型对应的协议。查询结果使用 `config.name` 作为提供商 ID，未指定时使用 `recipe.id`。

```ts
function discoverComposite(
  recipe: ProviderRecipe,
  config: ProviderConfig,
  http: Http,
  signal: AbortSignal,
  ctx?: Context
): Promise<readonly ModelInfo[]>
```

### compositeDiscoveryVersion() {#composite-discovery-version}

返回当前上下文中发现记录的版本号。重新发现模型或移除匹配的记录时，版本号会递增。缓存了[模型解析结果](/architecture/models#composite)的插件可以据此判断是否需要重新解析。

```ts
function compositeDiscoveryVersion(ctx?: Context): number
```
