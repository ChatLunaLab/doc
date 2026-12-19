# 常见问题（FAQ）

本页汇总安装、运行环境、平台接入、数据备份与远程访问中的常见问题。

## 运行环境

### 必须使用命令行安装吗？

不需要。个人电脑优先推荐使用[桌面客户端（Full 版）](/manual/starter/desktop)，内置 Node.js 26 与完整运行模板，安装后打开即可免密自动进入初始化向导。服务器环境推荐使用 [Docker 部署](/manual/starter/docker)，有原生多实例运维或插件开发需求时再选择[命令行（CLI）](/manual/starter/cli)或[从源码运行](/manual/starter/source)。启动后绝大多数日常配置都在控制台界面中完成。

当前处于封闭内测阶段，获取桌面端安装包、内测仓库与私有镜像权限请填写[内测报名问卷](https://wj.qq.com/s2/28498345/j60d/)。

### 运行需要什么版本的 Node.js？

- **命令行（CLI）与从源码运行**：需要 **Node.js 24** 及以上版本（推荐 **Node.js 26 LTS**）。
- **桌面客户端**：**Full 版**已内置 Node.js 26 与 Yarn `4.18.1`，无需在系统安装任何 Node.js；**Lite 版**支持复用本机 Node.js（`>= 24`），未检测到时也可在启动页一键下载便携版 Node.js 26 LTS（优先使用国内 `npmmirror` 镜像，失败自动回退官方源）。
- **Docker**：容器镜像内已包含 Node.js 26 运行环境，宿主机只需安装 Docker Engine / Docker Desktop。

### v2 和 v1 的关系

ChatLuna v2 是基于 Cordis 4 的独立应用程序（Agent Harness），不再作为 Koishi 插件运行，也不再使用 v1 的 Profile 配置方式（v2 使用模块化扩展包）。v1 作为 Koishi 插件仍保持维护。

你不能在旧的 Koishi 实例里通过更新插件直接覆盖升级到 v2；如需将原有预设、记忆和配置迁入 v2，请参考[从 v1 迁移](/manual/ops/migration)。

## 平台和架构

### 支持哪些聊天平台？

通过适配器接入，一个实例可同时运行多个平台和多个账号：官方 QQ、OneBot（v11）、飞书、钉钉、微信、Discord、Telegram、KOOK，以及开箱即用的内置 WebChat（`/chat`）。配置方法见[聊天平台](/manual/usage/adapters)与[常用场景](/manual/ops/scenarios)。

### 支持哪些模型？一定要商业 API Key 吗？

模型统一通过 `provider:model` 寻址，内置及扩展提供商覆盖 OpenAI、Anthropic、Google Gemini、DeepSeek 等主流服务，也可在向导或控制台通过「自定义提供商」接入任意 OpenAI 兼容网关。

不需要一定购买商业 API Key：如果你在本机或局域网运行 Ollama、vLLM、LM Studio 等兼容接口服务，填入对应地址即可直接使用。详见[模型](/manual/usage/models)。

### 和终端里的单用户 Agent（如 Claude Code）有什么区别？

Claude Code 这类终端 Agent 面向单人本机命令行；ChatLuna v2 面向多用户、多群聊的即时通讯场景：

- 会话按平台、群聊与用户边界隔离调度，同一个机器人可在不同群应用完全不同的模型、人设与回复策略。
- 输出按目标平台的格式限制自动渲染为文本、图片或富媒体。
- 工具调用、文件读写与命令执行经过多层身份权限（0–5 级）和人工审批控制。

## 数据安全

### 实例数据和配置保存在哪里？如何备份？

- **桌面客户端与 CLI**：根目录统一为 `~/.chatluna/`（Windows 为 `%USERPROFILE%\.chatluna\`，可通过环境变量 `CHATLUNA_HOME` 自定义），默认实例位于 `~/.chatluna/instances/default/`。
- **实例内部数据**：配置文件为实例目录下的 `chatluna.yml` 与 `.env`；数据库、长期记忆、预设、临时文件及轨迹日志位于实例目录下的 `data/`（包括 `data/chatluna.db` 与 `data/chatluna/`）。
- **Docker 部署**：全部持久化在容器挂载的 `/data` 卷中。

备份或迁移前，请先完全停止实例（桌面端通过托盘点击 `Quit ChatLuna`），再完整复制 `~/.chatluna/` 或实例目录。

### 如何从手机或其他电脑远程访问控制台？

控制台默认仅监听本机 `127.0.0.1:5028`。如需远程访问：

1. 先设置强访问令牌（`CHATLUNA_TOKEN` 或在控制台「设置 → 访问密钥」中更换）。
2. 如反向代理位于同机，保持 `127.0.0.1:5028` 即可；如需跨机转发或局域网/VPN 直连，在 `chatluna.yml` 中将 `chatluna-http-server` 的 `host` 改为 `0.0.0.0`（Docker 容器内已默认通过 `CHATLUNA_HOST=0.0.0.0` 监听）。
3. 在前方配置支持 HTTPS 与 WebSocket 且关闭响应缓冲的反向代理（Nginx / Caddy），或使用 Tailscale / WireGuard / SSH 隧道。

::: info 说明
ChatLuna v2 已移除早期的 `allowRemote` 配置项，网络监听范围直接由 `chatluna-http-server` 的 `host` 控制，访问鉴权由访问令牌负责。
:::

详细配置示例见[远程访问控制台](/manual/ops/scenarios#remote-access)与[公网部署](/manual/ops/deployment)。

### 忘记 WebUI 访问令牌怎么办？

- **通过聊天验证码登录**：如果你已经绑定了聊天平台的所有者账号，可在登录页切换到「聊天验证码」，选择在线机器人向你私聊发送一次性验证码（5 分钟内有效，输错 5 次失效）。
- **重置口令**：在登录页点击「忘记口令？」查看提示，具体步骤为：停止 ChatLuna → 删除数据目录（默认为 `data/chatluna`，如设置了 `CHATLUNA_DATA` 则在对应目录）中的令牌文件 → 重新启动后在启动日志中查看新生成的口令。如果口令由环境变量 `CHATLUNA_TOKEN` 或 `@chatluna/server` 配置项固定，直接修改对应配置并重启即可。

### 开发和问题反馈

- 故障排查与提交 Bug 前，可先运行 `chatluna report` 生成脱敏诊断报告。
- 源码与 Issue 见 GitHub 仓库 [ChatLunaLab/v2](https://github.com/ChatLunaLab/v2)，插件开发见[开发指南](/guide/)，日常交流可加入[讨论群](/about/contact)。

## 下一步

- [常用场景](/manual/ops/scenarios)：QQ / 飞书 / Discord 接入、拟人角色、个人助手与公网部署示例。
- [排错](/manual/ops/troubleshooting)：连接失败、流式卡顿与启动异常的排查顺序。
- [从 v1 迁移](/manual/ops/migration)：从 Koishi v1 插件迁移配置、预设与数据。
