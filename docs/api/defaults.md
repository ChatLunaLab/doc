# 配置默认值 {#defaults}

:::info 参考
以下默认值来自插件的配置构型。关于配置的保存位置和字段继承规则，请参阅以下章节。

- [实例清单](./configuration)
- [路由解析](/architecture/routing)
:::

清单中的 `config` 可以覆盖插件选项。路由命名空间的字段还受引擎默认值和场景规则影响。

## HTTP 服务 {#http}

默认清单中的 `@cordisjs/plugin-server` 监听 `127.0.0.1:5028`。认证由 `@chatluna/server` 提供。

- `protectedPrefixes`　`string[]`，构型默认为 `['/api']`。默认实例清单设为 `['/api', '/console']`。
- `publicPaths`　`string[]`，默认包含 `/api/auth/login` 和 `/api/health`。公开路径按完整路径匹配。
- `sessionTtl`　`number`，默认 `2592000` 秒，即 30 天，最小值为 1。
- `token`　`string`，默认为空字符串。固定令牌和文件模式的选择见 [CHATLUNA_TOKEN](./environment#token)。

## 会话运行时 {#conversation}

`@chatluna/conversations` 的 `maxLiveSessions` 默认是 `64`。超过目标数量时优先回收较久未使用且允许释放的实例。`idleEvict` 默认启用，`idleEvictMinutes` 为 `10` 分钟。

## 代理执行 {#agent}

`@chatluna/agent` 控制单个回合的执行上限和工具声明的复用。

- `maxStepsPerTurn`　默认 `60`。每次模型调用计一步，最后一步不再提供工具。
- `maxParallelToolCalls`　默认 `10`，最小值为 1。超出并发限制的调用排队等待。
- `staleLimit`　默认 `8`。控制工具列表允许保留的失效名称数量。执行时仍检查当前工具注册状态。
- `idleBreak`　默认 `24` 小时。超过空闲时间后，在下一回合重建提示词和工具清单。设为 `0` 关闭此检查。

## 模型运行时 {#ai}

`@chatluna/ai-runtime` 对流式请求分别设置两个超时。单位为秒，设为 `0` 可以单独关闭对应限制。

- `firstTimeout`　默认 `90`。从发出请求到首次有效输出的最长等待时间。
- `idleTimeout`　默认 `60`。输出开始后相邻有效片段之间的最长等待时间。

## 权限 {#permissions}

`@chatluna/permission` 的 `authority` 默认为 `2`，`askTimeout` 默认为 `180` 秒。权限等级还会受身份、权限规则和平台检查器影响。

启用 `@chatluna/permission-platform` 后，`owner`、`admin`、`member` 默认分别映射到 `4`、`3`、`2` 级。`requireBotRole` 默认为 `true`。这里的 `owner` 表示群主，实例所有者使用 5 级权限。

## 工具检索 {#tool-search}

`@chatluna/tool-search` 默认使用 `search: 'auto'` 和 `policy: 'crowded'`。服务估算候选工具声明占用的 token 总量。总量超过 `threshold` 时按拥挤策略延迟加载工具。默认阈值为 `12000` 个 token。

`autoDefer` 默认为 `['mcp__*']`。单次检索的 `limit` 默认为 `5`，范围为 1 到 20。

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
- `judgeModel`　默认 `@decide`。`judgeMinInterval` 为同一频道的最短判断间隔，默认 30 秒。`judgeDailyBudget` 为全局每日预算，默认 200 次。
- `maxArmMinutes`　单个计时器最长 1440 分钟。
- `graceMinutes`　默认允许延迟 60 分钟。任务指定的 `grace` 优先。
- `keepDoneDays`　完成后默认保留 7 天，设为 `0` 时立即删除记录。

## 临时文件 {#files}

`@chatluna/storage-files` 的 `tempCacheHours` 默认为 24 小时。`cleanupInterval` 默认为 600 秒，最小值为 1 秒。过期判断发生在读取时，磁盘清理按间隔执行。
