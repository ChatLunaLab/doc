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

启用后台服务并允许转入后台时，工具的 `traits.timeout` 指定同步等待时间。工具没有指定时，后台服务使用 `after`，默认 180 秒。移交时，`adopt()` 接收原来工作的等待和取消方法，同一次工具调用只启动一次。

如果工具声明了 `background: false`，显式超时会中止调用。实现工具时，应把 `call.signal` 传给实际执行操作的接口，详见[等待和取消](/guide/extend/tool-results#cancellation)。

## 读取结果 {#results}

任务对象保存状态、进度、输出和日志。`read()` 可以按输出流和位置增量读取。`wait()` 允许调用者等待任务结束，或在指定的等待时间后取得当前快照。

这里有两个独立的取消操作。取消某一次 `wait()` 只结束当前等待，`item.cancel()` 才向任务本身发送取消信号。因此关闭一个查看进度的页面后，任务仍可以继续执行。

## 完成通知 {#notification}

后台服务会检查所属 Agent、通知策略和结果是否已被消费。`silent` 不发送完成通知。`wake` 以 `merge` 意图交回结果，允许当前回合继续处理，要求下一轮处理的通知则使用 `turn`。如果调用者已经消费了结果，服务会跳过重复通知。

任务完成时还要重新判断来源身份。`validProvenance()` 会核对会话 ID、授权是否仅限一次以及群聊期间是否有其他主体参与。一次授权的有效期不会因任务执行时间很长而自动延长。

后台服务卸载时会取消仍在运行或停止中的任务。`keep` 默认保留最近 200 条已结束记录，重启后内存记录会清空。需要跨重启保留触发计划时，见[定时调度](./tasks)。

源码见[工具移交](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/tool/core/src/background.ts)、[后台服务](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/background/background/src/service.ts)和[来源核对](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/background/background/src/provenance.ts)。
