# 外部能力接入 {#skills-and-mcp}

技能将说明、参考资料和脚本组织成一个可按需读取的包。MCP 服务则通过协议列出可调用的工具。两者都可以改变模型在当前会话中可用的能力，但进入请求的内容和加载时机不同。

## 技能目录 {#skills}

`ctx.skills` 管理技能来源、可见范围和文件读取。技能插件在步骤开始前准备当前 Agent 可见的技能目录。模型可以先根据名称和描述选择技能，再通过 `skill` 工具取得完整的 `SKILL.md` 正文。

```json
{ "name": "translation", "file": "references/terms.md" }
```

指定 `file` 时，工具读取技能包中的相对路径。`skill://translation/` 标识的是宿主上的技能包。当前[执行环境](./computer)可能在另一台机器上，因而不能假定工作区文件系统中也存在同一路径。

设置页通过 [`inspect()`](/api/skills#inspect) 预览技能。模型调用 `read()` 读取主文件时，技能服务才会为当前 Agent 激活所需的环境变量。

在远程机器上运行宿主技能的脚本时，`skill_run` 可以上传技能包，并按内容摘要复用已经上传的版本。上传目录按执行环境配置，默认为 `/tmp/chatluna-skills`。读取说明、取得技能凭据和执行脚本有各自的权限要求。脚本执行使用 `exec` 动作，目标中会标出相应的技能和脚本。

## MCP 工具的注册 {#projection}

```mermaid
flowchart TD
  S[MCP 服务目录] --> L[列举远端工具]
  L --> V{允许模型访问}
  V -->|否| X[跳过模型注册]
  V -->|是| C[转换输入构型]
  C --> N[规范化公开名称]
  N --> D{名称冲突}
  D -->|是| X
  D -->|否| T[注册本地工具]
  T -->|调用时| R[按远端原名执行]
```

`ctx.mcp` 管理服务连接和工具目录。连接成功或工具列表刷新后，服务会公布一份工具快照。`mcp-tools` 监听 `mcp/servers-change`。事件携带 `id` 时，插件只读取 [`ctx.mcp.toolsOf(id)`](/api/mcp#tools-of)。省略 `id` 时，插件会检查所有已注册或曾提供工具的服务器。

`ToolProjection` 在 `ctx.tools.batch()` 中比较新旧定义。名称、描述、输入构型、界面声明和超时时间都相同的工具可以保留原有注册。

```text
服务 ID      docs
远端工具名   search
公开工具名   mcp__docs__search
```

公开名称由服务 ID 和远端工具名组成。如果两个服务生成了相同的公开名称，先注册的工具生效。它被移除后，插件会尝试注册其他服务里等待这个名称的工具。工具声明的可见范围如果只包含应用界面，模型的工具目录里也不会出现它。

注册时，插件检查远端的 JSON Schema，并转换成 ChatLuna 的参数构型。无法支持的定义会被跳过。执行时，包装后的工具再用原始服务 ID 和工具名调用 `ctx.mcp.callTool()`，同时传递当前工具调用的取消信号。

## 工具可见性 {#visibility}

连接收到 `notifications/tools/list_changed` 时，即使服务仍在线，也会重新获取工具列表。刷新期间再次收到通知会在当前请求完成后补查一次。只有当前连接的结果才能更新缓存。刷新成功后触发 [`mcp/servers-change`](/api/plugin-events#mcp-servers-change)。

服务连接状态、工具可见范围、构型兼容性和名称冲突共同决定注册结果。已注册的工具仍可能由[延迟加载策略](./tools#discovery)推迟到模型主动检索时再提供。

对应的实现见[技能服务](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/skill/skill/src/service.ts)、[技能读取与执行](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/skill/skill/src/tool.ts)、[MCP 连接](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/mcp/mcp/src/connection.ts)和[MCP 工具注册](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/mcp/mcp-tools/src/projection.ts)。
