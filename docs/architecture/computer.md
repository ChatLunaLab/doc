# 执行环境 {#computer}

`ctx.computer` 为文件工具、命令工具和技能脚本提供统一的执行环境。每台机器有一个配置名称和一个后端类型。名称用于会话绑定和授权，类型决定怎样打开文件系统和进程接口。

## 选择机器 {#selection}

工具调用 `ctx.computer.of(agent, actor)` 时，服务先查当前 Agent 绑定的机器，没有绑定时使用会话路由的默认机器。基础默认名称为 `local`。同一群聊中共用 Agent 的成员因此会看到同一份工作区。

机器的选择与访问权限分开判断。`usable()` 根据场景允许的机器范围和执行主体检查可用性。代表调用者执行操作时，还需要对应的 `machine:<name>` 权限。技能目录、历史记录等内部操作也要遵守路由限定的机器范围。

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

`ComputerService` 维护两个映射。`opened` 保存已经打开的机器，`pending` 保存还在进行中的打开操作。缓存键取决于后端声明的作用域。

```ts
const session = kind.scope === 'session' ? sessionOf(agent) : undefined
const key = session === undefined ? name : `${name}:${session}`
```

同一键的并发请求等待 `pending` 中已有的 Promise。后端打开成功后，服务将会话关联到已缓存实例，再返回带有当前 Agent 上下文的接口。

## 后端 {#backends}

- `computer-local` 在实例所在机器上工作，默认工作目录由数据目录下的 `agents-work` 解析得到。
- `computer-ssh` 通过 SSH 在远端文件系统和进程环境中执行操作。传给命令的工作目录按远端路径解释。
- `computer-e2b` 管理远端沙箱。对按会话打开的环境，运行时可以读取已保存的沙箱标识，交给后端尝试恢复。

不同后端由插件注册。机器名称存在、相应的后端已经加载、调用者有权使用该机器，是打开环境时分别检查的条件。

## 文件版本回退 {#history}

启用 `computer-history` 后，受跟踪的文件操作会记录路径和修改前后的内容信息。执行撤销时，服务需要区分原始内容、工具写入后的内容和当前磁盘上的内容。

撤销时，当前文件摘要与工具写入后的摘要一致才可还原先前的内容。用户在工具执行后再次编辑过的文件可能触发版本冲突。`/undo` 分别返回已恢复的文件和冲突路径。

源码见[机器服务](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/computer/computer/src/index.ts)、[路由配置](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/computer/computer/src/routing.ts)和[文件历史](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/computer/computer-history/src/service.ts)。
