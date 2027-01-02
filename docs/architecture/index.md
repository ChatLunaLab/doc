# 架构总览 {#architecture}

ChatLuna v2 是基于 Cordis 4 的智能体运行框架。Satori 将平台消息转换为统一的事件对象，Koishi 提供中间件和指令系统。ChatLuna 负责将消息路由到会话，执行 Agent 回合，并将回复投递到来源平台。

## 系统结构 {#structure}

每个实例在独立的 Node.js 进程中加载插件。插件通过 [Cordis 上下文](./context)访问服务和管理资源。网页聊天和即时通信平台共用同一套消息处理逻辑。

```mermaid
flowchart TD
  P[平台适配器] <--> C[聊天服务 ctx.chat]
  W[网页聊天] <--> C
  C --> R[路由服务 ctx.chatluna.routing]
  C <-->|批量输入 / 回复| A[AgentInstance]
  A <--> H[会话日志 Session]
  A --> E{执行引擎选择运行时}
  E --> L[内置循环 loop]
  E --> X[自定义运行时]
  L <--> M[模型服务 ctx.ai]
  L <--> T[工具服务 ctx.tools]
```

## 执行流程 {#execution}

一次平台事件对应一个 Satori `Session`。多条消息可以合并为一次输入批次，进入同一个 Agent 回合。下图展示一次包含工具调用的回合。

```mermaid
sequenceDiagram
  participant C as 聊天服务
  participant A as Agent
  participant M as 模型
  participant T as 工具服务
  C->>A: receiveAll(inputs)
  A->>M: 提示词、消息和工具声明
  M-->>A: tool-call
  A->>T: 提交工具调用
  T-->>A: 工具结果
  A->>M: 追加调用记录及结果
  M-->>A: 回复内容
  A-->>C: 投递回复
```

1. **接收消息**　`ctx.chat` 接收平台事件，读取 `ctx.chatluna.routing` 解析出的[场景规则](./routing)，决定[是否唤醒](./activation)及[如何合并输入](./queue)。
2. **打开会话**　`ctx.conversations` 根据[会话键](./conversations)找到当前日志。`ctx.agents` 复用已有 Agent，或打开日志并挂载[执行引擎](./engine)。
3. **执行回合**　引擎绑定的[代理运行时](./engine#runtime)执行一轮对话。内置的 [Agent 循环](./agent-loop)按步骤组装[提示词](./prompts)、历史和工具声明，调用 [`ctx.ai`](./models)。本例中，第一步产生[工具调用](./tools)，通过[权限检查](./permissions)后执行。第二步的模型请求包含此次调用及其结果。
4. **发送回复**　聊天服务将生成的内容转换成[平台消息](./delivery)，按平台能力发送、拆分或编辑。

## 源码结构 {#source}

`packages/` 包含内核服务、协议和内置应用。`plugins/` 包含可选插件和扩展包。两者按功能分目录。例如，`packages/compaction/core` 定义压缩接口，`plugins/compaction/compaction-auto` 实现自动触发策略。

- [启动器](./boot)负责创建和监管实例进程。[桌面客户端](./desktop)复用同一个启动器，通过 [HTTP 和事件流](./server)连接实例。
- [子代理](./subagents)、[后台任务](./background)和[定时任务](./tasks)分别管理委派执行、异步结果和后续唤醒。
- [会话存储](./storage)提供[请求重建](./reconstruction)所需的数据。[轨迹](./traces)记录每次执行的调用关系、耗时和用量。

主调用路径见[ChatService](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/service.ts)、[ChatDispatch](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/chat/core/src/dispatch.ts)、[AgentInstance](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/agent/core/src/runtime/instance.ts)和[AIService](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/ai/runtime/src/service.ts)。
