# 执行环境 {#computer}

`ctx.chatluna.computer` 为文件工具、命令工具和技能脚本提供统一的执行环境。每台机器有一个配置名称和一个后端类型。名称用于会话绑定和授权，类型决定怎样打开文件系统和进程接口。

## 选择机器 {#selection}

工具调用 `ctx.chatluna.computer.of(agent, actor)` 时，服务先查当前 Agent 绑定的机器，没有绑定时使用会话路由的默认机器。基础默认名称为 `local`。同一群聊中共用 Agent 的成员因此会看到同一份工作区。

机器的选择与访问权限分开判断。`usable()` 根据场景允许的机器范围和执行主体检查可用性。代表调用者执行操作时，还需要对应的 `machine:<name>` 权限。技能目录、历史记录等内部操作也要遵守路由限定的机器范围。

## 默认工作目录 {#working-directory}

`machine.root` 表示机器的工作区根目录。`bindCwd()` 为 Agent 指定默认工作目录。`bash` 未收到 `cwd` 时，以及 `glob` 和 `grep` 未指定搜索路径时，使用 `workdir(machine, agent)` 得到的目录。工具显式传入相对路径时，`path()` 从 `machine.root` 开始解析。

子代理可以在同一台机器的不同项目目录里工作。创建子代理时，先检查本次委派指定的机器和目录，再检查 `profile`，最后继承父 Agent 的显式绑定。目录选择不会扩大工作区权限。详见[执行环境接口](/api/computer#workdir)。

## 连接复用 {#opening}

```mermaid
flowchart TD
  M[解析机器名称] --> K[根据后端作用域构造键]
  K --> O{opened 命中}
  O -->|是| A[关联当前会话]
  O -->|否| P{pending 命中}
  P -->|是| W[等待已有打开操作]
  P -->|否| N[登记打开任务]
  N --> C[后端创建实例并缓存]
  C --> A
  W --> A
  A --> B[返回 Agent 绑定接口]
```

`ComputerService` 将机器的打开和关闭交给 [`Machines`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/computer/computer/src/machines.ts)。它维护两个映射。`opened` 保存已经打开的机器，`pending` 保存还在进行中的打开操作。缓存键取决于后端声明的作用域。

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type { MachineKind } from '@chatluna/computer'
import { rootSessionIdOf } from '@chatluna/session'
declare const name: string
declare const agent: Agent
declare const kind: MachineKind<unknown>
// ---cut---
const session = kind.scope === 'session' ? rootSessionIdOf(agent) : undefined
const key = session === undefined ? name : `${name}:${session}`
```

会话级后端按根会话 ID 复用机器。`rootSessionIdOf()` 依次读取 `origin.root`、`origin.from` 和当前日志 ID。因此，同一日志分叉出的会话可以使用原来的机器。

同一键的并发请求等待 `pending` 中已有的 Promise。后端打开成功后，服务将会话关联到已缓存实例，再返回带有当前 Agent 上下文的接口。

## 后端 {#backends}

- `computer-local` 在实例所在机器上工作，默认工作目录由数据目录下的 `agents-work` 解析得到。
- `computer-ssh` 通过 SSH 在远端文件系统和进程环境中执行操作。传给命令的工作目录按远端路径解释。ChatLuna 运行在 Windows 上时，每次操作都单独建立 SSH 连接。
- `computer-e2b` 管理远端沙箱。对按会话打开的环境，运行时可以读取已保存的沙箱标识，交给后端尝试恢复。

不同后端由插件注册。机器名称存在、相应的后端已经加载、调用者有权使用该机器，是打开环境时分别检查的条件。

## 聊天附件 {#attachments}

消息中的文件引用和机器上的路径分属两个存储位置。`look` 按需读取附件，再通过 [`stageInbound()`](/api/computer#stage-inbound) 写入工作区。重复打开同一附件时，可以复用未过期的副本。`inspectFile()` 仅读取元数据和必要的文件头，生成大小、媒体类型和文本预览。

如果下载程序只能写入本地文件，`writeViaLocalPath()` 会为远程机器创建一个中转文件。文件写入成功后，通过机器的文件接口上传。SSH 后端通过标准输入把字节写入远端临时文件，核对长度后再替换目标文件。E2B 后端使用沙箱的文件接口。

## 文件版本回退 {#history}

启用 `computer-history` 后，受跟踪的文件操作会记录路径和修改前后的内容信息。执行撤销时，服务需要区分原始内容、工具写入后的内容和当前磁盘上的内容。

网页聊天的[「改动」面板](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/computer/fs-webui/src/plugins/history.ts)通过 `fsHistory.changes` 订阅最近的改动。`chatluna/fs-file-change` 只刷新对应会话的订阅。向前翻页时，`fsHistory.page` 使用上一页的 `nextBefore` 读取更早的改动。每页先取最多 500 条标记，再按工具调用 ID 或回合筛选。展开一行时，`fsHistory.diff` 按[日志序号](/api/computer#diff)读取这次修改的差异。

[文件快照](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/computer/computer-history/src/capture.ts)通过临时文件服务保存，过期时间为 30 天。单个版本超过 1 MiB 时只记录大小和摘要。每个工作区最多保留 10,000 份引用，合计最多 200 MiB。超过任一上限时先释放最早的引用。

[`/chatluna.undo`](/manual/usage/machines#undo) 默认撤销最近一次仍有改动的工具调用。历史服务通过 `fs/file-change` 和 `fs/undo` 标记筛选待还原的操作。同一路径被修改多次时，服务用最后一次写入后的摘要检查冲突，用最早一次修改前的内容还原文件。撤销记录列出已经还原的路径。部分恢复后重试时，历史服务只处理剩下的路径。

源码见[机器服务](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/computer/computer/src/service.ts)、[路由配置](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/computer/computer/src/plugins/routing.ts)和[文件历史](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/computer/computer-history/src/service.ts)。
