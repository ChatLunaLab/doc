# 运行时事件 {#runtime-events}

:::info 参考
运行时事件使用 Cordis 的事件系统。有关各类分发方法和返回值的说明，请参阅以下文档。

- [Cordis 事件分发](https://cordis.dev/reference/cordis/cordis/events)
- [事件分发](./events)
- [工具授权](./permissions#authorize)
- [模型绑定](/architecture/models)
:::

下列签名节选自各服务对 `Events` 的类型声明。

## 会话索引 {#conversation}

### chatluna/conversation-change {#chatluna-conversation-change}

当前会话指针发生变更，可以据此刷新会话列表。

```ts
'chatluna/conversation-change'(change: ConversationChange): void
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/conversations/core/src/service.ts)

### chatluna/session-branch {#chatluna-session-branch}

会话日志创建分支后触发。

```ts
'chatluna/session-branch'(event: SessionBranchEvent): void
```

**分发方式**　`emit`　[`@chatluna/session`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/session/core/src/service.ts)

### chatluna/session-title-updated {#chatluna-session-title-updated}

标题更新时给出日志 ID、标题和来源。

```ts
'chatluna/session-title-updated'(payload: {
  sessionId: string
  title: string
  source: TitleSource
}): void
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/conversations/core/src/service.ts)

### chatluna/sessions-removed {#chatluna-sessions-removed}

收到已删除的日志 ID 列表，可用于清理索引。

```ts
'chatluna/sessions-removed'(payload: { ids: readonly string[] }): void
```

**分发方式**　`emit`　[`@chatluna/conversations`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/conversations/core/src/service.ts)

## 配置变更 {#configuration}

### chatluna/config-change {#chatluna-config-change}

实例配置变更后触发。事件携带本次变更的信息。

```ts
'chatluna/config-change'(payload: ConfigChangeEvent): void
```

**分发方式**　`parallel`　[`@chatluna/runtime-config`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/runtime/config/src/writer.ts)

### chatluna/rules-change {#chatluna-rules-change}

场景规则变更后发送新的版本号。依赖解析结果的缓存可据此失效。

```ts
'chatluna/rules-change'(change: { revision: number }): void
```

**分发方式**　`parallel`　[`@chatluna/routing`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/routing/core/src/service.ts)

### prompt/change {#prompt-change}

提示词声明发生变化时触发。

```ts
'prompt/change'(): void
```

**分发方式**　`emit`　[`@chatluna/prompt`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/prompt/core/src/index.ts)

### prompt/variables {#prompt-variables}

模板变量目录变化时触发。

```ts
'prompt/variables'(): void
```

**分发方式**　`emit`　[`@chatluna/prompt`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/prompt/core/src/index.ts)

### presets/change {#presets-change}

预设目录变化时触发。需要完整记录时重新查询 `ctx.presets.list()`。

```ts
'presets/change'(): void
```

**分发方式**　`emit`　[`@chatluna/preset`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/preset/core/src/index.ts)

### presets/remove {#presets-remove}

预设移除时传入预设 ID。

```ts
'presets/remove'(id: string): Promise<void>
```

**分发方式**　`parallel`　[`@chatluna/preset`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/preset/core/src/index.ts)

## 模型请求 {#model}

### ai/providers-change {#ai-providers-change}

已注册的提供商集合变化时触发。

```ts
'ai/providers-change'(): void
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/ai/runtime/src/index.ts)

### ai/caps-change {#ai-caps-change}

模型能力声明变化时触发。

```ts
'ai/caps-change'(): void
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/ai/runtime/src/index.ts)

### ai/model-bound {#ai-model-bound}

追踪中的模型调用完成绑定时触发。参数为追踪区间、实际提供商和模型 ID。

```ts
'ai/model-bound'(span: Span, provider: string, model: string): void
```

**分发方式**　`emit`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/ai/runtime/src/index.ts)

### ai/unavailable {#ai-unavailable}

模型不可用时请求替代地址。返回 `undefined` 允许后续监听器处理。

```ts
'ai/unavailable'(model: UnavailableModel): Awaitable<string | undefined>
```

**分发方式**　`serial`　[`@chatluna/ai-runtime`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/ai/runtime/src/index.ts)

### ai/retry {#ai-retry}

发生模型重试决策时提供重试信息。

```ts
'ai/retry'(payload: AIRetryEventPayload): void
```

**分发方式**　`emit`　[`@chatluna/ai-retry`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/ai/ai-retry/src/events.ts)

### chatluna/compact-before {#chatluna-compact-before}

在压缩前补充说明，或返回 `{ block: '原因' }` 阻止本次压缩。

```ts
'chatluna/compact-before'(
  hook: CompactBeforeHook
): { block: string } | void | Promise<{ block: string } | void>
```

**分发方式**　`serial`　[`@chatluna/compaction`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/compaction/core/src/types.ts)

### chatluna/compact-after {#chatluna-compact-after}

压缩完成后传入 Agent 和实际写入的 `cut` 条目。

```ts
'chatluna/compact-after'(hook: {
  agent: Agent
  cut: CutEntry
}): void | Promise<void>
```

**分发方式**　`serial`　[`@chatluna/compaction`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/compaction/core/src/types.ts)

## 工具授权 {#tool}

### chatluna/tool-before {#chatluna-tool-before}

在工具执行前检查调用。可以返回含 `block` 的对象说明阻止原因。

```ts
'chatluna/tool-before'(
  hook: ToolBeforeHook
): { block: string } | void | Promise<{ block: string } | void>
```

**分发方式**　`serial`　[`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/tool/core/src/hooks.ts)

### chatluna/tool-authorize {#chatluna-tool-authorize}

进入工具授权时触发，返回授权结果可结束后续判定。

```ts
'chatluna/tool-authorize'(
  request: ToolAuthorizeRequest
): Awaitable<ToolAuthorizeResult | void>
```

**分发方式**　`serial`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/permission/core/src/service.ts)

### chatluna/permission-ask {#chatluna-permission-ask}

需要确认时传入审批问题。交互插件可返回回答。

```ts
'chatluna/permission-ask'(
  question: PermissionQuestion
): Awaitable<Answer | void>
```

**分发方式**　`serial`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/permission/core/src/service.ts)

### chatluna/permission-answer {#chatluna-permission-answer}

提交审批答复后通知监听器。

```ts
'chatluna/permission-answer'(event: PermissionAnswerEvent): void
```

**分发方式**　`emit`　[`@chatluna/permission`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/permission/core/src/service.ts)

### chatluna/tool-start {#chatluna-tool-start}

工具开始执行时触发。可以用 `callId` 关联后续结果。

```ts
'chatluna/tool-start'(call: ToolCall): void
```

**分发方式**　`emit`　[`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/tool/core/src/hooks.ts)

### chatluna/tool-after {#chatluna-tool-after}

工具处理结束后触发，等待监听器完成。

```ts
'chatluna/tool-after'(hook: ToolAfterHook): void | Promise<void>
```

**分发方式**　`serial`　[`@chatluna/tool`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/packages/tool/core/src/hooks.ts)
