# 控制台客户端 {#webui-client}

:::info 参考
除另有说明外，本页的函数由 [`@chatluna/ui-client/client`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ui/client/client/index.ts) 导出。以 `use` 开头的函数是 React Hook，需要在组件或自定义 Hook 的顶层调用。

- [指南 · 共享状态](/guide/extend/webui-data)
- [控制台服务](./webui)
- [客户端插槽](./slots)
- [网页聊天客户端](./chat-ui)
:::

## useLive() {#use-live}

订阅服务端通过 [`state()`](./webui#state) 注册的状态。收到新快照时，组件会重新渲染。

**类型**

```ts twoslash
import type { States } from '@chatluna/ui-client/client'
declare namespace WebuiClient {
// ---cut---
function useLive<K extends keyof States>(
  key: K,
  params?: object,
  enabled?: boolean
): LiveSnapshot<States[K]>

interface LiveSnapshot<T> {
  data: T | undefined
  status: 'loading' | 'ready' | 'missing' | 'error' | 'offline'
  error?: string
  delta?: true
}
// ---cut-after---
}
```

**详细信息**

`key` 决定 `data` 的类型。同一页面上，状态名和序列化后的参数都相同的组件会共用一个订阅。`enabled` 默认为 `true`。传入 `false` 时，当前组件暂停订阅，得到 `status` 为 `'loading'`、`data` 为 `undefined` 的快照。

- `loading` 表示正在等待首次结果。
- `ready` 表示已收到数据。如果服务端提供了 [`diff`](./webui#state)，`delta: true` 表示这次的 `data` 是相对于上次结果的增量。组件需要按该状态约定的格式合并它。
- `missing` 表示服务端没有注册这个状态，或提供该状态的插件已卸载。
- `error` 表示参数校验或读取失败。`error` 中包含错误信息，`data` 可能仍保留上一次的值。
- `offline` 表示连接已断开。

**示例**

在[按房间订阅](/guide/extend/webui-data#subscription-parameters)的例子中，可以等用户选中房间后再开始订阅。

```tsx twoslash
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
declare const room: string
// ---cut---
const status = useLive('observatory.status', { room }, Boolean(room))
```

## subscribeLive() {#subscribe-live}

在 React 组件外订阅状态，返回取消订阅的函数。

**类型**

```ts twoslash
import type { LiveSnapshot, LiveSubscribeOptions, States } from '@chatluna/ui-client/client'
declare namespace WebuiClient {
// ---cut---
function subscribeLive<K extends keyof States>(
  key: K,
  params: object | undefined,
  listener: (snapshot: LiveSnapshot<States[K]>) => void,
  options?: LiveSubscribeOptions<States[K]>
): () => void
// ---cut-after---
}
```

对于数组状态，默认情况下，客户端收到 [`append()`](./webui#append) 追加的条目时会合并数组，再通知 `listener`。合并后的数组最多保留最近 5000 项。

如果你已经在组件外维护了一份列表，可以提供 `options.onAppend(items)` 单独处理每一批追加项。初次订阅和重新同步时，仍要在 `listener` 中处理完整快照。

## useAction() {#use-action}

将[服务端操作](./webui#action)绑定到组件。返回一个可调用的函数，同时提供本次请求的状态。

```tsx twoslash
import { useAction } from '@chatluna/ui-client/client'
import type {} from '@chatluna/ui-client/client'

declare module '@chatluna/ui-client/client' {
  interface States {
    'observatory.status': { open: boolean }
  }
  interface Actions {
    'observatory.setOpen'(input: { open: boolean }): void
  }
}
function OpenButton() {
// ---cut---
const setOpen = useAction('observatory.setOpen')

return <button
  disabled={setOpen.pending || setOpen.offline}
  onClick={() => setOpen({ open: true })}
>
  开放观测室
</button>
// ---cut-after---
}
```

- `pending` 表示请求正在进行，`variables` 是传给操作的参数。
- `offline` 表示连接已断开，`offlineHint` 提供对应的提示文字。
- `data` 是最近一次成功调用的结果。发起请求时会清空之前的结果。`reset()` 可以重置组件中的请求状态。

第二个参数接受 `onSuccess(data, input)` 和 `onError(error, input)`。调用失败时，默认显示一条错误提示。如果提供了 `onError`，则由它处理错误。两种情况下，返回的 Promise 都会兑现为 `undefined`。

## callAction() {#call-action}

直接调用服务端操作。可以在普通的异步函数中使用，调用失败时返回的 Promise 会被拒绝。

```ts twoslash
import { callAction } from '@chatluna/ui-client/client'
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
await callAction('observatory.setOpen', { open: true })
```

第三个参数接受 `{ signal }`，用于取消请求。若浏览器未收到响应且 `fetch` 抛出 `TypeError`，客户端会等待 1 秒，使用相同的[幂等键](/architecture/server#idempotency)重试一次。请求已取消、登录凭据已变更或服务端已返回错误时，客户端会结束本次调用。

## useConnection() {#use-connection}

返回实时连接的状态。`state` 可以是 `'connecting'`、`'connected'` 或 `'offline'`。断开时，`retryAt` 表示计划重试的时间，`networkOffline` 表示浏览器报告网络不可用，`gaveUp` 表示已停止自动重连。可以调用 `reconnectNow()` 立即尝试重连。

## usePreference() {#use-preference}

读取保存在实例中的界面偏好，返回当前值和修改它的函数。

```ts twoslash
import { usePreference } from '@chatluna/ui-client/client'
// ---cut---
const [compact, setCompact] = usePreference(
  'observatory.compact',
  value => value === true
)
```

第二个参数接收原始值。首次读取时它可能是 `undefined`，因此上例中 `compact` 的默认值为 `false`。调用 `setCompact(undefined)` 可以删除这项偏好。

偏好保存在服务端的 `webui/preferences.json` 中，同一实例的多个窗口会共享这些设置。每个值序列化为 JSON 后最多为 64 KiB。

## 页面辅助函数 {#page-helpers}

- `useRouteAvailable(path)` 在指定路径的页面已注册时返回 `true`。可以用它决定是否显示指向可选插件的链接。
- `useDebounced(value, delay)` 在值停止变化 `delay` 毫秒后返回新值，适用于搜索框。
- `usePointerResize({ initial, onChange, direction })` 返回 `resizing` 和 `startResize`。将 `startResize` 传给拖动区域的 `onPointerDown`，拖动时 `onChange` 会收到新的宽度。`direction` 默认为 `1`，从左侧调整宽度时可设为 `-1`。
- `fileRefUrl(ref)` 将 `storage://` 引用转换成 `/files/` 地址，将其他自定义引用转换成 [`/api/files/ref`](./http-plugins#files) 地址。对于普通的 HTTP 地址或本地路径，返回 `undefined`。

## 图标 {#icons}

`useIcons()` 订阅图标加载状态。图标加载完成或自定义图标发生变化时，使用这个 Hook 的组件会重新渲染。`resolveIcon()` 返回对应的组件，图标尚未加载或名称无法识别时返回 `undefined`。

```ts twoslash
import type { IconComponent, IconSpec } from '@chatluna/ui-client/client'
declare namespace WebuiClient {
// ---cut---
function useIcons(): boolean
function resolveIcon(icon: IconSpec | undefined): IconComponent | undefined
function registerIcon(name: string, component: IconComponent): () => void
// ---cut-after---
}
```

`IconSpec` 可以是图标名或 React 组件。按名称查找时，优先使用通过 `registerIcon()` 注册的组件，然后查找内置图标。传入内置列表以外的图标名时，客户端会按需加载完整的 Tabler 图标库。注册函数返回的清理函数可以交给 `ctx.effect()`。

**参考** [文件操作菜单](/guide/extend/slots#file-actions) · [图标注册表](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ui/client/client/components/icon.tsx)

## CodeBlock {#code-block}

从 `@chatluna/ui-code` 导入 `CodeBlock` 可以在页面中显示代码。例如，`<CodeBlock code={source} lang="ts" />` 会把 `source` 作为 TypeScript 代码高亮。省略 `lang` 时，组件会尝试识别 XML 和 JSON，其他内容按纯文本显示。

代码超过 50,000 个字符或 1,000 行时，组件会直接显示原文。插件可以用 [`exceedsHighlightLimit(code)`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/ui/code/src/code-block.tsx) 判断是否超过限制。两个上限分别由 `MAX_HIGHLIGHT_CHARS` 和 `MAX_HIGHLIGHT_LINES` 导出。

## 格式化 {#formatting}

以下函数都返回字符串。缺少数值或数值无效时返回 `'—'`。

- `formatClock(time, { seconds: false })` 按本地时区显示时、分。省略选项时还会显示秒。`time` 是毫秒时间戳。
- `formatTime(time)` 使用浏览器的地区格式显示月、日、时、分。
- `formatTokens(1500)` 返回 `'1.5k'`，`formatTokens(1500000)` 返回 `'1.5M'`。
- `formatCost(250000)` 返回 `'$0.25'`。输入的单位为百万分之一美元。传入 `{ code: 'CNY', rate: 7 }` 时，按给定的正汇率换算为人民币。
