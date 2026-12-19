# 选择安装方式

ChatLuna v2 是独立运行的应用程序，不支持在现有 Koishi 实例中直接覆盖升级。你可以根据运行设备和维护习惯选择下面任一方式，所有方式运行后的控制台界面与配置结构完全一致。

::: warning 内测说明
ChatLuna v2 目前处于封闭内测阶段。桌面客户端安装包、私有 Docker 镜像（`ghcr.io/chatlunalab/chatluna`）与内测仓库需申请获取，请先填写[内测报名问卷](https://wj.qq.com/s2/28498345/j60d/)。公测后将同步开放 GitHub Releases、`latest` 公开镜像与 `npm i -g chatluna`。
:::

## 按场景选择

<div class="doc-card-grid">
  <a class="doc-card" href="./desktop">
    <p class="doc-card-title">桌面客户端 <span class="doc-badge">推荐 · 个人电脑</span></p>
    <p class="doc-card-desc">Full 版内置 Node.js 26 与完整模板，安装后免密自动登录，支持系统托盘常驻与连接远程服务器。</p>
  </a>
  <a class="doc-card" href="./docker">
    <p class="doc-card-title">Docker 部署 <span class="doc-badge">推荐 · 服务器</span></p>
    <p class="doc-card-desc">运行环境封装在容器内，数据持久化于 <code>/data</code> 卷，适合云服务器、NAS 与长期值守。</p>
  </a>
  <a class="doc-card" href="./cli">
    <p class="doc-card-title">命令行及源码 <span class="doc-badge">推荐 · 开发者</span></p>
    <p class="doc-card-desc">通过模板仓库、CLI 启动器或主仓库源码运行，支持多实例管理、热重载调试与插件开发。</p>
  </a>
</div>

## 详细对比

| 方式 | 适用场景 | 环境要求 | 特点 |
| :--- | :--- | :--- | :--- |
| [桌面客户端](./desktop) | macOS / Windows / Linux 个人电脑 | Full 版无前置要求；Lite 版需 Node.js 24+ 或首次在线下载 | 图形界面、托盘常驻、免密自动登录、支持外观定制与连接远程实例 |
| [Docker](./docker) | 云服务器、NAS、隔离部署 | Docker Engine（含 Compose v2）或 Docker Desktop | Full 镜像预装 Python / Go / Chromium / ffmpeg；升级替换镜像即可 |
| [命令行（CLI）](./cli) | 本机或服务器原生多实例运维 | Node.js 24+（推荐 26 LTS） | 内置守护进程与安全模式、带自动回滚的更新与脱敏故障报告 |
| [从源码运行](./source) | 插件开发、核心调试、自建镜像 | Node.js 24+、Yarn `4.18.1`、Git | 支持服务端与桌面端开发模式热重载 |

## 上手流程

无论采用哪种方式，安装完成后的上手路径都相同：

```mermaid
flowchart LR
    I["1. 安装并启动实例"] --> L{"进入控制台"}
    L -- "桌面客户端" --> A["自动登录并直达 /setup"]
    L -- "Docker / CLI / 源码" --> B["打开 127.0.0.1:5028<br/>输入日志中的访问令牌"]
    A --> S["2. 4 步初始化向导 /setup<br/>模型 → 扩展 → 平台 → 完成"]
    B --> S
    S --> C["3. 首次对话<br/>WebChat 或已接入的 IM 平台"]
```

::: warning
Alpha 阶段的镜像标签、接口和配置字段可能随版本调整。在长期运行环境中，请固定版本并在升级前备份数据目录。
:::

## 下一步

- [桌面客户端](./desktop)：在个人电脑上安装并启动 ChatLuna。
- [Docker 部署](./docker)：在服务器或本机容器中部署 ChatLuna。
- [快速上手](../quickstart)：启动实例后完成 4 步初始化向导。
