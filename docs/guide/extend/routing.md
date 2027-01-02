# 路由命名空间 {#routing-namespaces}

**路由命名空间** (Namespace) 定义一组可以按会话配置的字段。插件通过 `ctx.chatluna.routing.define()` 注册命名空间，再通过 `ctx.chatluna.routing.get()` 读取当前会话的生效值。

例如，[第一个插件](../develop/first-plugin#adding-configuration)从 `config.greeting` 读取固定的问候语。要允许不同群聊使用各自的问候语，可以将这个字段移到 `greetings` 命名空间中。

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@chatluna/routing'
import type { Session } from '@satorijs/core'
import type { Context } from 'cordis'
declare const session: Session
declare module '@chatluna/routing' {
  interface RuleValueMap {
    greetings: { greeting: string; punctuation: '！' | '。' }
  }
}
declare const ctx: Context
// ---cut---
const { greeting } = ctx.chatluna.routing.get(session, 'greetings')
//      ^?
```

每条[场景规则](/manual/usage/rules)都可以覆盖 `greetings` 中的部分字段。路由服务负责选择匹配的规则并合并配置。

## 注册命名空间 {#registering-settings}

以下代码替换问候插件的入口。将 `@chatluna/routing` 添加到开发依赖中，并在 `inject` 中声明插件所需的 `chatluna:routing` 和 `koishi` 服务。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from 'koishi'
import type {} from '@chatluna/routing'
import { Schema, type InferOutput } from '@chatluna/schema'

export const Greetings = Schema.object({
  greeting: Schema.string().default('你好').label('问候语'),
  punctuation: Schema.enum(['！', '。']).default('！').label('句末标点')
}).label({ zh: '问候', en: 'Greetings' })

declare module '@chatluna/routing' {
  interface RuleValueMap {
    greetings: InferOutput<typeof Greetings>
  }
}

export const name = 'hello'
export const inject = ['chatluna:routing', 'koishi']

export function apply(ctx: Context) {
  ctx.chatluna.routing.define('greetings', {
    schema: Greetings,
    ui: { tab: 'rules.plugins', order: 30 },
    applies: 'live'
  })

  ctx.command('hello [target:string]').action(({ session }, target = '世界') => {
    if (!session) return
    const { greeting, punctuation } = ctx.chatluna.routing.get(session, 'greetings')
    return greeting + '，' + target + punctuation
  })
}
```

加载插件后，在「配置 → 对话设置 → 插件」中选择一个群聊，将「问候语」改为「晚上好」并保存。在该群发送 `/hello 小明`，插件会回复「晚上好，小明！」。

`ctx.chatluna.routing.define()` 注册了 `greetings`。它的第二个参数中，`schema` 指定了这组设置的[构型](../plugin/schema)，`ui` 指定了[表单显示的位置](./routing-views)，`applies` 则告诉控制台这些设置何时生效。

通过模块增强扩展 `RuleValueMap` 后，TypeScript 可以根据 `Greetings` 推断 `ctx.chatluna.routing.get(session, 'greetings')` 的返回类型。

## 配置继承 {#reading-settings}

在全局规则中将「句末标点」改为句号，再次执行同一条指令，回复变为「晚上好，小明。」。群聊规则只覆盖了 `greeting`，因此标点仍然继承全局值。

默认的 `merge: 'deep'` 会递归合并对象，数组则整体替换。对于必须成组使用的字段，可以指定 `merge: 'replace'`，让后一条匹配的规则替换整个命名空间的值。

在编辑器中，清除字段会恢复继承。如果一个字段允许用空字符串覆盖上层的值，请在构型里显式声明 `Schema.string().min(0)`。此时保存 `''` 会保留空字符串。使用 `merge: 'replace'` 的命名空间也可以保存空对象 `{}`。

`ctx.chatluna.routing.get()` 返回合并后的只读结果，缺少的字段由构型补上默认值。示例在每次执行指令时读取配置，因此使用 `applies: 'live'`。只在会话创建时读取配置的插件应使用 `applies: 'session'`。

## 更新规则 {#updating-a-rule}

`ctx.chatluna.routing.patch()` 只修改指定规则中列出的字段。将字段设为 `undefined` 可以移除当前规则的覆盖值，恢复继承。

例如，以下函数移除当前规则的问候语，保留该规则中单独指定的句末标点。

```ts twoslash
import type {} from '@chatluna/routing'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
async function resetGreeting(ruleId: string, revision: number) {
  await ctx.chatluna.routing.patch(ruleId, 'greetings', {
    greeting: undefined
  }, { revision })
}
```

在 `apply` 中定义该函数。`ruleId` 是目标规则的 ID，`revision` 是开始编辑时通过 `ctx.chatluna.routing.rule(ruleId)` 取得的版本号。

如果这期间有人保存过同一条规则，旧版本的提交就会得到 `CONFLICT`。这时可以重新读取规则，让用户确认要保留哪些改动。要创建一条新规则，请使用 [`ctx.chatluna.routing.save()`](./predicates#creating-a-rule)。

在设置页中，可以先用 [`preview()`](/api/routing#preview) 计算草稿的生效值。如果要根据最新的规则内容决定写入哪些字段，可以用 [`edit()`](/api/routing#edit) 将读取和保存放在同一个写入队列中。

## 配置视图 {#placement}

默认情况下，控制台依据 `schema` 生成表单。通过[路由配置视图](./routing-views)可以注册标签页、拆分字段或生成独立页面。需要自定义交互时，可以在客户端[嵌入会话表单](./routing-webui#plugin-tab)。

## 字段迁移 {#migrations}

字段重命名时，可以提高命名空间的 `version`，并提供相应的迁移函数。下例将版本从默认的 `1` 提升到 `2`，把已有规则中的 `text` 迁移到 `greeting`。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/routing'
import { Schema } from '@chatluna/schema'
const Greetings = Schema.object({
  greeting: Schema.string().default('你好'),
  punctuation: Schema.enum(['！', '。']).default('！')
})
declare const ctx: Context
// ---cut---
ctx.chatluna.routing.define('greetings', {
  schema: Greetings,
  version: 2,
  migrate: {
    2(rule) {
      const value = rule.values['greetings']
      if (!value || typeof value !== 'object' || Array.isArray(value)) return
      if (typeof value['text'] === 'string') {
        value['greeting'] ??= value['text']
        delete value['text']
      }
      rule.locked = rule.locked.map((key) =>
        key === 'greetings.text' ? 'greetings.greeting' : key
      )
    }
  }
})
```

迁移函数会逐条收到规则的副本。这里保留了已经设置的新值，也更新了原来锁定的字段路径。用户从版本 1 直接升级到版本 3 时，路由服务会按顺序调用 `migrate[2]` 和 `migrate[3]`，再根据新构型检查结果。
