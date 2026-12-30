# 控制台事件 {#webui-events}

:::info 参考
这些事件在服务端的 Cordis 上下文中分发。客户端可以通过订阅状态接收更新。

- [指南 · 通过事件刷新状态](/guide/extend/webui-data#refresh-on)
- [控制台服务](./webui)
- [控制台客户端](./webui-client)
- [事件分发](./events)
:::

对于只通知数据发生变化的事件，可以把事件名传给 [`state()`](./webui#state) 的 `refreshOn`。需要根据参数判断哪些会话受影响时，在监听器中调用 [`refresh()`](./webui#refresh)。

## 设置表单 {#forms}

### schemas/changed {#schemas-changed}

注册、撤销或主动刷新[动态构型](./ui-schema)时触发。`names` 包含受影响的构型名。设置区块发生变化时，其中包含 `section:settings`。

```ts twoslash
interface Events {
// ---cut---
'schemas/changed'(names: string[]): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/ui-schema-registry`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/ui/schema-registry/src/index.ts)

### chatluna/after-panel-tabs-changed {#chatluna-after-panel-tabs-changed}

[设置面板](./ui-schema#register-tab)注册或移除标签页后触发。`id` 是发生变化的标签页标识。

```ts twoslash
interface Events {
// ---cut---
'chatluna/after-panel-tabs-changed'(id: string): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/ui-panel-registry`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/ui/ui-panel-registry/src/index.ts)

### chatluna/setup-change {#chatluna-setup-change}

引导设置发生变化后触发，例如生成绑定码、完成账号关联或更换所有者。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/engine'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('chatluna/setup-change', listener)
```

**分发方式**　`emit`　[`@chatluna/engine`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/engine/core/src/setup.ts)

## 通知 {#notices}

### notice/changed {#notice-changed}

添加[通知](./webui#notifications)、标记已读、移除通知或清空列表后触发。调用方可以重新读取 `notices` 状态。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/notify'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('notice/changed', listener)
```

**分发方式**　`emit`　[`@chatluna/notify`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/notify/core/src/service.ts)

## 网页聊天 {#chat}

### chat/widget-present {#chat-widget-present}

组件文档保存后触发。`widgetId` 可用于[读取组件](./http-plugins#widgets)。`title` 和 `height` 用于展示卡片，`interactive` 表示是否允许交互。

```ts twoslash
import type { WidgetChannelPresentation } from '@chatluna/interaction-web'
interface Events {
// ---cut---
'chat/widget-present'(presentation: WidgetChannelPresentation): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/widgets`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/chat/widgets/src/index.ts)

### chatluna/creator-change {#chatluna-creator-change}

会话切换本地插件创建模式时触发。`active` 为 `true` 表示进入，`false` 表示退出。模式变化也会写入会话日志中的 `creator/mode` 标记。

```ts twoslash
interface Events {
// ---cut---
'chatluna/creator-change'(payload: { sessionId: string; active: boolean }): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/runtime-dynamic`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/runtime/runtime-dynamic/src/creator.ts)

## 用量统计 {#usage}

### usage/running {#usage-running}

用量页面跟踪的模型调用开始或结束时触发。`usage.running` 返回仍在进行的调用，已完成的用量记录见 [`usage/recorded`](./plugin-events#usage-recorded)。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/usage-webui'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('usage/running', listener)
```

**分发方式**　`emit`　[`@chatluna/usage-webui`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/trace/usage-webui/src/index.ts)

### chatluna/telemetry-change {#chatluna-telemetry-change}

匿名统计的开关、待发送数据或最近发送时间发生变化后触发。插件是否实际发送还受[环境变量](./environment#telemetry)影响。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/telemetry'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('chatluna/telemetry-change', listener)
```

**分发方式**　`emit`　[`@chatluna/telemetry`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/telemetry/telemetry/src/service.ts)
