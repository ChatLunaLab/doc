# 共享状态 {#states-and-actions}

在[上一节](./webui)中，我们给控制台添加了一个观测室页面。现在，我们希望管理员能在页面上开放或关闭观测室。

如果用 React 的 `useState()` 保存开放状态，在一个窗口中点击「开放观测室」，另一个窗口仍会显示「已关闭」。这是因为两个窗口各自创建了一个组件实例。

我们可以把这个值移到服务端，让两个窗口订阅同一份状态。用户点击按钮时，浏览器向服务端发起一次操作，服务端再将新的状态发送给所有订阅者。

## 共享类型 {#contracts}

在 `src/types.ts` 中声明浏览器能订阅的状态 (State) 和发起的操作 (Action)。两个接口都通过[模块增强](../plugin/service#providing-a-service)来扩展。

```ts twoslash [src/types.ts]
import type {} from '@chatluna/ui-client/client'

declare module '@chatluna/ui-client/client' {
  interface States {
    'observatory.status': { open: boolean }
  }
  interface Actions {
    'observatory.setOpen'(input: { open: boolean }): void
  }
}
```

这样，给 `observatory.setOpen` 传入 `{ open: 'yes' }` 时，编辑器就能指出这里需要一个布尔值。浏览器发来的请求仍然需要在服务器上校验。

### 复用内置接口的类型 {#wire-types}

调用已有的 HTTP 接口时，可以从相应包的 `./wire` 子路径导入前后端共用的类型。例如，搜索结果可能匹配会话标题，也可能匹配其中一条消息。我们可以在匹配消息时显示这一段文字。

```ts twoslash
import type { WebSessionSearchHit } from '@chatluna/chat-web/wire'

function describeHit(hit: WebSessionSearchHit) {
  return hit.matchKind === 'message' ? hit.snippet ?? hit.title : hit.title
}
```

同一个入口还导出了发送消息的回执类型 `SubmitWebMessageReceipt`。显示工具执行进度时，可以从 `@chatluna/agent/wire` 导入 `ToolUpdatePayload`。这些类型可以直接在客户端引用。

## 服务端注册 {#server}

和[问候插件](../develop/first-plugin#dependencies)一样，我们用 `@chatluna/schema` 校验输入。页面上还会用到 `@chatluna/ui-kit` 提供的按钮。在项目根目录中安装这两个包。

```sh
yarn workspace chatluna-plugin-observatory add @chatluna/schema@alpha
yarn workspace chatluna-plugin-observatory add -D @chatluna/ui-kit@alpha
```

用下面的代码替换服务端入口。这里我们用 [`requireActionLevel()`](/api/webui#require-action-level) 将修改开放状态的权限限定为 4 级及以上。

```ts twoslash [src/index.ts]
// @filename: types.ts
import type {} from '@chatluna/ui-client/client'

declare module '@chatluna/ui-client/client' {
  interface States {
    'observatory.status': { open: boolean }
  }
  interface Actions {
    'observatory.setOpen'(input: { open: boolean }): void
  }
}
// @filename: index.ts
// ---cut---
import type { Context } from 'cordis'
import { Schema } from '@chatluna/schema'
import { requireActionLevel } from '@chatluna/ui-server'
import type {} from './types.js'

export const name = 'observatory'
export const inject = ['chatluna:webui', 'permissions']

export function apply(ctx: Context) {
  const ui = ctx.chatluna.webui
  ui.addEntry({
    baseUrl: import.meta.url,
    source: '../client/index.ts',
    bundle: '../dist/client.js'
  })

  let open = false
  ui.state('observatory.status', {
    get: () => ({ open })
  })

  ui.action('observatory.setOpen', {
    input: Schema.object({ open: Schema.boolean().required() })
  }, async (input, action) => {
    await requireActionLevel(ctx, action, 4)
    open = input.open
    ui.refresh('observatory.status')
  })
}
```

第一次订阅时，`get()` 返回 `{ open: false }`。操作执行后，`refresh()` 会让服务端重新读取状态，向订阅者发送更新。几个紧挨着的刷新请求可能合并为一次，默认等待窗口为 100 毫秒。

`observatory.setOpen` 接收目标状态，因此该操作是幂等的。两位管理员同时提交 `{ open: true }` 时，执行两次的结果仍是 `true`。如果每次请求都执行 `open = !open`，第二次请求就会撤销第一次的修改。

## 订阅状态 {#use-live}

给[语言文件](./webui#client)加上三个键。

::: code-group

```yaml [client/locales/zh.yml]
unavailable: 暂时无法读取观测室状态
start: 开放观测室
stop: 关闭观测室
```

```yaml [client/locales/en.yml]
unavailable: Observatory status unavailable
start: Open observatory
stop: Close observatory
```

:::

```tsx twoslash [client/page.tsx]
// @filename: src/types.ts
import type {} from '@chatluna/ui-client/client'

declare module '@chatluna/ui-client/client' {
  interface States {
    'observatory.status': { open: boolean }
  }
  interface Actions {
    'observatory.setOpen'(input: { open: boolean }): void
  }
}
// @filename: client/page.tsx
// ---cut---
import { useAction, useLive, useTranslate } from '@chatluna/ui-client/client'
import { Button } from '@chatluna/ui-kit'
import type {} from '../src/types'

export function ObservatoryPage() {
  const t = useTranslate('observatory')
  const status = useLive('observatory.status')
  const setOpen = useAction('observatory.setOpen')
  if (status.status === 'loading') return null
  if (!status.data || status.status !== 'ready') return <p>{t('unavailable')}</p>

  const { open } = status.data
//        ^?
  return <main className="space-y-4 p-(--page-gutter)">
    <h1>{t('title')}</h1>
    <p>{t(open ? 'open' : 'closed')}</p>
    <Button disabled={setOpen.pending || setOpen.offline}
      onClick={() => setOpen({ open: !open })}>
      {t(open ? 'stop' : 'start')}
    </Button>
  </main>
}
```

`useLive()` 返回当前订阅的快照。`useAction()` 返回一个可调用的函数。操作还在进行时，`setOpen.pending` 为 `true`，此时按钮会暂时禁用。

[重新构建并启动实例](./webui#running-the-plugin)，以权限等级至少为 4 的账号打开两个窗口。在其中一个窗口点击「开放观测室」，另一个窗口也会显示「开放中」。

试着刷新网页，观测室依然开放。再重新加载插件，观测室就关闭了。这是因为 `open` 声明在服务端的 `apply` 中，每次加载插件时都会初始化为 `false`。如果想在重启后保留这个值，可以将它存入[数据库](./storage)。

### 通过事件刷新状态 {#refresh-on}

当 WebUI 和聊天指令都能修改同一份状态时，可以定义一个 [`observatory/changed` 事件](../plugin/events#custom-events)，在每次写入后触发。为 `state()` 指定 `refreshOn: ['observatory/changed']` 后，服务端会在收到事件时刷新订阅。

### 按参数订阅 {#subscription-parameters}

假设现在有了两间观测室。我们可以把房间编号作为第二个参数传给 `useLive()`。

```ts twoslash
import { useLive } from '@chatluna/ui-client/client'
import type {} from '@chatluna/ui-client/client'

declare module '@chatluna/ui-client/client' {
  interface States {
    'observatory.status': { open: boolean }
  }
  interface Actions {
    'observatory.setOpen'(input: { open: boolean }): void
  }
}
// ---cut---
const status = useLive('observatory.status', { room: 'east' })
```

相应地，把服务端的 `open` 换成一组按编号保存的状态，并用 `params` 声明订阅参数。

```ts twoslash
import { Schema } from '@chatluna/schema'
import type {} from '@chatluna/ui-server'
import type { Context } from 'cordis'
import type {} from '@chatluna/ui-client/client'

declare module '@chatluna/ui-client/client' {
  interface States {
    'observatory.status': { open: boolean }
  }
  interface Actions {
    'observatory.setOpen'(input: { open: boolean }): void
  }
}
declare const ui: Context['chatluna:webui']
// ---cut---
const rooms = new Map<string, boolean>()

ui.state('observatory.status', {
  params: Schema.object({ room: Schema.string().required() }),
  get: ({ room }: { room: string }) => ({ open: rooms.get(room) ?? false })
})
```

这样，订阅 `east` 和 `west` 的窗口就可以分别显示各自的开放状态。记得给 `observatory.setOpen` 的共享类型、输入构型和按钮传入的参数也加上 `room`。写入 `rooms` 后，可以只刷新对应房间的订阅。

```ts twoslash
import type {} from '@chatluna/ui-server'
import type { Context } from 'cordis'
import type {} from '@chatluna/ui-client/client'

declare module '@chatluna/ui-client/client' {
  interface States {
    'observatory.status': { open: boolean }
  }
  interface Actions {
    'observatory.setOpen'(input: { open: boolean }): void
  }
}
declare const ui: Context['chatluna:webui']
declare const rooms: Map<string, boolean>
declare const input: { room: string; open: boolean }
// ---cut---
rooms.set(input.room, input.open)
ui.refresh('observatory.status', params =>
  typeof params === 'object' && params !== null &&
  'room' in params && params.room === input.room
)
```

如果不同用户订阅同一个房间时看到的内容也不同，请在 [`state()`](/api/webui#state) 中设置 `principalScoped: true`。服务端会为不同身份分别调用 `get(params, context)`，这时可以通过 `context.user` 取得当前订阅者的标识。

**参考** [客户端 API](/api/webui-client) · [WebUI 状态同步](/architecture/webui)
