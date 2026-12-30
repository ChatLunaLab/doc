# 规则匹配 {#matching-rules}

一条[场景规则](/manual/usage/rules)的 `filter` 决定它在什么情况下生效，`values` 则指定它要修改的[设置](./routing)。

## 组合匹配条件 {#predicates}

例如，要匹配在群聊中 @ 机器人的消息，需要同时满足两个条件。

```ts twoslash
import { predicate } from '@chatluna/routing-schema'

const filter = predicate.and(predicate.group(), predicate.atMe())
```

`@chatluna/routing-schema` 中的 `predicate` 提供了一组用来组合条件的函数。上面的 `filter` 是一个普通的 JavaScript 对象，展开后是这样的。

```json
{
  "kind": "and",
  "operands": [{ "kind": "group" }, { "kind": "at-me" }]
}
```

如果群友引用机器人的消息时也应该匹配，可以把第二个条件换成 `or`。

```ts{3} twoslash
import { predicate } from '@chatluna/routing-schema'
// ---cut---
const filter = predicate.and(
  predicate.group(),
  predicate.or(predicate.atMe(), predicate.quoteMe())
)
```

外层的 `group()` 对两个分支都生效，因此私聊不会命中这条规则。`predicate.not()` 用于排除条件，`predicate.content('startsWith', '校对：')` 则按消息前缀匹配。

## 直接匹配消息 {#matching-a-message}

`ctx.chatluna.routing.matches(session, filter)` 返回当前消息是否满足指定条件。下面的监听器只记录在群聊中提及或引用机器人的消息。

```ts twoslash
import type {} from '@chatluna/chat'
import type {} from '@chatluna/routing'
import { predicate } from '@chatluna/routing-schema'
import type {} from '@cordisjs/logger'
import type { Context } from 'cordis'
const filter = predicate.and(
  predicate.group(),
  predicate.or(predicate.atMe(), predicate.quoteMe())
)
declare const ctx: Context
// ---cut---
ctx.on('chat/before-receive', session => {
  if (!ctx.chatluna.routing.matches(session, filter)) return
  ctx.std.logger.debug('Mention in %s', session.channelId)
})
```

在[处理消息](./messages#before-receive)的插件中声明 `chatluna:routing` 和 `std:logger` 依赖就能试用这个例子。要让用户自己选择条件，可以从 `@chatluna/routing-schema` 导入 `PredicateSchema`，在插件的 `Config` 中声明一个 `filter: PredicateSchema` 字段，再将 `config.filter` 传给 `matches()`。

## 自定义条件 {#custom-predicates}

`ctx.chatluna.routing.predicate()` 注册自定义匹配条件。例如，将群聊条件和周末条件组合，可以限定规则只在周末的群聊中生效。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/routing'
import { predicate } from '@chatluna/routing-schema'

export const inject = ['chatluna:routing']

export function apply(ctx: Context) {
  ctx.chatluna.routing.predicate('club-weekend', {
    evaluate() {
      const day = new Date().getDay()
      return day === 0 || day === 6
    }
  })
}

export const weekendGroup = predicate.and(
  predicate.group(),
  predicate.custom('club-weekend')
)
```

`evaluate()` 在运行 ChatLuna 的机器上执行。这里的「周末」以服务器的本地时间为准。

路由服务会在每次解析时重新判断自定义条件。`evaluate()` 需要同步返回布尔值。如果判断依赖远程数据，可以让插件提前更新数据，在这里读取最近的结果。

## 创建规则 {#creating-a-rule}

以下代码使用 `weekendGroup` 创建一条规则，覆盖[问候插件](./routing#registering-settings)的 `greeting` 字段。

```ts twoslash
import type {} from '@chatluna/routing'
import type { Context } from 'cordis'
import { predicate } from '@chatluna/routing-schema'
export const weekendGroup = predicate.and(
  predicate.group(),
  predicate.custom('club-weekend')
)
declare const ctx: Context
// ---cut---
const rule = await ctx.chatluna.routing.save({
  name: '周末的群聊',
  filter: weekendGroup,
  values: { greetings: { greeting: '周末好' } }
})
```

省略 `id` 时，每次调用 `save()` 都会创建一条规则。因此，请在用户点击「创建」时调用它。直接写进 `apply` 会导致每次重新加载插件时都多出一条规则。

如果想把刚才的问候语改成「周末愉快」，可以将返回的 `id` 和 `revision` 传给 [`patch()`](./routing#updating-a-rule)。

```ts twoslash
import type {} from '@chatluna/routing'
import type { RoutingRule } from '@chatluna/routing-schema'
import type { Context } from 'cordis'
declare const rule: RoutingRule
declare const ctx: Context
// ---cut---
await ctx.chatluna.routing.patch(rule.id, 'greetings', {
  greeting: '周末愉快'
}, { revision: rule.revision })
```

路由服务会把规则写入实例配置。单独加载路由服务时，如果缺少配置服务或对应的加载器条目，修改只保存在内存中。

## 解析结果 {#explaining-a-match}

`ctx.chatluna.routing.explain()` 返回匹配的规则和各字段的来源。将上述规则的 `filter` 改为 `predicate.and(predicate.group(), predicate.atMe())` 后，可以用两条模拟输入验证匹配范围。

```ts twoslash
import type {} from '@chatluna/routing'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const message = {
  platform: 'qq',
  selfId: 'bot-1',
  channelId: 'club',
  isDirect: false
}

const ordinary = ctx.chatluna.routing.explain(message)
const mentioned = ctx.chatluna.routing.explain({ ...message, isAtMe: true })

console.log(ordinary.matched.map(rule => rule.id))
console.log(mentioned.matched.map(rule => rule.id))
```

在 `mentioned.matched` 中应该能找到刚创建的规则，而 `ordinary.matched` 中没有它。要追踪某个字段的值来自哪条规则，可以查看 `sources`。如果规则匹配了，设置却没生效，可以查看 `suppressed` 中有没有对应的锁定记录。
