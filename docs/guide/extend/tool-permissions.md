# 工具权限 {#tool-permissions}

ChatLuna 可以为每个工具分别设置权限。例如，允许所有成员使用[查词工具](./tools)，只允许管理员修改词条。

## 默认权限 {#defaults}

`lookup_word` 声明了 `traits: { effect: 'read' }`。省略 `permission` 时，ChatLuna 会用 `tool:lookup_word` 作为权限名。你可以在「能力 → [权限](/manual/usage/permissions)」中搜索这个名字。

对于这种默认权限，只读工具的默认放行等级为 1，其他工具为 2。如果有多份同名工具定义，只有它们都声明为只读，默认等级才是 1。实际能否执行还要结合当前用户、权限规则和[工具使用规则](/manual/usage/tools#tool-policy)来判断。

## 按参数区分操作 {#permission-target}

如果词典分为草稿和已发布两个版本，编辑可能希望在修改已发布的词条之前先确认一次。可以在写入工具的定义中根据参数提供权限目标。

```ts
import { Schema, type InferOutput } from '@chatluna/schema'
import { defineTool } from '@chatluna/tool'

const EditArgs = Schema.args({
  edition: Schema.enum(['draft', 'published']),
  word: Schema.string().min(1),
  meaning: Schema.string().min(1)
})

const edit = defineTool<InferOutput<typeof EditArgs>>({
  name: 'edit_word',
  description: 'Update one entry in the club dictionary.',
  args: EditArgs,
  traits: { effect: 'write' },
  permission: ({ edition, word }) => ({
    target: { edition, word }
  }),
  async run({ edition, word, meaning }) {
    await saveEntry(edition, word, meaning)
    return { edition, word }
  }
})
```

`saveEntry()` 的实现见[写入词条](./storage#upsert)。把上面的 `EditArgs` 和 `edit` 放在同一个 `apply` 中，接着调用 `ctx.tools.define(edit)` 注册工具。

`permission` 回调会收到校验过的参数。例如，把「朔」的修改保存到草稿时，权限名为 `tool:edit_word`，匹配目标为 `{ edition: 'draft', word: '朔' }`。我们只关心修改哪个版本的哪个词条，因此省略了释义 `meaning`。

## 在执行前请求确认 {#review}

其他插件也可以通过 `chatluna/tool-before` 事件读到刚刚生成的权限目标。例如，下面的插件只在修改已发布的词条时请求确认。

```ts [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/tool'

export function apply(ctx: Context) {
  ctx.on('chatluna/tool-before', ({ call }) => {
    if (call.tool.name !== 'edit_word') return
    if (call.permission.target?.['edition'] === 'published') {
      call.review('这次修改会影响所有读者。')
    }
  })
}
```

`review()` 会把默认放行改为请求审核，已有明确规则时仍然按规则处理。`ask()` 要求为这次调用请求确认，明确拒绝的规则仍然有效。要直接阻止调用，监听器可以返回 `{ block: '词典维护中' }`。关于请求会送到哪里，请参阅[审批](/manual/usage/approvals)。

## 工具可用性 {#availability}

如果词典还在加载，查词请求即使获得授权也执行不了。可以给工具提供一个可用性判断，在加载完成前返回原因。

```ts
ctx.tools.available({
  tools: ['lookup_word'],
  when: () => dictionary.size ? undefined : '词典尚未载入'
})
```

`when` 返回 `undefined` 表示这条规则没有发现问题。它还可以接收当前代理和模型能力两个参数，例如通过 `caps?.image === false` 判断模型明确不支持图片的情况。能力信息留空时表示未知。

如果只想给一个引擎提供部分工具，可以在引擎的作用域中使用 `ctx.tools.filter({ exclude: ['edit_word'] })`。过滤会影响可用的工具集合。涉及数据访问的限制仍然应当由权限规则和工具本身执行。
