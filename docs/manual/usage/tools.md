# 工具

工具让模型能够读写文件、执行终端命令、联网检索、运行代码沙箱并修改自身配置。「工具」页面（`/tools`）集中管控工具可见性与审批策略，「联网搜索」页面（`/search`）管理全局搜索来源。

## 内置工具

ChatLuna 按职责拆分工具插件，随对应扩展包按需启用：

| 工具名 | 所属插件 | 能力说明 |
| :--- | :--- | :--- |
| `fs_read` / `fs_write` | `@chatluna/fs-tools` | 读写当前对话绑定工作区的文件（支持大图片与音视频上限控制） |
| `bash` | `@chatluna/bash-tool` | 在绑定工作区执行 Shell 命令，自动拆分子命令并按风险等级触发审批 |
| `read` / `write` / `edit` / `glob` / `grep` / `todo` | `@chatluna/coding-tools` | 编码引擎专用工具集，`edit` 强制「先读后改」哈希校验，`todo` 同步至 WebChat 计划面板 |
| `web_search` / `web_fetch` | `@chatluna/web-tools` | 按全局配置执行联网搜索与网页正文提取（15 分钟缓存，支持指定阅读模型） |
| `run_code` | `@chatluna/code-tool` | 在隔离的 QuickJS Worker 沙箱中执行 TypeScript 代码，统一调用 `tools.*` 与 `chatluna.*`，支持审批暂停恢复 |
| `draw` | `@chatluna/draw` | 调用 `@draw` 模型生成图像并写入文件存储 |
| `show_widget` | `@chatluna/widgets` | 在隔离 iframe 中渲染交互式 HTML/SVG 图表、计算器与原型界面 |
| `chatluna` | `@chatluna/tool-config` | 自配置元工具，按需通过 `chatluna.describe(group)` 读取类型声明后调用管理函数，写操作需主人确认 |

此外，`@chatluna/tts` 与 `@chatluna/voice` 在接入 `@speak` 模型后提供 `/tts` 指令与 `<voice>` 语音合成元素。

## 工具策略

在「能力 → 工具」（`/tools`）中，可以按插件、规则或加载方式筛选所有已注册工具（含 MCP 工具），调整英文/中文描述及全局默认放行等级（0–5 级）。

![工具管理界面](/webui/tools.png)

每个工具支持三种执行策略，也可在「对话设置 → 能力」按场景规则覆写：

- **自动（`allow`）**：按权限等级规则直接执行。
- **询问（`ask`）**：每次执行前弹窗或发消息请求确认（4 级及以上管理员默认免询问；若未加载审批服务则直接拒绝）。
- **禁用（`deny`）**：对模型完全隐藏，模型无法查看参数或发起调用。

## 加载控制

### 工具搜索延迟加载

直接把几十个工具的完整 Schema 塞进每次请求，会显著膨胀提示词并抬高 Token 费用。ChatLuna 默认启用 `@chatluna/tool-search`（`crowded` 策略：当可见工具定义超过 `12,000` token 时自动将 MCP 等工具转为延迟加载；也可切换为 `allowlist` 仅保留白名单常驻）：

- **原生延迟加载**：使用 Anthropic 或 OpenAI Responses 等支持原生延迟的接口时，延迟工具以 `defer` 标记传出，不计入缓存前缀，由模型先检索再直接调用。
- **代理检索加载**：使用其他模型（如 DeepSeek、通用兼容接口）时，延迟工具不随请求发送，模型先调用 `tool_search`（BM25 或 `/正则/`）查找工具说明，再经 `tool_invoke` 代理执行。

在 `/tools` 详情抽屉中，可为任意工具单独覆盖为「常驻」或「按需加载」。

### 大输出溢出落盘

当工具返回的纯文本超过 `@chatluna/tool-spill` 的阈值（默认 `32,000` 字符）时，系统只在对话历史中保留前 `4,000` 字符的头部摘要与提示标记，完整输出自动写入工作区的 `.chatluna/tool-output/<tool>-<callId>.txt`，由模型按需用 `fs_read` 分段翻阅，避免单次大日志撑爆上下文窗口。

## 联网搜索

进入「能力 → 联网搜索」（`/search`），可全局控制 `web_search` 与 `web_fetch` 的后端来源与回退顺序（该配置全局生效，无需在每条场景规则重复设置）。

![联网搜索配置界面](/webui/search.png)

- **来源模式**：
  - **自动**：启用所有已注册的可用搜索来源（包括后续新增），按注册顺序依次回退。
  - **自定义**：手动勾选启用的来源（如 `google`、`xai`、`x`、`openai`、`anthropic`、`deepseek`、`local`），并拖拽调整回退优先级。
  - **停用**：关闭全部联网搜索与网页抓取（含已缓存页面）。
- **优先使用模型原生搜索**：开启后，当未为来源编写自定义说明且当前对话模型自带服务端搜索能力时，直接交给模型原生搜索，省去一次工具往返。
- **DeepSeek 工具与独立搜索模型**：启用 `@chatluna/deepseek-tools` 可接入 DeepSeek 官方 `/v1/tools/search` 与 `/v1/tools/fetch`（同时可选启用 `deepseek-tts` 与 `deepseek-asr`）；对于模型搜索来源，可在来源配置中选择独立模型或留空跟随 `@search` 角色。
- **网页阅读模型**：抓取长网页后需要按问题提炼正文时所使用的模型，默认使用 `@small`。

## 下一步

- [技能](/manual/usage/skills)：用可复用的 Markdown 技能包扩展工具操作流程。
- [MCP](/manual/usage/mcp)：接入外部 MCP 服务，将第三方能力导入工具目录。
- [权限](/manual/usage/permissions)：细化 0–5 级权限规则、目录白名单与高危命令拦截。
