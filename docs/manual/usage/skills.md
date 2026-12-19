# 技能

技能（Skill）是一组按标准格式编写的可复用操作指南（`SKILL.md`）及其配套脚本和参考资料。相比把大段操作规范硬塞进系统提示词，技能支持按需读取、目录热发现与工作区覆盖，让智能体只在需要时加载对应流程。

## 目录结构

一个技能就是一个文件夹，核心入口为包含 YAML frontmatter（`name`、`description` 及可选 `env` 声明）的 `SKILL.md`，旁边可附带 `references/` 文档与 `scripts/` 可执行脚本。

系统从两类目录发现技能并处理同名遮蔽：

| 来源类型 | 默认路径 | 优先级与特点 |
| :--- | :--- | :--- |
| 宿主技能（`host`） | `data/chatluna/skills/` 及配置的 `hostDirs` | 全局共享（默认 rank 400），模型目录中以 `skill://<name>/` 展示；远端工作区通过 `skill_run` 按哈希上传缓存运行脚本 |
| 工作区技能（`workspace`） | `<workspace>/.chatluna/skills/own/` 及 `workspaceDirs` | 归属当前工作区所在的智能体，始终留在执行机器本地，自动遮蔽同名宿主技能 |

同名技能在同一来源层内以 `rank` 较高者生效，被遮蔽的条目仍可在管理界面查看。

## 声明式环境变量

在 `SKILL.md` 的 frontmatter 中可以通过 `env` 声明普通配置项、加密密钥、默认值与必填项：

```yaml
---
name: notion-sync
description: 读取或同步 Notion 数据库条目。
env:
  NOTION_TOKEN: { description: Notion integration token, secret: true, required: true }
  NOTION_DB: { description: Default database id, default: '' }
---
```

- **密文保存与脱敏**：标有 `secret: true` 的变量在「技能 → 环境变量」填写后，使用共享 `SecretBox` 加密存入第一个宿主技能根的 `.skills-env.json`，WebUI 不回显明文；工具输出中若意外包含该密钥，系统会自动替换为 `[secret:NAME]`。
- **按会话激活**：模型通过 `skill` 工具读取该技能正文后，这些变量会在当前根会话激活并注入后续脚本执行；若缺少必填变量，读取结果会提示管理员先在控制台填写，不会要求用户在聊天框发送密钥。
- **权限控制**：读取技能正文与激活密钥分别检查「读取等级」（`skill:read:<name>`）与「密钥等级」（`skill:secrets:<name>`），也可在场景规则「能力 → 技能」按技能单独放行、禁用或关闭密钥注入。

## 渐进加载

开启目录注入后，提示词仅附带可见技能的名称与简短说明列表（`available_skills`，首轮之后仅发送增量变化）；模型确认需要时再调用 `skill({ name, file })` 读取正文或 `references/` 参考文档。

对于高频使用的核心技能，可在场景规则或「技能 → 配置」中将其设为「默认加载全文」，省去按需读取步骤（附件和参考文件仍保持按需读取）。

## 技能管理界面

进入「能力 → 技能」（`/skills`）可集中维护已安装技能并浏览在线市场：

![技能管理界面](/webui/skills.png)

- **已安装**：按来源分组或按优先级排序，在右侧抽屉的「预览」「源码」「文件」「环境变量」「配置」「关于」标签页中直接编辑 `SKILL.md`、增删支持文件、配置加密环境变量或调整读取/密钥等级。
- **新建与导入**：点击「新建技能」在线编写模板，或点击「导入技能」拖入 `SKILL.md`、整个技能文件夹、`.zip` 压缩包，以及输入 GitHub 仓库链接直接导入。
- **技能市场**：切换到「市场」标签页搜索 `skills.sh` 收录的公开技能，支持一键安装与增量更新（更新时若检测到你本地修改过文件，会自动保留修改副本）。

## 技能自进化

安装可选插件 `@chatluna/skill-forge` 后，智能体可以在对话中自行沉淀工作经验（通过 `chatluna` 工具调用 `skills.*` 函数）：

- **工作区起草与校验**：通过 `skills.fork` 将宿主技能复制到工作区 `own/`，使用 `skills.edit` 编写或修改（强制「先读后改」校验），再运行 `skills.check` 执行格式与 `plugin.ts` 影子试跑校验。
- **受控发布与回滚**：调用 `skills.publish` 发布回宿主目录前需要主人审批，覆盖同名宿主技能前会自动保留 `.history` 快照，支持通过 `skills.diff` 对比差异或 `skills.rollback` 回滚版本。
- **自动提议（`@chatluna/skill-forge-auto`）**：开启后监听智能体步骤结果，当同类工具报错达到阈值（默认 `600` 秒内 `3` 次）或某技能被高频调用（默认 `10` 次）时，自动发出新技能草稿提议或直接草拟到 `own/` 目录等待人工审核。

## 下一步

- [工具](/manual/usage/tools)：了解技能中调用的 `bash`、`fs_*`、`run_code` 与 `tool_search` 机制。
- [工作区](/manual/usage/machines)：配置本地、SSH、Docker 或 E2B 远端机器以运行工作区技能。
- [权限](/manual/usage/permissions)：管理主人审批链与技能密钥访问等级。
