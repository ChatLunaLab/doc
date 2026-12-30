# 调用追踪 {#traces}

一次执行的轨迹 (Trace) 由多个有父子关系的操作记录 (Span) 组成。`traceId` 标识整棵树，`id` 标识当前操作，`parentId` 指向发起它的操作。

## 父子关系的传递 {#parenting}

`ctx.trace.span(ctx, input)` 会读取传入的 Cordis 上下文。如果上面已有当前 Span，新操作就成为它的子节点。否则会创建一棵新的轨迹树。

```ts twoslash
import type {} from '@chatluna/trace'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const turn = ctx.trace.span(ctx, { name: 'turn', kind: 'turn' })
const scoped = turn.bind(ctx)
const request = ctx.trace.span(scoped, { name: 'chat', kind: 'chat' })

console.log(request.traceId === turn.traceId) // true
console.log(request.parentId === turn.id)     // true

request.end()
turn.end()
```

`bind()` 返回扩展后的上下文，当前 Span 存在 `kTrace` 对应的属性上。向下调用时需要把这个上下文传给后续代码。如果第二次仍传入原来的 `ctx`，新节点就不会挂在刚创建的 `turn` 下。

`chatluna/span-start` 和 `chatluna/span-end` 分别发布开始与结束快照。数据库、计费和可选的导出插件可以订阅同一组事件。

## 关联到模型请求 {#requests}

内置运行时用 `callId` 从 [`ai/before-dispatch`](/api/runtime-events#ai-before-dispatch) 中识别当前请求。`recordEpoch()` 会比较系统提示词、工具列表、模型和压缩边界等信息。发生变化时，通过 `prompt` 标记记录新的请求前缀。当前请求还会记录实际解析到的模型、上下文组成和可用的来源信息。

使用[多个密钥](./models#keys)时，`keyIndex` 标识密钥在提供商配置中的位置，`keyTail` 保存末四位，`keyLabel` 保存可选的标签。如果实际使用的密钥与首选项不同，Span 还会记录 `keyDegraded: true`。

要核对系统提示词和历史消息，可以使用[模型请求重建](./reconstruction)。要查看提供商交换的请求和响应，可以按 Span ID 读取已保存的载荷。`chatluna_trace_spans` 和 `chatluna_trace_payloads` 分开存储，读取轨迹树时无需载入全部请求正文。

## 统计用量 {#usage}

```mermaid
flowchart TD
  T[回合] --> S1[步骤 1]
  T --> S2[步骤 2]
  S1 --> M1[模型调用 100 tokens]
  S1 --> F[本地工具调用]
  S2 --> M2[模型调用 160 tokens]
```

`foldUsage()` 递归累加叶节点的用量。图中两次模型调用分别报告 100 和 160 个输入 token，本地工具没有报告模型用量，因此回合输入总量为 260。即使父节点也保存了这次汇总，折叠时仍只累计子树结果。

启用 `trace-billing` 后，计费插件从结束事件中读取提供商、模型与实际用量。成功请求缺少上游用量时跳过计费明细。失败请求即使没有用量，也可以留下失败记录。路由组按实际执行的成员归集。

`chatluna_usage` 存储调用明细，`chatluna_usage_daily` 保存日汇总。未缓存输入、缓存读取、缓存写入、输出和推理等字段可用于分析费用。`costMicrousd` 以百万分之一美元计。统计时还需要区分输入估算和上游实际报告的数值，详见[用量统计](/manual/usage/usage)。

源码见[Span](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/trace/core/src/span.ts)、[用量折叠](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/trace/core/src/tree.ts)、[请求记录](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/agent/core/src/loop/request.ts)和[计费插件](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/trace/trace-billing/src/index.ts)。
