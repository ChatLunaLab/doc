# 会话管理 {#conversations}

会话键 (`conversationKey`) 决定哪些输入共享上下文。当前指针 (`head`) 将会话键映射到一份具体的[会话日志](./session)，由 `sessionId` 标识。切换对话时，指针改变，会话键可以保持不变。

## 从路由到会话键 {#keys}

一条消息来自哪个平台、哪个机器人、哪个频道，决定了它的来源路由。下面用 `R` 简写同一个群的 `routeId`，用 `alice` 和 `bob` 表示两位群成员。

```text
shared      R
personal    R:user:alice
personal    R:user:bob
指定存档    R:user:alice:lane:work
```

使用默认存档 `default` 时，`shared` 直接沿用路由 ID。`personal` 只在群聊中追加发送者 ID，因此同一群里的两个人可以各自执行 `/new`。私聊在这两种模式下都以路由 ID 作为会话键。指定其他[对话存档](/manual/usage/groupchat#sharing-a-conversation)时，ChatLuna 在结果后面追加 `:lane:` 和存档名。

`custom` 根据模板生成会话键。`conversationKeyOf()` 展开模板字段，对结果取摘要并添加 `custom:` 前缀。例如 `{platform}:{selfId}:{userId}` 省略群和频道标识，同一用户在同一机器人下的不同群聊中可以共享会话。

`ChatChannel.routes` 保存映射到同一会话键的来源路由集合。会话键决定上下文的归属，当前消息的来源路由决定回复的投递目标。

## 指针切换 {#new-session}

`ctx.conversations` 维护着会话键和当前日志之间的对应关系。在启用了数据库的实例里，`chatluna_conversations.headSessionId` 记录了这个键目前指向的日志，`chatluna_sessions` 则索引了可以查阅的各段历史。

[`ConversationHeads`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/conversations/core/src/heads.ts) 按会话键串行处理写入。数据库提交成功后，服务才会更新缓存并分发变更事件。恢复旧会话的路由身份时，服务会先在队列外读取日志，回到队列后再次检查当前日志 ID 和原有身份。这样，较早开始的恢复操作就不会覆盖新写入的身份。

执行普通的 `/new` 时，指令会调用 `ctx.chat.reset()`。在同一个会话的串行任务中，`ChatDispatch.reset()` 先分配新的 ID，移动当前指针，接着释放原来的活跃实例，并发出 `chat/reset`。

```mermaid
flowchart LR
  K[会话键 R] -.切换前.-> A[日志 s1]
  K -->|切换后| B[日志 s2]
  A --> M[已有消息]
  B --> N[新的输入]
```

[平台历史回填](./activation#backfill)可以将群里的旧消息带入新会话。`/new -c` 会在移动指针**之前**先向新日志写入 `chat/history-since`，让回填跳过这个时间点之前的平台消息。

### 空闲后新开会话 {#idle-reset}

`chat.session.idleReset` 可以为聊天平台上的会话指定空闲时长。分发消息或主动唤醒时，[`maybeIdleReset()`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/plugins/runtime/lifecycle.ts#L40) 会先检查会话已空闲多久。达到设定的时长后，它会在同一个会话的串行任务中切换日志，再打开 Agent 处理这次输入。

空闲时间从最近一条用户消息、助手消息或群聊观察记录算起，包括尚在队列中的消息。写入工具结果和日志标记不会重置空闲时间。当前日志还没有聊天记录、Agent 正在执行任务或消息来自网页聊天时，都会跳过切换。

自动切换时，新的日志中会写入两个标记。

- `chat/history-since` 指定平台历史回填的起点。
- `chat/idle-reset` 记录上一份日志的 ID (`previous`)、配置的空闲分钟数 (`idleMinutes`) 和切换时间 (`resetAt`)。只要 `session_list`、`session_grep`、`session_read` 中有一个可用，系统提示词就会包含上一份日志的 ID 和可用的[会话引用工具](/api/session-reference)。

发出 [`chat/reset`](/api/chat-events#chat-reset) 时，`reason` 为 `'idle'`。消息队列保留正在接收的输入，伪装引擎也会保留角色记忆。

### 历史管理 {#branches}

需要先查询再删除会话时，可以给 [`removeConversation()`](/api/conversations#remove) 传入 `expectedSessionId`。如果这段时间用户已经切换了会话，指针检查就会阻止这次删除。日志索引的批量写入和删除共用串行队列，避免排队的索引更新重新写入已删除的记录。

归档指令先开始新会话，再给旧会话设置 `archivedAt`。顺序很重要。通常，`archive()` 会拒绝归档还被用作当前指针的会话。

[分支](./session#branch)允许两份日志共享同一段历史。`fork()` 按指定位置创建子日志，成功后才把指针移到子日志。`switch()` 则把指针移到已有的日志。

## 缓存淘汰 {#eviction}

`ConversationsService` 分别缓存会话指针和活跃对象。按键读取当前指针无需启动 Agent。

- `heads` 默认缓存最近使用的 1000 个会话指针。读取指针会更新它在缓存中的位置。
- `sessionEntries` 保存已经打开的会话。默认的 `maxLiveSessions` 为 64，空闲回收默认开启，空闲时间为 10 分钟。

`maxLiveSessions` 是回收目标。正在执行任务或等待审批的 Agent 会被跳过，因此活跃会话数可以暂时超过这个值。回收释放内存对象，后续输入可通过指针重新打开原日志。

:::info 静默输入
会话管理器通过 [`hasWakePending()`](/api/agent#pending) 区分需要唤醒代理的输入和只提供上下文的 `observe` 输入。只有静默输入时，管理器先将它们写入历史，再次检查代理是否仍可回收，然后释放实例。

定期扫描发起会话回收后，`LiveSessionManager` 可以请求一次垃圾回收，两次请求至少间隔 60 秒。其他会话中正在执行的 Agent 可以继续运行。
:::

参见[会话键的计算](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/binding.ts)、[切换会话](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/dispatch.ts)和[ConversationsService](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/conversations/core/src/service.ts)。
