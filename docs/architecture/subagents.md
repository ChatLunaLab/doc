# 子代理 {#subagents}

`ctx.chatluna.subagents` 管理委派任务。一次委派由任务内容、执行配置 (`profile`)、父 Agent 和运行选项组成。内置后端创建独立的 Agent 和会话日志，外部后端则把任务交给对应的执行程序。

```mermaid
flowchart TD
  P[父 Agent 发起委派] --> R[解析后端及委派深度]
  R --> V[检查后端能力和调用权限]
  V --> I[构造任务输入]
  I --> L[本地 Agent]
  I --> E[外部执行程序]
  L --> S[独立会话日志]
  S --> O[返回运行结果]
  E --> O
```

## 创建运行实例 {#run}

`SubagentService.run()` 先根据场景设置确定可用后端与模型范围，再检查委派深度。没有显式指定后端时，使用允许列表中排在最前面的可用后端。默认模型角色为 `@medium`，路由可以覆盖它。

委派深度记录在会话头的 `delegationDepth` 中。默认深度上限为 4，当前深度达到上限时，服务拒绝继续创建下一级任务。这里限制的是父子关系的深度，同一个父 Agent 发起的多个并列任务属于同一层。

## 上下文继承 {#inheritance}

`profile.inherit` 控制创建子会话时附带的输入。

- `none` 是默认值，只传递任务本身。
- `summary` 使用压缩服务生成父对话摘要，将摘要放在任务之前。缺少压缩服务时，记录警告并只传任务。
- `fork` 读取分界点之前的对话，将用户和助手的可用文字整理为对话记录。

`inherit: 'fork'` 将父会话的用户和助手文本转换为一条快照消息，写入独立的子会话。`origin.root`、`origin.from` 和 `origin.run` 记录委派来源。

服务直接调用 `run()` 时，默认只传任务。`delegate` 工具另有自己的默认值。显式选择 `coding` 引擎时使用 `none`，其余情况使用 `fork`。父会话的工具参数、工具结果和内部通知不在文本快照中。子任务需要这些数据时，调用方应在任务输入中显式提供。

## 本地引擎 {#local-engine}

`openChildRun()` 通过引擎服务取得 `runtime` 和 `capabilities`，再在子代理上下文中挂载所选引擎。`profile.tools` 可以继续缩小可用工具的范围。达到委派深度上限时，服务会移除 `delegate` 和 `delegate_list`。

委派时还可以为子代理指定[默认工作目录](./computer#working-directory)。同一项目中的两个子代理可以分别在 `client` 和 `server` 下检索文件，父代理的工作目录保持独立。

## 生命周期 {#lifetime}

`once` 表示一次性任务。`session` 允许继续向同一运行实例发送输入，后续输入可以利用子会话中已经取得的结果。运行实例内部会按顺序处理追加请求，避免两次输入同时修改同一个子会话。

本地运行实例创建后，父会话会写入 `subagent/run` 标记，保存运行编号、子会话 ID、模型、引擎、执行机器和工作目录等信息。`continuable()` 从这些标记读取最近的记录。即使运行实例已经释放，`get()` 也可以根据标记重新打开仍有内容的子会话。旧标记未记录 `lifetime` 时按 `session` 处理。

外部后端只接受一次性任务。`profile.engine` 由本地后端处理。要求结构化输出时，服务会先检查所选后端是否声明了相应支持。已安装哪些外部后端和当前会话允许使用哪些后端，是两项独立条件。

子任务的执行环境和身份从委派信息中解析。父级来源会记录在权限上下文里，后续工具仍按[当前调用主体](./permissions#principal)授权。

源码见[子代理服务](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/subagent/subagent/src/service.ts)、[运行配置](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/subagent/subagent/src/types.ts)、[子代理创建](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/subagent/subagent/src/spawn.ts)和[外部后端](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/subagent/subagent/src/external.ts)。
