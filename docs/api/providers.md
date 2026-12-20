# 提供商配方 {#providers}

:::info 参考
提供商配方基于 ChatLuna 的模型接口，为控制台提供配置项。关于模型适配器的实现和配置方式，请参阅以下文档。

- [提供商接口定义](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/ai/core/src/provider.ts)
- [编写模型提供商](/guide/extend/provider)
- [提供商配方](/guide/extend/recipes)
- [模型运行时](./ai)
:::

`@chatluna/provider-registry` 管理模型提供商的配置配方。驱动负责将一份用户配置转换成插件条目。一个配方可以创建多个实例。

**服务**　`ctx.chatluna_providers`　**来源**　[`@chatluna/provider-registry`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/provider/registry/src/service.ts)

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
