# 定时调度 {#scheduled-tasks}

`ctx.chatluna.schedule` 管理任务定义、触发时间和执行记录。每个任务分别声明触发条件 (`trigger`) 与执行动作 (`action`)。同一个触发条件可以用来唤醒聊天，也可以启动独立任务。

## 触发条件 {#triggers}

`at` 指定一个时间点，`every` 按时间间隔触发，`cron` 使用表达式和可选时区计算下一次触发时间。`watch` 根据观察到的消息检查条件，限定在对应的来源路由或会话内。

```ts twoslash
import type { JobTrigger } from '@chatluna/schedule'
// ---cut---
const interval: JobTrigger = { kind: 'every', every: 30 * 60_000 }
const weekly: JobTrigger = { kind: 'cron', cron: '0 9 * * 1-5', tz: 'Asia/Shanghai' }
```

这两种周期的含义不同。前者的单位是毫秒，后者表示指定时区内工作日的上午九点。调度器还会检查截止时间、允许迟到的时长以及剩余触发次数。

### 模型判定 {#judge}

`watch` 表达式中的 `judge()` 可以根据最近的发言判断一个条件。比如，`judge('大家已经确定开会时间了吗？')` 会将问题和最近最多 12 条消息交给[判定模型](/api/defaults#schedule)。模型给出的肯定概率达到 `0.5` 时，结果为 `true`。

[`WatchJudge`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/schedule/schedule/src/judge.ts) 按路由 ID 和问题缓存结果。在默认的 30 秒间隔内，再次求值时会比较发给模型的消息内容。

- 内容相同，复用已有的判定。如果这次判定已经触发过当前任务，返回 `false`，避免重复触发。
- 内容发生变化，返回 `false`。下一次求值时，如果间隔已过，就可以重新请求模型。

每日预算在所有任务之间共享，按本地日期重置。预算用尽、模型调用失败或服务不可用时，`judge()` 返回 `false`。

## 任务使用的会话 {#execution}

`wake` 把唤醒原因交给目标会话。`run` 则带有任务提示词，可以选择在哪里执行。

- `session: 'job'` 是默认方式。同一任务多次触发时复用任务自己的会话，适合连续处理同一份资料。`deliver` 控制是否发送结果、写入通知或只保留执行记录。
- `session: 'chat'` 将提示交给目标聊天，直接使用那段对话的历史。独立运行专用的选项会在创建任务时被检查。

关注任务从缓存或日志读取消息时，会同时核对任务的会话键和目标路由。比如，两个频道共用一段对话，给其中一个频道设置的关注条件只统计该频道里的消息。详见[按来源查找消息](/api/observer#history-since)。

持久任务会记录创建者。执行 `run` 动作时，运行器会重新检查创建者当前的权限。即使创建任务时允许执行，用户随后被撤销权限也会影响下次运行。

## 触发去重 {#scheduling}

```mermaid
flowchart TD
  T[到期或手动触发] --> V{任务有效且空闲}
  V -->|否| X[忽略本次触发]
  V -->|是| F[记录正在执行的任务 ID]
  F --> C[校验触发条件和当前权限]
  C --> W[唤醒会话]
  C --> J[执行任务]
  J --> O[记录本次结果]
  W --> O
  O --> N[更新任务状态及下次触发时间]
  N --> U[释放运行标记]
```

`ScheduleExecutor.fireNow()` 检查任务仍处于 `active` 状态，并用 `firing` 集合记录正在执行的任务 ID。手动运行和计时器同时命中同一个 ID 时，第二次触发会被跳过。异步检查返回后还会核对任务对象和状态，以处理等待期间发生的删除或替换。

一批到期任务可以共同发起一次唤醒，但每个参与的任务仍分别更新触发次数、记录本次结果并计算下一次运行时间。周期任务本次因策略被阻止时可以继续推进到下个周期。执行器在 `finally` 中释放运行标记并重新安排计时器。

## 失败重试 {#retry}

[`retryRun()`](/api/schedule#retry-run) 根据任务 ID 和运行记录 ID 定位一次失败的独立任务。执行器沿用记录中的 `window.since` 和 `window.until`，并按当前任务定义执行。这样，修正模型或提示词之后，仍能处理上次选中的那段消息。

重试和正常触发共用 `firing` 集合。重试生成的记录通过 `retryOf` 指向原记录。它不会消耗下一次定时触发的机会。

## 任务持久化 {#persistence}

启用数据库时，`chatluna_schedule` 保存任务定义，`chatluna_schedule_run` 保存每次运行的时间、耗时和结果。数据库插件就绪时，调度服务会注册数据表、恢复任务并重新设置计时器。数据库不可用时，调度服务可以在内存中运行。插件通过 `register()` 临时注册的任务由插件生命周期管理，运行记录保存在内存中。

源码见[任务类型](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/schedule/schedule/src/types.ts)、[调度服务](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/schedule/schedule/src/service.ts)、[触发过程](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/schedule/schedule/src/executor.ts)和[运行器](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/schedule/schedule/src/actions/run.ts)。
