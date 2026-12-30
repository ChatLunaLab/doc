# 提供商配方 {#provider-recipes}

对于兼容 OpenAI Chat Completions 的服务，我们可以复用现有的驱动，只给控制台的「添加提供商」列表增加一个选项。用户选中它时，接口地址就已经填好了。

控制台通过**配方** (Provider Recipe) 了解服务的名称、配置项和支持的模型类型。保存配置时，驱动会把表单中的值转换成实际加载的插件配置。

## 复用已有驱动 {#using-a-driver}

下面用 `https://api.example.com/v1` 代表你的服务地址。试用前请换成自己的地址。插件需要 `@chatluna/schema` 和 `@chatluna/provider-registry`。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/provider-registry'
import { Schema } from '@chatluna/schema'

const baseURL = 'https://api.example.com/v1'

export const inject = ['chatluna:providers']

export function apply(ctx: Context) {
  ctx.chatluna.providers.register({
    id: 'club-ai',
    displayName: 'Club AI',
    category: 'compatible',
    modalities: ['chat'],
    kind: 'aisdk',
    packageName: '@ai-sdk/openai-compatible',
    apiMode: 'chat',
    baseURL,
    naming: true,
    discovery: 'openai',
    editableModels: true,
    config: Schema.object({
      name: Schema.string().default('club-ai'),
      baseURL: Schema.string().default(baseURL),
      apiKey: Schema.string().role('secret').required()
    })
  })
}
```

`kind: 'aisdk'` 选择内置的 AI SDK 驱动。在这个驱动里，`packageName` 指向实际处理请求的 SDK 包。保存后，驱动会为 `@chatluna/provider-aisdk` 生成一条模型路由。运行实例也需要能加载相应的 SDK 包。

`category` 用于控制台分类，可以是 `vendor`、`cloud`、`relay` 或 `compatible`。`modalities` 描述这个服务提供的模态，示例中只列出了对话。

## 配方名和模型地址 {#names}

`club-ai` 是配方的 ID。`naming: true` 允许用户为具体实例取名。如果把实例命名为 `campus`，再选中 `writer` 模型，调用时使用的地址就是 `campus:writer`。为同一服务配置两套不同凭据时，可以用不同的实例名区分它们。

如果不需要自定义注册名，可以省略 `naming` 和表单中的 `name`。这类配方使用固定的 ID，重复添加时会遇到名称冲突。

在插件里可以通过 [`catalog()`](/api/providers#catalog) 查找刚才配置的实例。一个插件条目里可以有多条模型路由，因此编辑配置时需要同时指定条目 ID 和提供商的登记名。

```ts twoslash
import type {} from '@chatluna/provider-registry'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const catalog = ctx.chatluna.providers.catalog()
const target = catalog.target('campus')
//    ^?
if (target) {
  const { entryId, providerId } = target.provider
  const models = await ctx.chatluna.providers.probe(target.recipe, {}, { entryId, providerId })
  console.log(models.map(model => model.id))
}
```

这里传入的空对象表示沿用该路由已保存的设置。要探测一份全新的配置，请传入表单值，并将第三个参数改为 `{ create: true }`。

## 验证配方 {#checking-a-recipe}

打开「配置 → 提供商」，搜索 `Club AI`。保存前，先确认「基础地址」只写到了 `/v1`。`discovery: 'openai'` 表示按 OpenAI 的模型列表协议探测。如果目标服务没有实现这个接口，可以省略 `discovery`，让用户[手动添加模型](/manual/usage/models#adding-a-model-manually)。

选中一个已授权的模型，右键点击「测试」。能列出模型和能生成回答需要分别验证。需要检查实际发出的请求时，可以[查看轨迹](/manual/usage/observability#request-details)。

如果服务使用自己的消息格式、流事件或认证方式，还可以实现[运行时提供商](./provider)，通过 `ctx.chatluna.providers.registerDriver()` 注册将配置映射到该插件的驱动。
