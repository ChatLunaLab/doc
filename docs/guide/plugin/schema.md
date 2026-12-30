# 配置构型 {#configuration-schema}

在[第一个插件](../develop/first-plugin#adding-configuration)中，我们只写了这样一行代码，控制台里就出现了一个可以编辑问候语的输入框。

```ts twoslash
import { Schema } from '@chatluna/schema'
const fields = {
// ---cut---
greeting: Schema.string().default('你好').description('问候语')
// ---cut-after---
}
```

这行代码还告诉 ChatLuna，`greeting` 应该是一个字符串，省略它时使用「你好」。我们把这样一份描述数据结构和约束的定义称为**构型** (Schema)。

## 声明配置 {#declaring-configuration}

假设我们还希望用户可以选择句末用感叹号还是句号。可以用 `Schema.enum()` 列出允许的值。

```ts{5} twoslash [src/config.ts]
import { Schema, type InferOutput } from '@chatluna/schema'

export const Config = Schema.object({
  greeting: Schema.string().default('你好').description('问候语'),
  punctuation: Schema.enum(['！', '。']).default('！').label('句末标点')
})

export type Config = InferOutput<typeof Config>
```

这里有两个同名的 `Config`。`const Config` 是运行时用来解析数据的对象，`type Config` 是 TypeScript 根据解析结果推导出的类型。由于它们分别用在值和类型的位置，可以共用一个名字。

把这段代码放在单独的文件里时，记得在插件入口**重新导出** `Config`，这样加载器才能找到它。

```ts twoslash [src/index.ts]
// @filename: config.ts
import { Schema, type InferOutput } from '@chatluna/schema'

export const Config = Schema.object({
  greeting: Schema.string().default('你好').description('问候语'),
  punctuation: Schema.enum(['！', '。']).default('！').label('句末标点')
})

export type Config = InferOutput<typeof Config>
// @filename: index.ts
// ---cut---
import type { Context } from 'cordis'
import type {} from 'koishi'
import { Config } from './config.js'

export { Config }
export const inject = ['koishi']

export function apply(ctx: Context, config: Config) {
  ctx.command('hello [target:string]', '打个招呼')
    .action((_, target = '世界') => {
      return `${config.greeting}，${target}${config.punctuation}`
    })
}
```

如果你在 `chatluna.yml` 里只填写了 `punctuation: '。'`，那么发送 `/hello 小明` 就会得到「你好，小明。」。`greeting` 会使用默认值。

## 解析配置 {#parsing}

如果想知道一份配置会怎样传给插件，可以直接调用它的 `parse()` 方法。

```ts twoslash
import { Schema, type InferOutput } from '@chatluna/schema'

export const Config = Schema.object({
  greeting: Schema.string().default('你好').description('问候语'),
  punctuation: Schema.enum(['！', '。']).default('！').label('句末标点')
})

export type Config = InferOutput<typeof Config>
// ---cut---
Config.parse({})
// { greeting: '你好', punctuation: '！' }

Config.parse({ greeting: '早上好' })
// { greeting: '早上好', punctuation: '！' }
```

如果把标点写成 `'？'`，`parse()` 会抛出异常。希望自己处理错误时，可以改用 `safeParse()`。

```ts twoslash
import { Schema, type InferOutput } from '@chatluna/schema'

export const Config = Schema.object({
  greeting: Schema.string().default('你好').description('问候语'),
  punctuation: Schema.enum(['！', '。']).default('！').label('句末标点')
})

export type Config = InferOutput<typeof Config>
// ---cut---
const result = Config.safeParse({ punctuation: '？' })

if (result.success) {
  console.log(result.data)
} else {
  console.error(result.error)
}
```

读取外部数据时，可以用这些方法自行解析。进入 `apply` 时，Cordis 已经用导出的 `Config` 解析过配置了。

## 必填、可选和默认值 {#required-and-optional}

假设插件需要从一个服务取回问候语。用户必须提供服务地址，可以选择是否自定义署名。如果没有设置超时时间，我们就使用 5 秒。

```ts twoslash
import { Schema } from '@chatluna/schema'
// ---cut---
const Remote = Schema.object({
  endpoint: Schema.string().required(),
  signature: Schema.string().optional(),
  timeout: Schema.natural().min(1).default(5000).role('ms')
})
```

`required()` 要求输入里包含这个字段。`optional()` 允许省略它，所以读取 `signature` 时要考虑 `undefined`。`timeout` 有一个默认值，省略时仍然会得到数字 `5000`。

`Schema.natural()` 接受非负整数，其中包括 `0`。上面的 `min(1)` 进一步排除了 `0`。`role('ms')` 告诉控制台用适合毫秒值的控件来编辑它。

## 组织表单 {#organizing-the-form}

随着选项越来越多，我们可以用嵌套的 `Schema.object()` 把相关设置放在一起。

```ts twoslash
import { Schema } from '@chatluna/schema'
// ---cut---
const Config = Schema.object({
  greeting: Schema.string().default('你好').label('问候语'),
  advanced: Schema.object({
    aliases: Schema.array(Schema.string()).default(['问好']),
    maxLength: Schema.natural().min(1).max(100).default(20)
  }).label('高级设置').collapse()
})
```

`label()` 设置字段标题，`description()` 添加一段说明。`collapse()` 让这一组设置默认折叠。嵌套也会改变配置的结构，例如上限现在要通过 `config.advanced.maxLength` 读取。

如果只需要给一个字段提供中英文标题，可以直接传入 `.label({ zh: '问候语', en: 'Greeting' })`。项目中已有翻译文件时，也可以像内置插件一样使用 `.i18n({ zh, en })`，从两个语言对象中读取说明。

如果选项取决于正在运行的实例，比如让用户从已配置的机器中选择一台，可以将字段写为 `Schema.string().role('dynamic', { name: 'machine' })`。这里的 `machine` 由工作区插件注册。你也可以[提供自己的选项列表](/api/ui-schema#define)。

未填写时想显示一段提示，可以使用 `Schema.string().optional().empty('跟随全局设置')`。这段文字只出现在表单里，读取配置时省略的字段仍为 `undefined`。

### 选择模型 {#selecting-a-model}

如果插件会调用模型，可以在配置中提供一个[模型选择器](/api/schema#model)。下面的 `titleModel` 允许选择对话模型或模型角色，默认跟随 `@small`。

```ts twoslash
import { Schema } from '@chatluna/schema'
import { model } from '@chatluna/ai/schema'

export const Config = Schema.object({
  titleModel: model({ modality: 'chat', roles: true })
    .label('标题模型')
    .default('@small')
})
```

在 [`apply()`](./lifecycle) 中，可以把 `config.titleModel` 直接传给 [`ctx.ai.chat()`](/api/ai#chat)。

## 密钥字段 {#secrets}

让用户在控制台里填写 API Key 时，可以给这个字段加上 `secret` 标记。

```ts twoslash
import { Schema } from '@chatluna/schema'
// ---cut---
const Config = Schema.object({
  apiKey: Schema.string().role('secret').required()
})
```

通过支持凭据保存的控制台表单提交时，ChatLuna 会把密钥交给凭据服务，并在配置文件里写入 `$credential` 引用。下一次加载插件时，`config.apiKey` 已经是可以交给客户端使用的字符串了。记录日志时，请只输出需要检查的字段，避免把整份配置写入日志。

## 工具参数 {#tool-arguments}

现在假设我们要把同一个问候函数[提供给模型调用](../extend/tools)。对于模型传来的参数，我们通常希望必填项明确，并且能及时发现拼错的键名。可以用 `Schema.args()` 来描述这样的对象。

```ts twoslash
import { Schema } from '@chatluna/schema'
// ---cut---
const Args = Schema.args({
  target: Schema.string(),
  formal: Schema.boolean().default(false)
})

Args.parse({ target: '小明' })
// { target: '小明', formal: false }

Args.safeParse({ name: '小明' }).success // false
Args.safeParse({ target: '小明', extra: 1 }).success // false
```

`Schema.args()` 默认要求提供每一个字段，除非显式使用了 `optional()` 或 `default()`。它还会拒绝未声明的键。普通的插件配置仍然使用 `Schema.object()`。
