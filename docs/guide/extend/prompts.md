# 提示词分区

通过 `ctx.prompt` 向 `system`、`context` 与 `input` 三个分区注入区块、动态变量与环境字段。

## 分区模型

ChatLuna 把单次请求的提示词严格拆分为三个区域，以保护系统提示词前缀缓存并控制上下文顺序：

| 分区 | 职责 | 排序范围（`order`） |
| --- | --- | --- |
| `system` | 身份、安全约束、预设人设与工具指引 | `-300` 到 `299` |
| `context` | 对话状态、检索结果等动态上下文快照 | `1000` 到 `1099` |
| `input` | 包裹当前用户的输入消息（每层最多一个） | — |

## 区块装配

调用 `ctx.prompt.block()` 注册提示词区块。同一分区的区块按 `order` 从小到大排序（`order` 相同时按 `id` 字典序排列），默认按字面量处理；只有设置 `template: true` 时才解析模板变量：

```ts
import type { Context } from 'cordis'

export const name = 'workspace-prompt'
export const inject = ['prompt'] as const

export function apply(ctx: Context) {
  ctx.prompt.block({
    id: 'workspace:rules',
    zone: 'system',
    order: 210,
    content: 'Always verify file paths before editing.'
  })

  ctx.prompt.block({
    id: 'workspace:clock',
    zone: 'context',
    order: 1020,
    template: true,
    content: '当前模型：{model}，当前用户：{user_label}'
  })
}
```

- 在全局上下文调用 `ctx.prompt.block()` 对所有会话生效；在引擎等代理作用域内调用则仅对该 Agent 生效，且同 `id` 会覆盖全局区块。
- 系统区块的 `order` 必须在 `-300` 到 `299` 之间，超出范围会在注册时直接抛出错误。

## 模板变量

使用 `ctx.prompt.variable(declaration, provider)` 注册模板变量。`provider` 接收 `{ env, args, zone }` 并返回字符串或可序列化值：

```ts
ctx.prompt.variable(
  {
    name: 'user_label',
    description: '当前发言用户展示名',
    mutable: true,
    zones: ['context', 'input']
  },
  ({ env }) => env.userName ?? '匿名用户'
)
```

如果声明中包含 `args` 数组，变量将以函数调用形式 `{fn(arg)}` 暴露，且可与同名无参值变量共存。

::: warning 缓存与分区约束
- **禁止可变变量进入系统区**：`mutable: true` 的变量若出现在 `system` 分区，渲染时直接抛出 `MutableVariableError`，避免破坏模型提示词缓存。
- **禁止跨分区引用**：在未包含于 `zones` 列表的分区内引用变量，会抛出 `VariableZoneError`。
:::

## 渲染环境

需要向 `env` 补充自定义上下文供变量提供者读取时，通过 `ctx.prompt.environment()` 注册贡献者：

```ts
ctx.prompt.environment((env) => ({
  extra: { ...env.extra, workspaceMode: 'readonly' }
}))
```

多个贡献者按注册顺序合并补丁；单个贡献者抛出异常时仅记录警告，不会阻断整个环境构建。

## 注意事项

- 尽量只把不随每轮对话变化的文本放进 `system` 区；会频繁变动的实时状态（例如时间、临时状态表、检索片段）请放入 `context` 区。
- `complete: true` 会让该 `system` 区块独占系统提示词；同一有效层同时出现两个 `complete` 区块会导致渲染失败。

## 下一步

- [工具开发](./tools)
- [提示词架构](/architecture/prompts)
- [执行引擎](./engines)
