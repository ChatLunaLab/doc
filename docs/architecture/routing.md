# 路由解析 {#routing}

`ctx.chatluna.routing` 根据消息身份和内容匹配场景规则，再按命名空间合并设置。解析结果包含生效值、字段来源、锁定信息和诊断记录，供聊天服务、引擎和插件共用。

## 字段继承 {#partial-values}

以控制[输入调度](./queue)的 `chat.merge` 为例。全局规则指定空闲时的合并策略和回合执行期间的输入策略。群聊规则只覆盖后者。下面列出两条规则各自的 `values`。

```ts twoslash
import type { MergeRouteConfig } from '@chatluna/chat'
// ---cut---
type Values = { 'chat.merge': Partial<MergeRouteConfig> }

const global: Values = { 'chat.merge': { start: 'call', quiet: 3, busy: 'merge' } }
const group: Values = { 'chat.merge': { busy: 'new-turn' } }
```

在这个群中，明确呼叫会开启等待窗口，静默 3 秒后结束等待。回合执行期间收到的新呼叫会另起一轮。由于群聊规则只写入了 `busy`，后续修改全局的 `quiet` 也会影响这个群。

解析时，`RuleResolver` 先找到匹配的规则，再把同一个命名空间的值依次合并。默认情况下对象递归合并，数组整体替换。`merge: 'replace'` 会让后一层替换整个命名空间。最后再用构型检查合并结果，补上仍然缺少的默认值。

## 规则排序 {#precedence}

[compareRules()](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/routing/schema/src/order.ts)按下列字段依次比较两条规则。

1. 先按有效优先级从小到大排列。全局和全局私聊固定为 `0` 和 `100`。机器人、名单和具体会话的默认值分别为 `200`、`300` 和 `400`，可以显式指定优先级。
2. 优先级相同时，比较条件的具体程度，范围更窄的排在后面。
3. 再比较创建时间，新建的规则排在后面。
4. 最后按规则 ID 排序，即使时间戳完全相同，应用顺序也能确定下来。

后应用的规则可以覆盖未锁定的字段。如果全局规则锁定了 `chat.merge.busy`，上例中群聊规则的写入就会被忽略，`busy` 仍为 `merge`。通过 [`explain()`](/guide/extend/predicates#explaining-a-match) 可以查看命中的规则 (`matched`)、字段来源 (`sources`) 和被阻止的写入 (`suppressed`)。

## 引擎默认值 {#engine-defaults}

部分命名空间的构型取决于当前引擎。例如，`chat.merge` 的 `start` 默认值由引擎提供，因此 `chat.engine` 必须先于 `chat.merge` 解析。

解析器先合并 `chat.engine`。如果某条规则选择了已禁用的引擎，整条规则都会被排除，包括它对其他命名空间的写入。`explain()` 仍会在 `matched` 中列出这条规则，并通过诊断给出原因。字段来源、锁和被阻止的写入只记录实际参与合并的规则。

引擎发生切换时，解析器移除原引擎的专用配置，再以选定的引擎调用其他命名空间的 `vary(engine)`。只有规则未指定的字段才使用构型中的默认值。

:::details 旧配置的字段校验
解析器会在副本上剔除已经移除的字段并记录诊断信息。若合并结果仍未通过校验，它会从最后一个提供了该命名空间的规则开始，逐层排除并重新解析。这个处理只针对出错的命名空间。需要把旧字段的内容转移到新字段时，插件可以[声明版本迁移](/guide/extend/routing#migrations)。
:::

## 两级缓存 {#caching}

```mermaid
flowchart TD
  M[消息匹配输入] --> S[按身份查找稳定匹配]
  M --> D[逐条求值动态条件]
  S --> R[合并并排序命中的规则]
  D --> R
  R --> K{解析结果缓存命中}
  K -->|是| O[返回冻结的解析结果]
  K -->|否| E[先解析 chat.engine]
  E --> V[合并并校验各命名空间]
  V --> O
```

`RuleResolver` 将包含正文匹配或自定义条件的规则归入动态集合，每次解析都重新求值。对于 `not`、`and` 和 `or`，只要有一个子条件是动态的，整条规则就归入动态集合。

第一层 `stableMatches` 最多保留 1024 项。键包含平台、机器人、私聊标志、群、频道、用户、路由 ID，以及 `isAtMe` 和 `isQuotingMe`。同一用户的两条消息如果只有一条提及机器人，就会对应不同的缓存键。

第二层以排序后的规则 ID 列表为键，最多保留 256 份冻结的解析结果。不同发送者只要命中相同的规则序列，就能复用合并和校验结果。匹配阶段产生诊断信息时，解析器跳过第二层缓存。

可用的引擎发生变化时，引擎服务会调用 [`ctx.chatluna.routing.invalidate()`](/api/routing#invalidate)，清空缓存并发出 `chatluna/rules-change`。此时规则本身的版本号可能和上一次相同。依赖生效值的插件应当在收到通知后重新读取配置。

具体实现见[RuleResolver](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/routing/core/src/resolve.ts)中的 `collect()` 和 `resolveMatched()`。
