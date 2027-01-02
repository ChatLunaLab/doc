# 伪装引擎 {#character}

[伪装引擎](/manual/usage/characters) (`character`) 在通用 [Agent 循环](./agent-loop)上增加角色状态、回合输入和投递结算。引擎会区分生成前跳过、生成后沉默、执行动作和发送失败，分别记录结果。

```mermaid
flowchart TD
  A[恢复会话状态] --> G{回合拦截}
  G -->|跳过| K[记录 turn-skip]
  G -->|继续| P[并行准备角色状态]
  P --> I[首步注入回合输入]
  I --> M[模型生成及动作执行]
  M --> D[等待消息投递完成]
  D --> R[结算并写回角色状态]
```

## 回合拦截 {#before-turn}

[唤醒判定](./activation)完成后，`agent/before-turn` 钩子恢复 `conversationKey` 对应的角色状态，并根据本轮输入构造 `CharacterTurn`。

`character/before-turn` 串行执行拦截器。作息和禁言插件可以返回跳过原因。引擎将回合号、原因及可选详情写入 `turn-skip` 标记，以 `skipped` 结束回合，跳过对话模型请求。

## 回合输入 {#preparing}

通过拦截后，引擎并行派发 `character/prepare`。角色设定来自预设，触发时间、来源和回复目标取自本轮输入。

这些内容由 `turnInputMessage()` 组织为本轮的 `<turn>` 提示。只有一个目标时，可以直接注明触发原因和回复对象。有多条消息正在等待时，每个 `<target>` 会分别带上消息 ID、用户和触发信息。

`character:turn-input` 在 [`prepareStep`](/guide/extend/steps) 中检查 `stepNumber === 1`。当前回合第一次提供输入时，插件将 `active.contributed` 设为 `true`。即使第一步重试，提示词里也只会出现一份 `<turn>`。

[`character/prepare`](/api/plugin-events#character-prepare) 和 [`character/settle`](/api/plugin-events#character-settle) 的监听器并行执行。单个扩展抛出异常时，引擎会记录异常堆栈并继续处理本轮回复或结算。对于 `AggregateError`，日志会逐项列出内部异常。

## 投递结算 {#settlement}

在 `agent/after-turn` 中，引擎通过 [`ctx.chat.deliveryOf()`](/api/chat#delivery-of) 等待本轮投递完成。`sent` 记录实际发出的消息数，`actions` 记录执行的动作，`hidden` 中的隐藏元素用于解析状态、思考和静默标记。

```ts twoslash
import type { CharacterTurn } from '@chatluna/character'
import type {} from '@chatluna/chat'
import type { Context } from 'cordis'
declare const sessionId: string
declare const turn: CharacterTurn
declare const ctx: Context
// ---cut---
const receipt = await ctx.chat.deliveryOf(sessionId, turn.turn)
```

例如，角色生成了一段回复，平台发送失败时，`receipt.failed` 为 `true`。引擎将这轮记为 `send-failed`，并为下一轮保留失败提示。进度提示单独投递，不能计为角色回复。

只有没有挂载渲染器的 Agent 才从日志中读取本轮新增的助手消息，通过 `replyTextOf()` 和 `parseHidden()` 计算消息数和隐藏元素。有渲染器且 `sent` 为 0 时，引擎直接使用这个结果。

```ts twoslash
declare const sendFailed: boolean
declare const actions: readonly string[]
declare const silence: boolean
declare const messages: number
// ---cut---
const silent = sendFailed || (!actions.length && (silence || !messages))
```

发送成功并执行了动作时，即使没有可见文字，动作也计入本轮结果。引擎随后分发 [`character/settle`](/api/plugin-events#character-settle)，并在 `finally` 中等待角色状态写入完成。

### 角色状态 {#state}

回合正常结束并且有可见回复时，状态监听器才会批量处理 `<status>`。关闭角色状态后，只接受聊天记忆、印象和称呼。每个字段仍要满足当前 Agent 的写入策略。发送失败、中断和静默的回合都会跳过后台记忆提取。

角色变量的基础声明来自预设。能力插件通过 `ctx.chatluna.character.variable()` 或 `declare()` 注册的声明跟随调用它的插件卸载。一个 Agent 的写入策略只作用于它自己的会话。后台抽取由 `CharacterService` 协调，同一时间只运行一个抽取任务。

## 人物状态 {#people}

[`StatusHydration`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/hydration.ts) 分别缓存会话状态和人物状态。读取多人的印象时，服务按存储作用域 `storeKey` 分组，批量读取尚未加载的成员。两个请求同时读取同一个人时，会等待同一次查询。

在共享记忆库中，一个作用域内可能有多位成员。执行[批量遗忘](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/backups.ts)时，服务还会按选中的人物标识筛选记录。恢复操作使用当次清理的备份 ID，按原来的成员范围写回状态。

相关实现见[伪装引擎](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/engine.ts)、[回合输入](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/turn-input.ts)和[角色提示词](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/engine/character/src/mount.ts)。
