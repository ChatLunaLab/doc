# 常见问题 {#frequently-asked-questions}

## 使用 ChatLuna 需要安装 Koishi 吗？ {#koishi}

ChatLuna v2 可以独立运行。它基于 Cordis 4，内置了管理模型和插件的[控制台](/manual/usage/webui)，也提供了可以直接和模型对话的[聊天窗口](/manual/usage/chat)。

如果你已经在 Koishi 里安装了 ChatLuna，使用的就是 v1。这个版本的使用说明可以在 [v1 文档](https://v1.chatluna.chat)中找到。

## 原来的房间能带到 v2 吗？ {#v1-rooms}

不能。v1 的房间、成员、绑定关系和历史对话都保留在旧实例里。你可以导出聊天记录供日后阅读，也可以把写过的对话和伪装预设转换为 v2 的 Markdown 预设。具体步骤见[从 v1 迁移](/manual/ops/migration)。

## 我需要会写代码吗？ {#getting-started}

不需要。安装[桌面客户端](/manual/starter/desktop)后，跟着[快速上手](/manual/quickstart)中的向导选择模型，就可以开始聊天了。接入聊天平台、编辑人设和安装插件都可以在控制台中完成。

ChatLuna v2 目前处于内测阶段。你可以通过[内测申请](https://wj.qq.com/s2/28498345/j60d/)获取相应的下载权限。

## 需要自己安装 Node.js 吗？ {#node-js}

桌面客户端的 Full 版和 Docker 镜像都自带 Node.js。Lite 版可以使用你电脑上已有的 Node.js，也可以在启动时下载。

如果你打算通过[命令行](/manual/starter/cli)或[源码](/manual/starter/source)运行 ChatLuna，请安装 Node.js 24 或更高版本。我们推荐使用 Node.js 26 LTS。

## 一定要购买模型的 API 服务吗？ {#local-models}

你可以在自己的电脑上运行模型。例如，如果你已经用 Ollama 下载了一个模型，就可以在 ChatLuna 中添加一个[自定义提供商](/manual/usage/models#local-models)，通过 Ollama 的 OpenAI 兼容接口使用它。

如果你使用的是在线服务，模型调用的费用和额度由相应的提供商决定。你可以在[用量统计](/manual/usage/usage)中查看各个模型的调用情况。

## 可以同时接入几个聊天平台吗？ {#platforms}

可以。同一个实例可以同时连接 QQ、飞书、钉钉、微信 ClawBot、Discord、Telegram 等平台，也可以在一个平台上连接多个机器人。打开「配置 → [聊天平台](/manual/usage/adapters)」，点击「显示更多」就能看到可连接的平台。

如果你想让 QQ 和飞书上的两个账号共用一个身份，可以在私聊中用 `/link` [关联账号](/manual/usage/adapters#跨平台统一身份)。

## 群里的人会看到我和机器人的私聊吗？ {#conversations}

默认情况下，群聊和私聊各有自己的对话记录。不过，机器人还可能通过[长期记忆](/manual/usage/memory#scopes)记住你的称呼，或通过[会话引用](/manual/usage/sessions)查阅其他对话。

要控制机器人在群里能读到哪些内容，可以为这个群单独设置[记忆的可见范围](/manual/usage/memory#scopes)和[工具权限](/manual/usage/tools#per-chat)。

## 关掉电脑后，机器人还能回复吗？ {#always-online}

这取决于 ChatLuna 运行在哪里。用桌面客户端运行本地实例时，可以勾选 `Close to Tray`，让机器人在关掉窗口后继续工作。电脑休眠或关机后，本地实例也就无法处理新消息了。

如果 ChatLuna 运行在常开的服务器或 NAS 上，你可以随时关闭连接它的浏览器或[桌面客户端](/manual/starter/desktop#remote-instance)。用手机管理同一个实例时，可以通过[局域网](/manual/ops/scenarios#remote-access)或[自己的域名](/manual/ops/deployment)访问控制台。

## 换电脑时怎么保留聊天记录？ {#backups}

停止本地实例，复制整个实例目录。默认的 SQLite 数据库在 `data/chatluna.db`，预设和附件等文件在旁边的 `data/chatluna/` 目录里。使用 Docker 时可以直接复制数据卷的内容。详见[实例备份](/manual/ops/backup)。

## 忘了控制台的访问令牌怎么办？ {#password}

如果你已经绑定了所有者，且机器人在线，可以在登录页选择「聊天验证码」，用机器人私聊发来的验证码登录。

要重置自动生成的口令，请点击「忘记口令？」并按提示操作。如果你在配置或环境变量中指定了口令，请[修改对应的设置](/manual/usage/webui#access-token)并重启实例。

## 可以让 ChatLuna 自己查找问题吗？ {#getting-help}

可以。用[所有者账号](/manual/usage/adapters#binding-an-owner)告诉机器人，问题出现在什么地方、什么时候发生。例如，在聊天窗口里问它：

> 刚才我在 QQ 的天文社群里 @ 了你两次，都没收到回复。帮我看看是什么原因。

借助内置的 `chatluna` [技能](/manual/usage/skills)，模型可以检查平台连接、场景规则和最近的日志。你也可以带着版本、安装方式和复现步骤来[讨论群](./contact)提问。
