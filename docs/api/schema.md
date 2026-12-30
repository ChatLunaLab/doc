# 配置构型 {#schema}

:::info 参考
ChatLuna 的配置构型基于 Schemastery。关于基础类型、字段约束和表单选项，请参阅 Koishi 的配置构型文档。

- [Koishi 配置构型](https://koishi.chat/zh-CN/schema/)
- [配置构型](/guide/plugin/schema)
- [动态构型](./ui-schema)
- [工具注册](./tools#define)
:::

`@chatluna/schema` 提供 `Schema.args()`、输入输出类型推导和运行时校验。插件使用同一份配置构型声明默认值和控制台表单。

## Schema.object() {#object}

从字段构型创建对象构型。`InferInput` 表示可接受的输入类型，`InferOutput` 表示成功解析后的类型。

```ts twoslash
import { Schema, type InferInput, type InferOutput } from '@chatluna/schema'

export const Config = Schema.object({
  greeting: Schema.string().default('你好'),
  limit: Schema.natural().min(1).max(20).default(5)
})

export type Config = InferOutput<typeof Config>
type Input = InferInput<typeof Config>
```

## schema.parse() {#parse}

校验输入并应用默认值，失败时抛出异常。`safeParse()` 使用 `success` 区分成功和失败。

```ts twoslash
import { Schema, type InferInput, type InferOutput } from '@chatluna/schema'

export const Config = Schema.object({
  greeting: Schema.string().default('你好'),
  limit: Schema.natural().min(1).max(20).default(5)
})

export type Config = InferOutput<typeof Config>
type Input = InferInput<typeof Config>
// ---cut---
Config.parse({}) // { greeting: '你好', limit: 5 }
const result = Config.safeParse({ limit: 0 })
if (!result.success) console.error(result.error)
```

## Schema.args() {#args}

创建严格的工具参数构型。字段默认必填，只允许声明过的键。使用 `optional()` 或 `default()` 允许省略字段。

```ts twoslash
import { Schema } from '@chatluna/schema'
// ---cut---
const Args = Schema.args({
  word: Schema.string().min(1),
  edition: Schema.enum(['draft', 'published']).default('published')
})

Args.parse({ word: '朔' }) // { word: '朔', edition: 'published' }
Args.safeParse({ term: '朔' }).success // false
```

## 基础类型 {#scalars}

- `Schema.string()`、`Schema.number()` 和 `Schema.boolean()` 分别接收字符串、数值和布尔值。
- `Schema.natural()` 接收非负整数。使用 `min(1)` 可以排除零。
- `Schema.const(value)` 匹配指定字面量。`Schema.enum(values)` 匹配列表中的一个值。
- `Schema.array(item)` 描述数组，`Schema.dict(value)` 描述以字符串为键的字典。
- `Schema.union(items)` 接受其中一个分支，`Schema.intersect(items)` 组合多个构型。

## 表单元数据 {#form}

`label()` 指定字段标题，`description()` 补充说明。`role()` 选择控件或声明字段语义。凭据字段使用 `role('secret')`，由实例的凭据服务处理保存和读取。

```ts twoslash
import { Schema } from '@chatluna/schema'
// ---cut---
const apiKey = Schema.string().role('secret').label({ zh: '密钥', en: 'API key' })
```

`empty()` 为没有设置值的字段提供显示提示。它只影响表单中显示的文字。需要在解析时填入实际值，请使用 `default()`。

```ts twoslash
import { Schema } from '@chatluna/schema'
// ---cut---
const baseURL = Schema.string().optional().empty('使用 SDK 的默认地址')
```

## 模型字段 {#model}

从 `@chatluna/ai/schema` 导入 `model()` 可以为字符串字段添加模型选择器。`modality` 指定可选的模型类型，`roles` 决定是否同时列出模型角色。

```ts twoslash
import { Schema } from '@chatluna/schema'
import { judgeModel, model, modelRole } from '@chatluna/ai/schema'

export const Config = Schema.object({
  title: model({ modality: 'chat', roles: true }).default('@small'),
  judge: judgeModel.optional(),
  writer: modelRole(model({ modality: 'chat' })).optional()
})
```

`judgeModel` 允许选择判断模型、对话模型或角色。`modelRole()` 同时接受模型地址和包含 `model`、`effort`、`timeout` 的对象。选择器负责列出选项，实际调用时由[模型运行时](./ai#bind)解析地址并检查能力。
