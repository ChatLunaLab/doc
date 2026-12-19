# 配置文件

理解实例清单 `chatluna.yml` 的插件树结构，以及插件配置项与敏感凭据的声明方式。

## 插件树清单

ChatLuna v2 使用 YAML 清单文件描述运行时的插件树，默认入口为实例根目录下的 `chatluna.yml`（也支持 `cordis.yml` 及 `@cordisjs/plugin-include` 组合清单）。它是控制台与 `chatluna` CLI 唯一直接修改的配置文件。

清单由分组（`@cordisjs/plugin-group`）与插件条目组成，以下为精简后的最小片段：

```yaml
- id: extensions
  name: '@cordisjs/plugin-group'
  group: true
  label: 扩展
  config:
    - id: my-plugin
      name: 'chatluna-plugin-my-plugin'
      disabled: false
      config:
        prefix: '!'
        retries: 3
```

| 字段 | 说明 |
| --- | --- |
| `id` | 插件树中的唯一条目 ID |
| `name` | npm 包名或本地模块路径 |
| `label` | 控制台插件列表中显示的名称 |
| `disabled` | 设为 `true` 时保留配置但不加载该条目 |
| `group` | 设为 `true` 时表示一个插件分组 |
| `config` | 传递给插件 `apply(ctx, config)` 的配置对象，或分组内的子条目数组 |

::: warning 相对路径基准
配置文件中的相对路径（例如 `./data/chatluna.db`）始终相对于当前清单文件所在目录（`ctx.baseUrl`）解析，而非启动命令时的工作目录。
:::

## 插件配置声明

插件导出的 `Config` 必须使用 `@chatluna/schema`（底层为 Cordis `Schema`）构造，禁止引入 `zod`。框架在挂载插件前会校验传入配置并填充默认值，再把结果交给 `apply(ctx, config)`：

```ts
import type { Context } from 'cordis'
import { type InferOutput, Schema } from '@chatluna/schema'

export const name = 'my-plugin'

export const Config = Schema.object({
  prefix: Schema.string().default('!').description('指令前缀'),
  retries: Schema.natural().default(3).description('失败重试次数')
})

export type Config = InferOutput<typeof Config>

export function apply(ctx: Context, config: Config) {
  ctx.logger.info('loaded with prefix %s', config.prefix)
}
```

## 敏感凭据

API Key、访问令牌等敏感字段不得以明文写入 `chatluna.yml` 或日志中，请遵循以下做法：

1. 在 `Schema` 字段上追加 `.role('secret')` 标记，持久化时系统会自动通过 `@chatluna/runtime-credentials` 改写为 `$credential` 引用并在界面中脱敏。
2. 需要从环境变量覆盖根目录或端口等基础参数时，使用框架约定的环境变量（如 `CHATLUNA_DATA`、`CHATLUNA_HOST`、`CHATLUNA_PORT`、`CHATLUNA_TOKEN`），不要在插件业务代码中绕过 `Config` 私自读取任意全局环境变量。

## 注意事项

- `@chatluna/runtime-config` 默认开启清单热监听（`hotReload: true`），外部编辑 `chatluna.yml` 后会经由串行队列热刷新插件树。
- 场景规则（按群聊、机器人或用户覆写配置）统一存放在 `@chatluna/routing` 规则表中，不要把业务规则写进插件自己的 `Config` 里重复维护。

## 下一步

- [配置构型](../plugin/schema)
- [配置项参考](/api/configuration)
- [第一个插件](./first-plugin)
