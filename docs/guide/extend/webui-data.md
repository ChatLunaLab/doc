# 共享状态 {#states-and-actions}

React 的 `useState()` 只保存当前组件实例的状态。若在两个窗口中打开[观测室页面](./webui)，两个开关会各自维护一份状态。

要让两个窗口看到同一个值，可以把它保存在插件的服务端。浏览器订阅这个值的变化，用户点击按钮时再向服务端发起一次操作。

## 共享类型 {#contracts}

在 `src/types.ts` 中声明浏览器能订阅的状态 (State) 和发起的操作 (Action)。两个接口都通过[模块增强](../plugin/service#providing-a-service)来扩展。

```ts [src/types.ts]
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

## 服务端注册 {#server}

用下面的代码替换服务端入口。这里要用到 `@chatluna/schema`、`@chatluna/ui-server` 和权限服务。`requireActionLevel` 会在运行时调用，因此将 `@chatluna/ui-server` 声明为运行时依赖。

```ts [src/index.ts]
import type { Context } from 'cordis'
import { Schema } from '@chatluna/schema'
import { requireActionLevel } from '@chatluna/ui-server'
import type {} from './types.js'

export const inject = ['chatluna_webui', 'permissions']

export function apply(ctx: Context) {
  const ui = ctx.chatluna_webui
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

```tsx [client/page.tsx]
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

把 `@chatluna/ui-kit` 加入客户端依赖，重新构建后，以权限等级至少为 4 的账号打开两个窗口。在其中一个窗口点击「开放观测室」，另一个窗口也会显示「开放中」。

试着刷新网页，观测室依然开放。再重新加载插件，观测室就关闭了。这是因为 `open` 声明在服务端的 `apply` 中，每次加载插件时都会初始化为 `false`。如果想在重启后保留这个值，可以将它存入[数据库](./storage)。

### 通过事件刷新状态 {#refresh-on}

当 WebUI 和聊天指令都能修改同一份状态时，可以定义一个 [`observatory/changed` 事件](../plugin/events#custom-events)，在每次写入后触发。为 `state()` 指定 `refreshOn: ['observatory/changed']` 后，服务端会在收到事件时刷新订阅。

上例中的开放状态是所有人共享的。如果 `get` 返回的是当前登录者的个人数据，需要设置 `principalScoped: true`，让不同身份的订阅分开，并按服务端取得的身份读取数据。
