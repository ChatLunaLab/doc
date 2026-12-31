# 进程监管 {#supervisor}

`Supervisor` 管理子进程的启动、就绪检测、异常重启、配置恢复和安全模式。启动期间和运行期间分别计时，分别统计失败次数。

## 进程健康检查 {#ready}

[启动器](./boot)通过进程间通信通道 (IPC) 监听目标子进程发出的 `ready`。就绪状态绑定到本次启动的进程，端口上其他服务的响应不会改变该状态。

```mermaid
sequenceDiagram
  participant S as 监管器
  participant W as 子进程
  S->>W: 加载实例清单
  W-->>S: ready
  loop 运行期间
    S->>W: ping
    W-->>S: pong
  end
```

这里有两个独立的计时器。启动时，默认最多等 **120 秒**。收到 `ready` 后，监管器默认每 **5 秒**检查一次心跳。偶尔错过一次回应只会产生警告，持续 **60 秒**没有回应时才会终止这个子进程，按运行中崩溃处理。

## 启动失败 {#startup-failures}

```mermaid
flowchart TD
  E[启动失败] --> B{仍可重试}
  B -->|是| R[退避后再次启动]
  B -->|否| C{启用恢复}
  C -->|否| F[启动终止]
  C -->|是| D{提前退出且尚未恢复}
  D -->|否| S[安全模式]
  D -->|是| G{恢复可用快照}
  G -->|成功| N[重置计数后启动]
  G -->|失败| S
```

`handleStartupFailure()` 先递增失败计数，再检查是否允许重试。默认允许 3 次重试，加上初次启动，共 4 次尝试。

下面是计算等待时间的逻辑，`attempt` 从 1 开始。

```ts twoslash
function exponentialBackoffMs(attempt: number, baseMs: number) {
  return Math.min(baseMs * 2 ** (attempt - 1), 30_000)
}
```

默认的 `baseMs` 为 `1000`，三次等待时间依次为 1 秒、2 秒和 4 秒。这几次重试都使用当前清单。用完重试次数后，最后一次失败的原因就很重要了。

- **进程提前退出**时，监管器可以尝试恢复一次[已知可用的配置](./configuration#snapshots)。它先把当前文件备份到名称以 `-before-recover` 结尾的目录，再还原快照，重置计数并重新启动。
- **等待就绪超时**时，监管器会跳过配置回滚。比如加载一个很大的本地模型也可能耗尽启动时间，仅凭超时就替换用户的配置会丢掉有效修改。

恢复开关关闭时，重试耗尽后直接进入 `failed`。`chatluna dev` 默认采用这种行为，便于在开发时看到实际的启动错误。

## 运行中退出 {#running}

一个刚报告就绪就退出的插件可能让进程反复重启。为此，`monitorHealthyChild()` 单独统计运行期间的异常重启，默认允许 3 次。连续快速崩溃用完这个额度后，才交回启动失败逻辑处理。

监管器在监控结束时比较本次运行时长和心跳间隔。运行时间达到一个心跳间隔后才重置启动失败和运行中崩溃的计数器。

主动重启、主动停止和更新插件时的维护停机都有各自的分支。举例来说，维护期间如果监管器发现旧进程退出就立刻重启，包管理器就可能仍在替换它要读取的文件。因而监管器会暂停启动，等维护流程结束。如果维护期间已经验证了新进程，它可以直接接着监控这个进程。

## 工作进程退出 {#worker-exit}

启动器为工作进程传入 `--expose-internals`。物理内存小于 3 GiB 或显式启用低内存模式时，它还会传入 `--optimize-for-size`。如果没有指定老生代上限，内存不超过 1.5 GiB 时使用 256 MiB，其余低内存实例使用 384 MiB。这组设置优先于[普通桌面模式](./desktop-runtime#node)。

插件可能启动额外的进程，例如用浏览器渲染图片。插件正常卸载时，应在[生命周期](/guide/plugin/lifecycle)内关闭它启动的进程。工作进程被强制终止时，插件可能没有机会执行清理函数。

监管器强制终止工作进程前，会在 Linux 和 macOS 上先记录由它启动的后代进程，再一并终止这些进程。Windows 上由 `taskkill /T` 处理进程树。

Linux 上，每次启动的工作进程还会获得独立的 `CHATLUNA_WORKER_TOKEN`。工作进程退出后，监管器可根据这个标记找到仍在运行的后代进程。正常退出时，监管器先请求它们结束，1.5 秒后再次检查。若监管器已强制终止工作进程，则直接清理残留进程。实现见[工作进程](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/cli/launcher/src/supervisor/worker.ts)和[进程树清理](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/cli/launcher/src/process-tree.ts)。

## 安全模式 {#safe-mode}

无法恢复快照、恢复后依然启动失败，或者超时用完重试机会时，开启恢复的监管器会在数据目录生成 `safe-mode.yml`。这份清单保留诊断插件、安全模式通知和能够从原配置中提取的适配器条目。监管器用这份清单启动另一个子进程，原始业务清单留在原处。

安全模式下可以通过仍能上线的机器人私聊诊断问题。可用的功能取决于这份精简清单。安全模式进程也无法就绪或意外退出时，监管器会将实例标记为 `failed`。

具体分支见[Supervisor](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/cli/launcher/src/supervisor/supervisor.ts)中的 `launchAndWait()`、`monitorRunning()` 和 `handleStartupFailure()`。快照的选择和安全模式清单的生成见[recovery.ts](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/cli/launcher/src/supervisor/recovery.ts)。
