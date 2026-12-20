# 交互服务 {#interaction}

:::info 参考
`ctx.chatluna_interaction` 由 [`@chatluna/interaction`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/interaction/core/src/index.ts) 提供。

- [插件接口](./http-plugins)
:::

交互服务将问题发往目标路由，通过请求 ID 关联回答和组件操作。

## ctx.chatluna_interaction.ask() {#ask}

发起交互并等待回答。`route` 可使用路由对象或字符串标识，`spec` 描述问题。

**类型**

```ts
ask(
  route: ConversationRoute | string,
  spec: AskSpec,
  options?: AskOptions
): Promise<AskAnswer>
```

## ctx.chatluna_interaction.pendingList() {#pending-list}

列出待处理的交互请求。可以按路由键、请求 ID 或主体筛选。

**类型**

```ts
pendingList(filter?: {
  routeKey?: string
  id?: string
  principal?: string
}): PendingInteractionView[]
```

**示例**

```ts
const pending = ctx.chatluna_interaction.pendingList({ routeKey })
```

## ctx.chatluna_interaction.respond() {#respond}

提交回答。可用 `filter` 验证回答与待处理请求的对应关系。布尔返回值表示是否接受该回答。

**类型**

```ts
respond(answer: AskAnswer, filter?: AnswerFilter): Promise<boolean>
```

## ctx.chatluna_interaction.register() {#register}

`register()` 注册渲染器。`act()` 将指定组件的动作及其负载交给相应的处理器。

**类型**

```ts
register(key: string, renderer: InteractionRenderer): Disposable
act(
  id: string,
  action: string,
  payload?: Record<string, unknown>,
  filter?: AnswerFilter
): Promise<WidgetActionResult>
```
