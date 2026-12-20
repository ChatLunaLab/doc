# 从 v1 迁移 {#migrating-from-v1}

如果你正在 Koishi 中使用 ChatLuna，可以先让原来的机器人照常运行，在另一个目录里[安装 ChatLuna v2](../starter/)。v2 是基于 Cordis 4 的独立应用，需要自己的配置和数据库。更新 Koishi 里的插件只会更新 v1。

:::warning v1 的房间无法迁移到 v2
房间、房间成员、群与房间的绑定关系，以及已有的会话和聊天记录都无法导入 v2。即使你使用同一个机器人账号，在同一个群里选了同一份预设，v2 也会从一段新对话开始。

你可以把旧的对话和伪装预设转换成 Markdown，继续使用原来的人设。模型、群聊规则、权限和长期记忆需要在 v2 中重新设置。
:::

## 保留旧对话 {#keeping-conversations}

如果你只想日后还能翻看某段对话，可以趁 v1 还在运行，进入那段对话，依次发送以下指令。这里以 v1.4.5 为例，请按你的 Koishi 配置加上指令前缀。

```text
chatluna.current
chatluna.export
```

第一条指令用来确认当前会话。第二条会把它导出为 Markdown，保存在 Koishi 项目的 `data/chatluna/export/` 下。打开文件就能阅读聊天记录，也可以从文件开头查到当时使用的模型和预设。

如果还想回到 v1 继续聊天，请保留完整的 Koishi 项目和数据库。备份本地文件前先停止 Koishi，连同 `koishi.yml`、`.env`、依赖锁文件和整个 `data/` 目录一起复制。用到了外部数据库或向量库时，还需要单独备份它们。备份完成后就可以重新启动 v1。

:::details 我已经在 v1 里迁移过房间了，还需要导出吗？
v1 的房间迁移会把旧房间和消息整理成 v1 的会话、成员权限和绑定记录。这些数据仍然保存在 Koishi 使用的数据库里。只要保留了原实例和数据库，就可以在 v1 里查看。要脱离 Koishi 阅读，才需要另外导出。

v1 的会话归档目录 `data/chatluna/archive/` 中也可能有 `conversation.json` 和 `messages.jsonl.gz`。和上面导出的 Markdown 一样，这些文件都无法恢复成 v2 会话。
:::

## 在 v2 中配置模型 {#setting-up-models}

在 v2 的初始化向导中添加原来使用的[模型提供商](../usage/models)。如果你用的是 v1 的 `openai-like` 插件，可以从它的 `apiKeys` 配置中找到密钥和对应的接口地址。在 v2 中选择「自定义提供商」，分别填入这两项，再选择模型。

先在内置的[聊天窗口](../usage/chat)里发一条消息。这样，你可以在接入原来的机器人之前，先试用模型和接下来要转换的预设。

## 转换预设 {#converting-presets}

在 **Koishi 项目目录**下找到自己写过或改过的预设。两个插件把它们放在了不同的地方。

- 对话预设保存在 `data/chathub/presets/`。
- `chatluna-character` 的伪装预设保存在 `data/chathub/character/presets/`。

把需要的文件复制到 **v2 实例目录**下的 `data/chatluna/presets/`。如果两个目录中都有 `default.yml`，先给副本起不同的文件名，比如 `editor.yml` 和 `photo.yml`。转换时会沿用文件名，生成 `editor.md` 和 `photo.md`。

打开「配置 → 预设」，找到带有 `v1` 标记的卡片。点击右下角的「…」，选择「迁移到 v2」。页面右上角的「导入」只接受可以直接写入的格式，旧版 YAML 需要先按上面的步骤复制到预设目录。

![在「中文校对」预设的菜单中选择「迁移到 v2」](/webui/migration-menu.png)

如果没看到卡片，请检查[实例目录](./backup#instance-directory)是否正确，以及相应的插件是否已启用。`@chatluna/preset-v1` 读取 v1 对话预设，也能识别以 `.txt` 保存的 YAML。`@chatluna/character` 会从 `.yml` 或 `.yaml` 中识别包含 `nick_name`、`input` 和 `status` 的伪装预设。

### 对话预设 {#chat-presets}

点击「展开」可以比较转换前后的内容。比如，下面这份「中文校对」只给模型提了一个要求。

```yaml [editor.yml]
keywords: [中文校对]
prompts:
  - role: system
    type: personality
    content: 只改错别字，保留原文的语气。
format_user_prompt: '{prompt}'
```

转换后，`keywords` 留在文件开头，`system` 消息成了 Markdown 正文。`format_user_prompt` 则移到了 `@input` 区块，`{prompt}` 仍然代表用户发来的原文。

![展开「中文校对」的转换结果，红色是原来的 YAML，绿色是生成的 Markdown](/webui/migration-preview.png)

确认结果后，点击这一项下方的「迁移」。ChatLuna 会把原件备份为 `editor.v1.yml`，并写入 `editor.md`。如果同名的目标文件或备份已经存在，请先核对文件内容，给待转换的副本换个名字再试。

旧预设里的世界书 (`world_lores`)、作者注释 (`authors_note`) 等字段会以注释保留在生成的文件里。模型读不到这些注释。请对照原件，把仍然需要的设定补进正文，并在「预览」中检查[变量](../usage/presets#variables)的替换结果。

:::tip 需要模型参与吗？
默认的转换在本地完成。如果勾选「使用模型润色转换结果」，ChatLuna 会把原预设和转换结果一并发给你选择的「辅助模型」。
:::

### 伪装预设 {#character-presets}

再来看一份伪装预设。下图中，小澄的昵称从 `nick_name` 移到了 `nick`，让她暂时保持安静的关键词从 `mute_keyword` 移到了 `mute`。原来写在 `input` 里的历史消息和状态由 v2 的伪装引擎提供。

![小澄的伪装预设转换成 Markdown，心情的初始值为平静](/webui/migration-character.png)

注意 `status` 中的 `initial`。它来自预设里写的初始值「平静」。v1 运行时记录的心情、对不同群友的好感度等数据都不会随预设迁移。

如果转换结果显示「待确认引擎」，「引用」一栏会列出使用这份预设的 v2 规则数量。点击「展开」，可以选择是否同时将引用它的规则切换到[伪装引擎](../usage/characters#using-a-character)。

## 重新设置群聊 {#configuring-groups}

假设你原来在 v1 里为天文社建了一个房间，选用了小澄的人设，并让群友共用一段对话。在 v2 中，我们可以直接为天文社设置一条[场景规则](../usage/rules)。

1. 在 Koishi 中断开原来机器人的平台连接，再到 v2 的「配置 → [聊天平台](../usage/adapters)」中接入这个账号。
2. 打开「配置 → 对话设置」，点击「切换会话 → 群聊」。选择这个机器人和天文社。手动填写时，请使用平台上的群号，v1 的房间号在这里无效。
3. 在「基本」中，将「对话引擎」设为「伪装」，「人设」选为刚转换的小澄。切换到「回复」，设置[何时参与群聊](../usage/groupchat)，然后保存。

默认情况下，群成员共用一段对话。如果原来用的是 `defaultGroupRouteMode: personal`，可以在「高级 → 对话记录」中把「对话共享方式」改为「每人单独一段」。

几个群以前共用一个房间怎么办？你可以同时选中这些群，让它们共用一条规则。这样以后只需改一次人设。**共用规则的群默认仍各自保留聊天记录**。如果还需要跨群共用上下文，请了解[按分组模板共享对话](../usage/groupchat#sharing-a-conversation)。

## 切换后的检查 {#after-switching}

用个人账号私聊机器人，发送 `/help`，然后[绑定实例所有者](../usage/adapters#binding-an-owner)。Koishi 的用户等级和原房间的管理员名单都需要按新的[权限](../usage/permissions)重新分配。

接着，在群里 @ 一次机器人。打开[轨迹](../usage/observability)，看看这一轮实际用了哪个模型和人设。如果希望它还记得社团每周的活动时间，可以在「能力 → [记忆](../usage/memory)」中选中天文社，点击「新建」补上这条约定。原来用到的[工具](../usage/tools)和[定时任务](../usage/automation)也需要重新配置。

如果需要回到 v1，先断开 v2 的平台连接，再在 Koishi 中重新启用原来的适配器。两个版本的记录各自保存在原来的数据库中。
