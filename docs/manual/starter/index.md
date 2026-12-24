---
footer: false
---

# 选择安装方式 {#installation}

如果你已经在用 Codex 或 Claude Code，可以直接[让 AI 帮你部署](./ai-deploy)。选择「服务器」或「本机」，把对应的提示词复制给它。它会检查运行环境、启动 ChatLuna，并告诉你如何打开控制台。

在个人电脑上运行 ChatLuna 最简单的方式是安装[桌面客户端](./desktop)。完整版 (Full) 自带运行环境，第一次打开时就会引导你配置模型。

对于需要全天在线的机器人，我们推荐用 [Docker](./docker) 将 ChatLuna 部署到服务器或 NAS 上。部署好后，你既可以在浏览器中打开控制台，也可以用桌面客户端连接到同一个实例。

:::info 参与内测
ChatLuna v2 目前处于封闭内测阶段。请填写[内测报名问卷](https://wj.qq.com/s2/28498345/j60d/)，申请获取安装包、镜像或代码仓库的访问权限。

正在使用 Koishi 上的 ChatLuna v1？请先阅读[迁移指南](../ops/migration)。
:::

## 其他安装方式 {#other-ways-to-install}

如果你熟悉 Node.js，可以通过[命令行](./cli)直接运行 ChatLuna。我们提供了一个配置好的项目模板，你也可以在此基础上开发自己的插件。

如果你打算修改 ChatLuna 本身，或是想了解它的内部实现，请参考[从源码构建](./source)。

无论选择哪种方式，启动后都可以跟着[快速上手](../quickstart)完成初始配置。
