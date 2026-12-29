# 后台任务 {#background}

`ctx.background` 跟踪当前进程中仍在执行的工作。调用方可以主动创建任务，也可以把一个已经开始、但超过同步等待时间的工具调用交给它跟踪。

## 任务移交 {#handoff}

```mermaid
sequenceDiagram
  participant A as Agent
  participant T as 工具
  participant B as 后台服务
  A->>T: 发起调用
  T->>B: 交出正在执行的任务和取消回调
  T-->>A: 返回任务 ID
  B-->>A: 完成通知或查询结果
```

工具通过授权后，运行时触发 `chatluna/tool-start` 并开始计时。`handoffAfter()` 从当前会话的 `background` 命名空间取得前台等待时间。启用短时移交时使用 `background.after`，否则使用后台服务的 `after`，默认 180 秒。伪装引擎的默认值为 5 秒。子代理的 `delegationDepth` 大于 0，始终使用全局设置。

对于允许转入后台的工具，`runCall()` 会比较这个等待时间和工具声明的 `traits.timeout`。

- 工具未声明 `timeout` 时，达到前台等待时间就移交。
- 前台等待时间更短时，运行时同时启动两个计时器。第一个计时器到期时移交，第二个计时器到期时中止 `call.signal`。工具提前结束会清除计时器。
- 工具的 `timeout` 更短或两者相等时，运行时只用 `timeout` 计时，到期时移交。

`adopt()` 复用原调用的 Promise 和取消回调。移交后，停止当前回复不会中止已经转入后台的调用。工具返回的文件块会作为附件保存在任务对象上。

如果没有加载后台服务，或工具声明了 `background: false`，则只有工具自身的 `timeout` 生效。到期时调用中止并返回 `TIMEOUT`。见[取消异步调用](/guide/extend/tool-results#cancellation)。

## 读取结果 {#results}

任务对象保存状态、进度、输出和日志。`read()` 可以按输出流和位置增量读取。`wait()` 允许调用者等待任务结束，或在指定的等待时间后取得当前快照。

这里有两个独立的取消操作。取消某一次 `wait()` 只结束当前等待，`item.cancel()` 才向任务本身发送取消信号。因此关闭一个查看进度的页面后，任务仍可以继续执行。

## 完成通知 {#notification}

后台服务会检查所属 Agent、通知策略和结果是否已被消费。`silent` 不发送完成通知。`wake` 以 `merge` 意图交回结果，允许当前回合继续处理，要求下一轮处理的通知则使用 `turn`。如果调用者已经消费了结果，服务会跳过重复通知。

完成通知会回到所属 Agent。通知是否附带原发起人的身份，由 `validProvenance()` 决定。会话 ID 必须一致，一次性认领的身份不能沿用。群聊中优先检查 `originMessageId` 之后的消息，找不到该消息时才按 `originTurn` 检查。同一回合中早于任务发起的插话不会影响这次判断。若后来有其他成员发言，通知仍会送达，后续工具调用需要重新确定身份。

## 保留期限 {#retention}

`keep` 默认保留最近 200 条已结束的记录。保留的输出和结果总量超过 `maxBytes` 时，服务也会淘汰较早的记录。运行中和正在停止的任务不计入这两项限制。

在 `2.0.0-alpha.2` 之后的开发版中，[后台服务](https://github.com/ChatLunaLab/v2/blob/fbf23bd75afc5de3e14fb44074f834a61bf4ee83/plugins/background/background/src/service.ts)还会每 5 分钟检查一次。任务结束满 30 分钟后，清理时会释放输出、日志、结果和附件引用。任务 ID 和最终状态仍可查询，直到记录本身被淘汰。

后台服务卸载时会取消仍在运行或停止中的任务。重启后内存记录会清空。需要跨重启保留触发计划时，见[定时调度](./tasks)。

源码见[工具计时](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/tool/core/src/race.ts)、[工具移交](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/tool/core/src/background.ts)、[后台服务](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/background/background/src/service.ts)和[来源核对](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/background/background/src/provenance.ts)。
