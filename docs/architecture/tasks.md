# 定时调度 {#scheduled-tasks}

`ctx.schedule` 管理任务定义、触发时间和执行记录。每个任务分别声明触发条件 (`trigger`) 与执行动作 (`action`)。同一个触发条件可以用来唤醒聊天，也可以启动独立任务。

## 触发条件 {#triggers}

`at` 指定一个时间点，`every` 按时间间隔触发，`cron` 使用表达式和可选时区计算下一次触发时间。`watch` 根据观察到的消息检查条件，限定在对应的来源路由或会话内。

```ts
const interval: JobTrigger = { kind: 'every', every: 30 * 60_000 }
const weekly: JobTrigger = { kind: 'cron', cron: '0 9 * * 1-5', tz: 'Asia/Shanghai' }
```

这两种周期的含义不同。前者的单位是毫秒，后者表示指定时区内工作日的上午九点。调度器还会检查截止时间、允许迟到的时长以及剩余触发次数。

## 任务使用的会话 {#execution}

`wake` 把唤醒原因交给目标会话。`run` 则带有任务提示词，可以选择在哪里执行。

- `session: 'job'` 是默认方式。同一任务多次触发时复用任务自己的会话，适合连续处理同一份资料。`deliver` 控制是否发送结果、写入通知或只保留执行记录。
- `session: 'chat'` 将提示交给目标聊天，直接使用那段对话的历史。独立运行专用的选项会在创建任务时被检查。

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

## 任务持久化 {#persistence}

启用数据库时，`chatluna_schedule` 保存任务定义，`chatluna_schedule_run` 保存每次运行的时间、耗时和结果。服务恢复时读取任务并重新设置计时器。插件通过 `register()` 临时注册的任务由插件生命周期管理，运行记录保存在内存中。

源码见[任务类型](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/schedule/schedule/src/types.ts)、[调度服务](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/schedule/schedule/src/service.ts)、[触发过程](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/schedule/schedule/src/executor.ts)和[运行器](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/schedule/schedule/src/actions/run.ts)。
