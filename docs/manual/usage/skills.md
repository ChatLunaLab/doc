# 技能 {#skills}

如果你经常让机器人整理会议记录，可能每次都要交代一遍，先列出会议决定，再按负责人整理待办事项。我们可以把这些要求写进一个**技能** (Skill)，这样下次只要说「整理一下这份会议记录」就可以了。

## 编写一个技能 {#writing-a-skill}

启用 `@chatluna/bundle-skills` 后，打开「能力 → 技能」，点击「新建技能」。在「SKILL.md 内容」中填入以下内容：

```md [SKILL.md]
---
name: meeting-notes
description: 在用户要求整理会议记录时使用。
---

先列出会议决定，再列出待办事项。
每项待办注明负责人和截止日期，未提及的留空。
```

开头两个 `---` 之间的部分称为 *frontmatter*，使用 YAML 编写。`name` 是技能名，`description` 告诉模型**什么时候应该使用这个技能**。下面的 Markdown 正文则说明具体该怎么做。

点击「检查」。确认识别出的名称是 `meeting-notes` 后，点击「导入」。

![检查 meeting-notes 技能时识别出的名称和描述](/webui/skills.png)

现在，给机器人发一段会议记录，请它帮你整理。在[工具调用](./chat#tool-calls)中展开 `skill`，就能看到模型读取了哪个技能。

## 技能是怎样加载的？ {#loading-skills}

你可能已经注意到，我们在 `description` 里只写了使用场合。为什么还要单独写一段正文呢？

默认情况下，模型先看到的是一份技能目录，其中包含名称和描述。只有在它决定使用 `meeting-notes` 时，才会读取我们刚刚写下的两行要求。

如果几乎每次对话都会用到某个技能，打开它的「配置」，将「正文加载方式」改为「默认加载全文」即可。技能附带的参考文件仍然按需读取。

### 内置技能 {#built-in}

[在对话中修改配置](./customize)时，模型可以先加载 `chatluna`，再按任务读取相应的技能。例如，查询一个群的默认模型时，它可以先用 `chatluna-settings` 找到生效的设置，再用 `chatluna-models` 检查这个模型的能力。

其他内置技能也各有用途。

- `chatluna-character` 用于查找和编辑[伪装预设](./characters)、称呼和角色状态。
- `chatluna-capabilities` 介绍如何接入聊天平台、安装插件和管理工具权限。
- `chatluna-diagnostics` 用于检查回复失败的原因、查看用量和撤销配置修改。
- `chatluna-developer` 介绍如何在[创作模式](./creator)中编写插件。

这些技能及其参考文件随插件安装。即使实例无法访问文档网站，模型也能在本地读取它们。你可以直接说明想做的事，省去技能名。

### 附带参考文件 {#supporting-files}

假设会议纪要还有一份很长的格式样例。我们可以把它放到技能目录里，再在正文中写上「需要完整样例时，阅读 `references/example.md`」。

```text
meeting-notes/
├── SKILL.md
└── references/
    └── example.md
```

在「技能」页点击「导入技能」，就可以导入整个文件夹。这里也可以上传单个 `SKILL.md`、ZIP 压缩包，或从 GitHub 导入。在「市场」中还可以搜索和安装 [skills.sh](https://skills.sh/) 收录的技能。

从 GitHub 导入时，如果仓库中有多个技能，可以在扫描结果中选择要安装的几项。导入使用预览时的那次提交。要取得扫描后提交的改动，请重新扫描仓库。

### 更新从市场安装的技能 {#updates}

假设你在本地改过 `SKILL.md`，后来作者也更新了这份文件。更新技能时，ChatLuna 会保留你改过的 `SKILL.md`，把作者的新版本另存为 `SKILL.md.local`。你可以对照这两个文件，将需要的改动合并到 `SKILL.md` 中。

如果[技能检查](/api/skills#install)发现了错误，文件仍会保存在本地，技能会在全局范围内停用。

## 让 AI 帮你写技能 {#creating-skills-with-ai}

启用 `@chatluna/skill-forge` 后，可以请机器人把刚刚完成的工作整理成技能：

> 把刚才整理会议记录的步骤写成一个技能，先给我看看草稿。

机器人可以在[工作区](./machines)里起草和检查技能。发布到宿主目录前，ChatLuna 会请求所有者确认。要修改已有技能，也可以先复制到工作区，比较修改前后的内容，再决定是否发布。

可选的 `@chatluna/skill-forge-auto` 还可以在同类工具错误反复出现或某个技能频繁使用时，主动提议起草技能。

## 限制技能的使用范围 {#scope}

有些技能只适用于特定平台。例如，网页聊天会预加载 `intelligent-ui`，让模型知道如何编写[交互式回复](./chat#interactive-replies)。在群聊中，模型可以省去这部分说明。

编写自己的技能时，可以在 `SKILL.md` 顶部的 YAML 中加入以下两个字段，让它只在网页聊天中预加载。

```yaml
chatPlatforms: [web]
preload: true
```

在「对话设置 → 能力 → 技能」中，可以为某个群或私聊禁用指定技能。技能里提到的[工具](./tools)仍然遵守这个会话的权限设置。

手动管理文件时，放在 `data/chatluna/skills/` 下的技能可供多个工作区使用。只在某个项目中使用的技能，可以放到该工作区的 `.chatluna/skills/own/` 下。两处有同名技能时，优先使用工作区里的版本。

### 在远程机器上运行脚本 {#remote-scripts}

[工作区](./machines#remote-machines)在远程机器上时，`skill_run` 会把宿主机上的技能脚本和所需文件上传到远端。默认上传目录为 `/tmp/chatluna-skills`。如果运行账号不能写入这个目录，可以打开 `@chatluna/skill` 的[插件设置](./plugin-settings)，修改「远程脚本上传目录」。

### 环境变量 {#environment-variables}

如果技能附带的脚本需要访问外部服务，可以在 `SKILL.md` 开头声明它需要的环境变量：

```yaml
env:
  NOTES_TOKEN:
    description: 会议记录服务的访问令牌
    secret: true
    required: true
```

在技能的「环境变量」中填写实际的值。标为 `secret` 的值会加密保存。模型读取技能正文后，获准使用的变量会传给当前会话后续运行的脚本。你也可以在「对话设置」中关闭「使用密钥」，同时保留读取技能说明的权限。
