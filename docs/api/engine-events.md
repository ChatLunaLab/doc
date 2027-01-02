# 引擎事件 {#engine-events}

:::info 参考
[`@chatluna/engine`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/engine/core/src/types.ts) 在引擎注册、挂载以及处理回合时派发以下事件。监听器通过 Cordis 上下文注册。

- [Cordis 事件分发](https://cordis.dev/reference/cordis/cordis/events)
- [指南 · 执行引擎](/guide/extend/engines)
- [执行引擎](./engines)
- [代理事件](./agent-events)
:::

一个引擎可以挂载到多个 Agent 上。例如，两个会话都使用 `agent` 引擎，每个会话都会收到各自的挂载事件。要观察可供选择的引擎列表，可以监听 [`chatluna/engines-change`](#chatluna-engines-change)。

## 引擎注册 {#registration}

### chatluna/engines-change {#chatluna-engines-change}

注册或移除引擎及其扩展时触发。监听器可以调用 [`ctx.engines.enabled()`](./engines#list) 重新读取可用引擎。路由服务也会据此[清除缓存](./routing#invalidate)。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/engine'
declare function listener(): void
declare const ctx: Context
// ---cut---
ctx.on('chatluna/engines-change', listener)
```

**分发方式**　`emit`　[`@chatluna/engine`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/engine/core/src/types.ts)

## 挂载到代理 {#mount}

### chatluna/engine-mount {#chatluna-engine-mount}

引擎和它的扩展就绪后触发。`agent` 指向当前代理，`engine` 是引擎定义，`config` 是本次挂载的配置。需要在卸载时一并清理的监听器可以注册在 `payload.ctx` 上。

```ts twoslash
import type { EngineMountPayload } from '@chatluna/engine'
interface Events {
// ---cut---
'chatluna/engine-mount'(payload: EngineMountPayload): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/engine`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/engine/core/src/types.ts)

### chatluna/engine-unmount {#chatluna-engine-unmount}

挂载作用域释放时触发。参数与挂载时相同。可以用 `payload.agent` 移除为这个代理保留的记录。

```ts twoslash
import type { EngineUnmountPayload } from '@chatluna/engine'
interface Events {
// ---cut---
'chatluna/engine-unmount'(payload: EngineUnmountPayload): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/engine`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/engine/core/src/types.ts)

### chatluna/engine-preset {#chatluna-engine-preset}

首次挂载了有 ID 的预设，或实际生效的预设 ID 发生变化时触发。初始通知省略 `turn`，之后的通知会带上生效的回合编号。清空选择时，`presetId` 取引擎回退到的预设 ID。没有回退预设时才是 `undefined`。只修改同一份预设的内容时，ID 保持不变，因而会跳过这次通知。

```ts twoslash
import type { EnginePresetPayload } from '@chatluna/engine'
interface Events {
// ---cut---
'chatluna/engine-preset'(payload: EnginePresetPayload): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/engine`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/engine/core/src/types.ts)

## 处理回合 {#turn}

### chatluna/engine-turn {#chatluna-engine-turn}

引擎在 [`agent/before-turn`](./agent-events#agent-before-turn) 中分发此事件，并等待所有监听器完成。`input` 包含这一轮的输入，`turn` 是回合编号。一个回合内即使有多次模型请求，也只在这里通知一次。

```ts twoslash
import type { EngineTurnPayload } from '@chatluna/engine'
import type { Awaitable } from '@chatluna/utils'
interface Events {
// ---cut---
'chatluna/engine-turn'(payload: EngineTurnPayload): Awaitable<void>
// ---cut-after---
}
```

**分发方式**　`parallel`　[`@chatluna/engine`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/engine/core/src/types.ts)

### chatluna/engine-action {#chatluna-engine-action}

聊天服务处理引擎动作时触发。`cid` 和 `action` 分别标识会话和动作。没有对应的活跃代理时，`agent` 可以省略。

```ts twoslash
import type { EngineActionPayload } from '@chatluna/engine'
interface Events {
// ---cut---
'chatluna/engine-action'(payload: EngineActionPayload): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/engine`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/engine/core/src/types.ts)

### chatluna/engine-state {#chatluna-engine-state}

引擎写入或清除状态时触发。通过 `cid` 和 `key` 定位状态，`previous` 是写入前的值，`value` 是新值。清除时 `value` 为 `undefined`。

```ts twoslash
import type { EngineStatePayload } from '@chatluna/engine'
interface Events {
// ---cut---
'chatluna/engine-state'(payload: EngineStatePayload): void
// ---cut-after---
}
```

**分发方式**　`emit`　[`@chatluna/engine`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/engine/core/src/types.ts)
