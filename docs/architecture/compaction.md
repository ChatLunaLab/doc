# 上下文压缩 {#compaction}

上下文压缩通过追加一条 `cut` 记录，改变后续请求读取历史的范围。压缩前的条目仍可通过[只读会话](./session#read-only)查询。

## 触发条件 {#triggers}

`@chatluna/compaction` 定义服务契约和共享计算逻辑。在运行时支持压缩、会话启用自动压缩时，`compaction-auto` 在 `agent/before-step` 中调用 [`measure(agent, input)`](/api/compaction#measure)，将尚未写入历史的输入计入本次测量。实际触发点由 `triggerAt()` 计算。

```ts twoslash
import type { CompactionConfig } from '@chatluna/compaction'
declare const config: CompactionConfig
declare const window: number
// ---cut---
const cap = window <= config.reserve
  ? Math.floor(window * 0.95)
  : Math.min(config.tokens, window - config.reserve)
```

例如，模型窗口为 128000 个 token，保留 16000 个，配置触发值为 120000。实际触发点是 `min(120000, 112000)`，即 112000。更换模型后，即使用户配置没有变化，触发点也可能跟着改变。

达到触发点时，关闭后台压缩的会话会等待本次压缩完成。开启后台压缩后，`block` 决定从何时开始等待摘要。

- `block` 为 `0` 或未设置时，等待边界为 `window - reserve`。
- `block` 为正数时，取它和 `window - reserve` 中较小的值。

例如窗口为 256,000，预留 16,000，触发长度为 128,000。若 `block` 为 `0`，用到 128,000 个 token 时开始生成后台摘要，到 240,000 时才必须等待。如果窗口小于或等于预留量，触发点为窗口的 95%，达到时直接等待。

## 确定保留范围 {#boundary}

默认实现从当前有效消息中选出需要概括的前段和需要原样保留的尾部。对工具调用来说，按消息条数直接切分可能产生一条没有对应请求的工具结果。

```text
0  user        查询词条
1  assistant   tool-call(id = a)
2  tool        tool-result(id = a)
3  assistant   解释查询结果
```

如果计划保留从第 2 条开始的消息，调用 `a` 就会落在摘要一侧。`pairingBalancedBoundary()` 扫描候选边界之前的内容，遇到本地工具调用就记录 ID，遇到对应结果就移除它。它选择最后一个没有未配对调用的位置。在这个例子里，边界会退回到第 1 条之前。

## 提交压缩结果 {#cut}

`cut.before` 使用日志条目序号。上例的编号则是消息在列表里的位置，换算时还要考虑中间的 `mark` 条目。

普通压缩可以直接引用边界后的原消息。如果压缩策略还改写了附件或移除了部分工具结果，就需要在 `cut.tail` 中保存改写后的尾部。读取当前窗口时，先取最近一条 `cut` 的 `summary` 和可选的 `tail`，再接上边界内仍然有效的消息。

```mermaid
flowchart TD
  A[读取当前窗口和 cutCount] --> B[选择边界并生成摘要]
  B --> C{cutCount 是否变化}
  C -->|是| D[放弃过期结果]
  C -->|否| E[追加 cut]
```

每个 Agent 同时只运行一个后台压缩任务。前台因上下文压力发起压缩时，会接管正在进行的后台任务。其他前台压缩会取消后台任务。默认实现保存开始时的 `cutCount`，提交前重新比较。这样后完成的旧任务就不会覆盖较新的压缩结果。日志层也拒绝让 `before` 移到上一次边界之前。

## 从用量估计缓存时间 {#cache-ttl}

`compaction-cache` 在用量、数据库、数据模型和计时器服务可用时读取 `chatluna_usage`。它比较同一会话、同一模型和相同前缀版本下的连续前台调用，跳过已知的前缀变化，将时间间隔分组，统计返回 `cacheReadTokens` 的比例。

出现足够样本后，命中率低于一半的首个有效区间可用于估计缓存过期时间。没有观察到命中或过期时，插件可以不给出估计。其他插件通过 `compaction/cache-ttl` 读取该结果。

参见[自动触发](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/compaction/compaction-auto/src/index.ts)、[边界计算](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/compaction/core/src/boundary.ts)、[默认压缩实现](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/compaction/compaction-default/src/service.ts)和[缓存统计](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/compaction/compaction-cache/src/ttl.ts)。
