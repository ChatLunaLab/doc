# 常用指令 {#command-reference}

这里使用默认的 `/` 前缀和内置别名。各个插件会在启用时注册自己的指令，你可以通过 `/help` 查看当前聊天中的可用指令。要调整别名和权限，请参阅[指令](./commands)。

## 查看会话状态 {#status}

发送 `/chatluna.status` 可以查看当前会话的编号、运行状态、待处理消息数和使用的模型。如果你要到[轨迹](./observability)中查找这段对话，可以直接搜索这个编号。

所有者还可以使用 `/chatluna.routes` 列出活跃的会话和对应的执行引擎。这条指令默认隐藏。

## 切换模型 {#switching-models}

发送 `/chatluna.model` 可以查看当前模型。在后面加上提供商和模型的名称，就可以切换当前会话使用的模型：

```text
/chatluna.model openai/gpt-4o-mini
```

将示例中的名字换成你已接入的[模型](./models)。这里用 `/` 分隔提供商和模型名，修改从下一次请求开始生效。查看和切换都默认需要 3 级权限。

## 停止回复 {#stopping-a-reply}

`/stop`（`/chatluna.stop`）默认需要 3 级权限，可以中止正在生成的回复或取消延迟唤醒。要中止其他人发起的回复，你的权限等级还需要达到发起人的等级。已经交给[后台任务](./background#stopping-a-task)的工作可以在任务详情里单独停止。

如果你只是想问问进度，启用旁路追问后，可以发送 `/chatluna.btw 现在处理到哪里了？`。机器人会单独回答这个问题，继续原来的工作。

## 管理会话 {#conversations}

下面这些操作默认需要 3 级权限。你可以根据想保留多少上下文来选择：

- `/new`（`/chatluna.new`、`/chatluna.clear` 或 `/clear`）开启新对话并保留旧会话。加上 `-c` 可以跳过最近的群聊记录。
- `/chatluna.session.fork` 从当前对话创建一个分支。接下来的消息会进入新分支，旧会话仍可查看。
- `/归档`（`/chatluna.archive`）将当前会话设为只读，并开启一段新对话。要继续旧会话，需要先恢复它。
- `/compact`（`/chatluna.compact`）在原会话中[压缩上下文](./compaction)，保留最近的对话和较早消息的摘要。

所有者可以在私聊中发送 `/new -g 群号`，为指定群开启新对话。这个用法适用于[群成员共用一段对话](./groupchat#sharing-a-conversation)的情况。

## 绑定账号 {#accounts}

用个人账号私聊机器人，发送 `/bind 绑定码`（`/chatluna.bind`）可以[绑定所有者](./adapters#binding-an-owner)。要重新进入初始化引导，所有者可以在私聊中发送 `/setup`（`/chatluna.setup`），或用 `/setup persona` 直接[配置人设](./presets#writing-with-ai)。

`/link`（`/chatluna.link`）用于[关联不同平台的账号](./adapters#跨平台统一身份)。`/link -l` 列出已关联的账号，`/link -r` 解除当前账号的关联，`/link -c` 作废还在有效期内的绑定令牌。

使用 QQ 官方机器人时，还可以用 `/qb 号码`（`/chatluna.qq.bind`）补充显示名称。在群里填群号，在私聊里填自己的 QQ 号。这个号码只用于显示。

## 封禁和解封 {#moderation}

`/封禁`（`/chatluna.ban`）和 `/解封`（`/chatluna.unban`）默认需要 3 级权限。你可以封禁等级不高于自己的用户。下面的例子只在当前群封禁一名用户 30 分钟。发送时，请用聊天平台的 @ 功能选中对方。

```text
/封禁 @用户 -g -t 30m
```

省略 `-t` 时封禁长期有效。省略 `-g` 时，封禁范围会扩大到这个用户在该平台上的其他聊天。要提前解除上例中的群内封禁，发送 `/解封 @用户 -g`。

## 使用扩展功能 {#extensions}

### 记忆和角色 {#memory}

`/记住 内容`（`/chatluna.memory.add`）会把这条[长期记忆](./memory)记在你名下。`/忘记 内容`（`/chatluna.memory.forget`）会归档匹配的记忆，并添加一条以后不再记录类似内容的规则。省略内容时，以最近记下的一条为准。加上 `-g` 可以管理当前会话的记忆，默认需要 3 级权限。

使用伪装时，`/think`（`/chatluna.think`）会显示最近一次回复的[内心活动](./characters#inner-monologue)。要查看更早的回复，可以引用那条消息发送指令，或用 `/think -n 2` 查看倒数第二次。默认需要 3 级权限。

### 图片和语音 {#media}

`/生图` 和 `/draw` 是 `/chatluna.draw` 的别名，可以用 `-m` 或 `--model` 为这次绘图[指定模型](./media#image-generation)，选项写在图片描述前。`/说` 和 `/tts` 是 `/chatluna.tts` 的别名，后面接要朗读的文字。用 `/chatluna.tts.voices` 可以查看可选音色。如何使用参考图和指定语气，详见[多媒体](./media)。

### 定时任务 {#schedules}

`/chatluna.schedule` 列出当前频道的[定时任务](./automation)。创建提醒时用 `/chatluna.schedule.add`。要暂停一个任务，在 `/chatluna.schedule.pause` 后加上任务 ID。将 `pause` 换成 `resume`、`fire` 或 `remove`，可以继续、立即触发或取消任务。

### 文件和插件 {#files-and-plugins}

`/chatluna.undo` 可以[撤销最近的文件修改](./machines#undo)，加上 `-t` 撤销本轮的全部修改。`/chatluna.creator.off` 用来[退出创作模式](./creator#exiting-creator-mode)。这两条指令默认都需要 3 级权限。
