# 配置构型

使用 `@chatluna/schema` 编写单一配置构型，同时获得 TypeScript 类型推导、运行时校验与 WebUI 动态表单。

## 基本结构

`@chatluna/schema` 基于 `schemastery` 封装并扩展了 `.parse()`、`.safeParse()`、`Schema.args()` 与 `Schema.enum()`。插件禁止使用 `zod`，统一从 `@chatluna/schema` 导入 `Schema`：

```ts
import type { Context } from 'cordis'
import { type InferOutput, Schema } from '@chatluna/schema'

export const Config = Schema.object({
  endpoint: Schema.string().required().description('服务地址'),
  timeoutMs: Schema.natural().default(5000).role('ms').description('请求超时（毫秒）'),
  mode: Schema.enum(['fast', 'strict']).default('fast').description('校验模式'),
  apiKey: Schema.string().role('secret').description('接口密钥')
})

export type Config = InferOutput<typeof Config>

export function apply(ctx: Context, config: Config) {
  ctx.logger.info('mode=%s timeout=%d', config.mode, config.timeoutMs)
}
```

## 类型修饰器

| 写法 | 用途 |
| --- | --- |
| `Schema.string()` / `Schema.number()` / `Schema.natural()` / `Schema.boolean()` | 基础标量类型（`natural` 仅允许非负整数） |
| `Schema.enum(['a', 'b'])` / `Schema.const('v1')` | 枚举与字面量常量 |
| `Schema.array(item)` / `Schema.dict(value)` | 数组与键值字典 |
| `Schema.object({ ... })` / `Schema.args({ ... })` | 对象结构；`Schema.args` 默认字段全部必填且禁止未知键 |
| `Schema.union([...])` / `Schema.intersect([...])` | 联合分支与交叉组合 |
| `.default(val)` / `.required()` / `.optional()` | 默认值与必填/可选标记 |
| `.label(text)` / `.description(text)` / `.placeholder(text)` | WebUI 表单标题、说明文本与占位提示 |
| `.role('secret' \| 'ms' \| 'textarea' \| 'strict')` | 指定密码框、毫秒控件、多行文本框或严格对象检查 |
| `.collapse()` / `.hidden()` | 默认折叠分组或从表单界面隐藏该字段 |

## 多语言分组

字段较多的插件可以用嵌套的 `Schema.object()` 拆分折叠区域，并配合 `.i18n({ zh, en })` 加载 YAML 翻译文件：

```ts
import { Schema } from '@chatluna/schema'
import zh from './locales/zh.yml'
import en from './locales/en.yml'

export const Config = Schema.object({
  advanced: Schema.object({
    maxRetries: Schema.natural().min(0).max(10).default(2)
  }).collapse()
}).i18n({ zh, en })
```

## 动态校验

需要在边界处主动解析外部未知输入时，优先使用 `@chatluna/schema` 扩展的 `.safeParse(input)` 或 `.parse(input)`，再把强类型结果传入内部逻辑：

```ts
const parsed = Config.safeParse(rawInput)
if (!parsed.success) {
  throw new Error('配置格式不合法')
}
```

## 注意事项

- 工具参数必须使用 `Schema.args({ ... })`，不要直接写松散的 `Schema.object` 导致可选参数或未知键在生成 JSON Schema 时与模型推断不一致。
- `Schema.args` 中只有显式调用 `.optional()` 或 `.default(...)` 的字段才是可选的，其余字段默认必填。
- 涉及密钥、令牌或密码的字段必须标记 `.role('secret')`，否则运行时凭据服务不会将其改写为 `$credential` 引用。

## 下一步

- [配置文件](../develop/config)
- [工具开发](../extend/tools)
- [路由命名空间](../extend/routing)
