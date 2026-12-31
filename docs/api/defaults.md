# 配置默认值 {#defaults}

:::info 参考
以下默认值来自插件的配置构型。关于配置的保存位置和字段继承规则，请参阅以下章节。

- [实例清单](./configuration)
- [路由解析](/architecture/routing)
:::

清单中的 `config` 可以覆盖插件选项。路由命名空间的字段还受引擎默认值和场景规则影响。

## HTTP 服务 {#http}

默认清单中的 `@cordisjs/server` 监听 `127.0.0.1:5028`。认证由 `@chatluna/server` 提供。

- `protectedPrefixes`　`string[]`，构型默认为 `['/api']`。默认实例清单设为 `['/api', '/console']`。
- `publicPaths`　`string[]`，默认包含 `/api/auth/login` 和 `/api/health`。公开路径按完整路径匹配。
- `sessionTtl`　`number`，默认 `2592000` 秒，即 30 天，最小值为 1。
- `token`　`string`，默认为空字符串。固定令牌和文件模式的选择见 [CHATLUNA_TOKEN](./environment#token)。

## 会话运行时 {#conversation}

`@chatluna/conversations` 的 `maxLiveSessions` 默认是 `64`。超过目标数量时优先回收较久未使用且允许释放的实例。`idleEvict` 默认启用，`idleEvictMinutes` 为 `10` 分钟。

回收只释放内存中的实例。下次收到消息时，ChatLuna 会重新打开原来的日志。

### 对话记录 {#chat-session}

以下选项位于 `chat.session` 路由命名空间中。

- `ownership`　默认 `'shared'`。选用 `'personal'` 时每名群成员各有一段对话。选用 `'custom'` 时需提供 `customKey` 模板。参见[会话键的计算](/architecture/conversations#keys)。
- `lane`　默认 `'default'`。指定[对话存档](/manual/usage/groupchat#sharing-a-conversation)的名称。
- `idleReset`　指定[空闲后新开会话](/architecture/conversations#idle-reset)的时长，单位为分钟。默认 `0`，表示关闭。

## 代理执行 {#agent}

`@chatluna/agent` 控制单个回合的执行上限和工具声明的复用。

- `maxStepsPerTurn`　默认 `60`。上限大于 1 时，最后一步只提供标记为 `traits.final` 的工具。`0` 表示不设步数上限。[编码引擎](/manual/usage/coding)单独设置这项限制，默认为 `0`。
- `maxParallelToolCalls`　默认 `10`，最小值为 1。超出并发限制的调用排队等待。
- `staleLimit`　默认 `8`。控制工具列表允许保留的失效名称数量。执行时仍检查当前工具注册状态。
- `idleBreak`　默认 `24` 小时。超过空闲时间后，在下一回合重建提示词和工具清单。设为 `0` 关闭此检查。

## 模型运行时 {#ai}

`@chatluna/ai-runtime` 对流式请求分别设置两个超时。单位为秒，设为 `0` 可以单独关闭对应限制。

- `firstTimeout`　默认 `90`。从发出请求到首次有效输出的最长等待时间。
- `idleTimeout`　默认 `60`。输出开始后相邻有效片段之间的最长等待时间。

## 上下文压缩 {#compaction}

启用自动压缩时，`compaction.tokens` 默认是 230,000。伪装引擎将它设为 128,000，编码引擎设为 272,000。`reserve` 默认是 16,000。实际触发长度还受[模型窗口](./compaction#trigger-at)限制。

`background` 默认关闭，伪装引擎默认开启。`block` 为 `0` 时，当前步骤直到触及窗口预留边界才需要等待后台摘要。`keep` 默认保留最近 8,000 个 token 的原文。

## 权限 {#permissions}

`@chatluna/permission` 的 `authority` 默认为 `2`，`askTimeout` 默认为 `15` 秒。权限等级还会受身份、权限规则和平台检查器影响。

启用 `@chatluna/permission-platform` 后，`owner`、`admin`、`member` 默认分别映射到 `4`、`3`、`2` 级。`requireBotRole` 默认为 `true`。这里的 `owner` 表示群主，实例所有者使用 5 级权限。

## 工具检索 {#tool-search}

`@chatluna/tool-search` 默认使用 `search: 'auto'` 和 `policy: 'crowded'`。当候选工具声明的 token 总量超过 `threshold` 时，低频工具和匹配 `autoDefer` 的工具会[按需加载](./tool-search#explain-loading)。

`threshold` 的[默认值](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/plugins/tool/tool-search/src/settings.ts)为 `12000`，最小值为 `1`。

`autoDefer` 默认为 `['mcp__*']`。单次检索的 `limit` 默认为 `5`，范围为 1 到 20。

## 后台任务 {#background}

`@chatluna/background` 的 `after` 默认为 180 秒。`keep` 默认保留最近 200 条已结束的任务，`maxBytes` 默认将已结束任务的输出、日志和结果总量限制在 16 MiB 以内。详见[保留期限](/architecture/background#retention)。

`background` 路由命名空间中的 `enabled` 和 `after` 只影响当前会话的前台等待时间。伪装引擎默认开启，等待 5 秒。其他内置引擎默认关闭。子代理使用后台服务的全局设置。详见[工具调用时限](./tools#timeouts)。

## 长期记忆 {#memory}

以下字段位于 `memory` 路由命名空间中，需要加载长期记忆插件。

- `backends`　默认 `['md']`。读取时合并已配置后端的结果，新记忆写入第一个后端。
- `isolation`　默认 `preset`。按会话隔离时使用 `conversation`。
- `enabled`、`gate`　默认均为 `false`，分别控制自动提取和提取前的模型判断。
- `extractWindow`　默认每 30 条新消息触发一次提取检查。`indexBudget` 默认 1500 个 token。
- `recall.enabled`　默认 `false`。开启后，`recall.interval` 默认每 10 条消息检查一次。
- `dream.enabled`　默认 `true`，`dream.idleMinutes` 默认为 30 分钟。`dream.nightly` 默认开启，`dream.cron` 默认为 `0 4 * * *`。

## 定时任务 {#schedule}

`@chatluna/schedule` 分别限制创建任务、触发任务和调用判断模型的频率。

- `minIntervalMinutes`　默认 5 分钟。短于此间隔的周期任务需要 `schedule:fast` 权限。
- `maxJobsPerConversation`　每个会话默认最多 20 个活跃任务。
- `maxWakeupsPerConversation`　每个会话默认最多 5 个唤醒任务。
- `maxFiresPerDay`　每个会话默认每天最多触发 100 次。
- `judgeModel`　默认 `@decide`。`judgeMinInterval` 指定同一路由下相同问题的[最短判定间隔](/architecture/tasks#judge)，默认 30 秒。`judgeDailyBudget` 为全局每日预算，默认 200 次。
- `maxArmMinutes`　单个计时器最长 1440 分钟。
- `graceMinutes`　默认允许延迟 60 分钟。任务指定的 `grace` 优先。
- `keepDoneDays`　完成后默认保留 7 天，设为 `0` 时立即删除记录。

## 附件大小 {#attachments}

[消息转换器](./transform)使用两项独立的大小限制，配置值均以字节为单位。

- `fileSize` 默认为 20 MiB。平台消息到达时，超过此大小且有下载地址的附件会保留地址，等到需要时再下载。
- `maxDownloadSize` 默认为 200 MiB。用于按需下载、向平台发送文件和[网页聊天上传](./http-messages#submit)。网页上传还会检查一条消息中所有文件的总大小。

入站附件的 `fileRetention` 默认为 24 小时。

## 图片处理 {#images}

[`@chatluna/image`](./media#image-encoder) 的 `maxSide` 默认为 `1024` 像素，`quality` 为 `80`，`minBytes` 为 `204800`（200 KiB）。以下设置分别作用于不同来源的图片。

- `preview.enabled`　默认开启入站预览。`preview.gifFrames` 默认为 `4`，可取 1 到 9。设为 `1` 时只读取首帧。
- `describe.enabled`　默认开启后台描述。`describe.model` 默认为 `@vision`，`describe.when` 默认为 `always`。改为 `no-vision` 后，仅在对话模型不支持图片时生成描述。
- `tools.enabled`　默认关闭工具图片压缩。开启后，可以在 `tools` 中单独设置 `maxSide`、`quality` 和 `minBytes`，省略的选项沿用公共设置。
- `normalize.enabled`　默认开启模型输入格式转换。模型拒绝图片时，插件会尝试重新编码或改用文字说明。

## 临时文件 {#files}

`@chatluna/storage-files` 的 `tempCacheHours` 默认为 24 小时。`cleanupInterval` 默认为 600 秒，最小值为 1 秒。过期判断发生在读取时，磁盘清理按间隔执行。
