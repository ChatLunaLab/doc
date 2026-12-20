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

```ts
// 简化自 character:turn-input
if (input.stepNumber !== 1) return
if (!current || contributedTurn === current.turn) return
contributedTurn = current.turn
return { contribute: [turnInputMessage(/* 本轮的目标和触发信息 */)] }
```

`stepNumber === 1` 限制注入位置，`contributedTurn` 记录已提交提示的回合。第一步重试时，回合标识可防止重复追加 `<turn>`。

## 投递结算 {#settlement}

在 `agent/after-turn` 中，引擎先等待 `ctx.chat.drain(sessionId)`，再从本轮开始前记下的位置读取新增的助手消息，解析其中的文字、状态元素和静默标记。投递端能返回实际发出的条数时优先采用这个数字，否则才使用生成的条数。

```ts
const visibleMessages = sent ?? generated
const silent = sendFailed || (!hasActions && (parsedSilence || visibleMessages === 0))
```

`sent` 为 0 表示实际投递了零条消息。仅当投递端未提供计数时才使用 `generated`。发送失败直接标记为静默。发送成功且存在已执行的动作时，即使没有可见文字，该回合也保留动作结果。

最后，`character/settle` 的监听器会收到本次结果和投递信息。无论监听器是否成功，`finally` 都会尝试写回角色状态。主动沉默和投递失败还可以通过记录的原因来区分。

相关实现见[伪装引擎](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/engine/character/src/engine.ts)、[回合输入](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/engine/character/src/turn-input.ts)和[角色提示词](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/engine/character/src/mount.ts)。
