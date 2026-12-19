# Docker 部署

Docker 部署将 ChatLuna 的运行环境与可选工具链封装在容器内，实例配置、数据库、长期记忆和日志全部持久化在 `/data` 挂载卷中，适合云服务器、NAS 和需要环境隔离的场景。

开始前请确保宿主机已安装 Docker Engine（含 Compose v2）或 Docker Desktop。

## 内测镜像登录（必读）

内测期间，官方镜像 `ghcr.io/chatlunalab/chatluna` 处于私有状态，拉取前必须先在宿主机登录 GitHub Container Registry（GHCR）：

```sh
docker login ghcr.io -u <你的GitHub用户名>
```

提示输入密码时，请粘贴具备 `read:packages` 权限的 **GitHub Classic Personal Access Token（经典个人访问令牌）**。

::: danger 请勿使用 Fine-grained PAT
GitHub 的 Fine-grained PAT（细粒度令牌）目前不支持 GHCR 容器镜像拉取，使用时会返回 `unauthorized` 错误。请务必在 GitHub「Settings → Developer settings → Personal access tokens → Tokens (classic)」生成经典令牌并勾选 `read:packages`。
:::

关于当前镜像标签与平台架构：

- **标签选择**：封闭内测期间请使用 `edge` 或 `edge-lite`；公测发布首个稳定版本标签后，将同步开放 `latest` 与 `latest-lite`。
- **架构支持**：预构建镜像目前提供 `linux/amd64`；如果你使用 `arm64` 主机（如 ARM 云服务器、树莓派或 Apple Silicon），请参考文末「从源码仓库本地构建」。

## 镜像版本对比

| 标签（内测 / 公测） | 内置运行环境与工具链 | 适用场景 |
| :--- | :--- | :--- |
| `edge` / `latest`（Full） | Node.js 26、Yarn 4、Python 3.12（`uv`）、Go、`git`、`ffmpeg`、Chromium（含中文字体）、`mise` | 需要代码执行、浏览器自动化、本地 MCP 服务或语音媒体转码 |
| `edge-lite` / `latest-lite`（Lite） | 仅包含 Node.js 26 与 Yarn 4，镜像体积更小 | 仅调用远程模型 API、聊天对话与轻量工具，不需要本地工具链 |

## 一键安装脚本（Linux / macOS）

完成 `docker login ghcr.io` 后，在空目录或任意工作目录执行官方安装脚本。脚本会交互式生成 `compose.yml` 与 `.env`，拉取镜像并等待 `/api/health` 就绪：

```sh
curl -fsSL https://raw.githubusercontent.com/ChatLunaLab/v2/main/docker/install.sh -o install.sh
sh install.sh
```

- 内测期间，在 `release channel` 提示下请输入 `edge`（公测后可直接回车使用默认 `latest`）。
- 传入 `-y` 参数可跳过交互并使用默认选项；启动完成后脚本会自动打印访问地址和首次生成的访问令牌。
- 在同一目录再次运行该脚本可直接升级镜像。

## 使用 Docker Compose

创建部署目录并保存 `compose.yml`：

```yaml [compose.yml]
services:
  chatluna:
    # 内测阶段默认使用 edge；公测开放稳定版后可改为 latest（或对应的 -lite 标签）
    image: ghcr.io/chatlunalab/chatluna:${CHATLUNA_TAG:-edge}
    container_name: chatluna
    restart: unless-stopped
    init: true
    ports:
      - "127.0.0.1:${CHATLUNA_PORT:-5028}:5028"
    environment:
      CHATLUNA_HOME: /data
      TZ: ${TZ:-Asia/Shanghai}
      # 可选：指定固定访问令牌（建议 12 位以上含三类字符）；留空则首次启动自动生成
      # CHATLUNA_TOKEN: your-strong-token
    volumes:
      - chatluna:/data

volumes:
  chatluna:
```

启动容器并查看首次启动日志：

```sh
docker compose up -d
docker compose logs -f chatluna
```

未设置 `CHATLUNA_TOKEN` 时，首次启动日志会打印类似下面的一次性访问令牌（仅输出一次，系统仅保存哈希值，请立即记录）：

```text
[chatluna-server] Access token: <随机生成的访问令牌>
[chatluna-webui] The web UI is available at http://127.0.0.1:5028.
```

在浏览器打开 `http://127.0.0.1:5028`，使用令牌登录后即可进入 [初始化向导](../quickstart)。

## 升级维护

容器镜像更新与实例插件更新彼此解耦，避免重建容器时意外破坏运行中的插件环境：

```sh
# 1. 拉取新镜像并重建容器（/data 卷中的配置、数据库与插件会完整保留）
docker compose pull
docker compose up -d

# 2. 按需更新卷内实例的插件依赖（更新前会自动创建快照，失败时回滚）
docker exec -it chatluna chatluna update --plugins
```

如需在 Full 与 Lite 之间切换，修改 `.env` 中的 `CHATLUNA_TAG`（例如改为 `edge-lite`）后重新执行 `docker compose pull && docker compose up -d` 即可。

## 常用环境变量

| 变量 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `CHATLUNA_TAG` | `edge`（公测后 `latest`） | 镜像标签，可选 `edge`、`edge-lite`、`latest`、`latest-lite` 或具体版本号。 |
| `CHATLUNA_PORT` | `5028` | 宿主机映射端口。 |
| `CHATLUNA_HOME` | `/data` | 实例配置、数据库、缓存与日志根目录，须挂载持久化卷。 |
| `CHATLUNA_TOKEN` | 自动生成 | 固定 WebUI / API 访问令牌。若长度不足 12 位或字符种类不足 3 种，启动日志与页面会给出弱口令警告。 |
| `TZ` | `Asia/Shanghai` | 容器时区，影响定时任务触发时间与日志时间戳。 |

::: details 从源码仓库本地构建（含 arm64 主机）
如果主机架构为 `arm64`，或希望基于源码自行构建镜像，可在 `ChatLunaLab/v2` 仓库根目录运行：

```sh
CHATLUNA_BUILD_STAMP="$(git log -1 --abbrev=7 --format='%h %cI' HEAD)" \
  docker compose -f docker/compose.yml up -d --build
```
:::

::: warning 远程与公网访问安全
容器内部已默认设置 `CHATLUNA_HOST=0.0.0.0`，而 `compose.yml` 默认仅将端口绑定到宿主机的 `127.0.0.1:5028`。

如需在手机或其他设备访问控制台，请**不要**直接把 `5028` 端口裸露到公网：先设置强 `CHATLUNA_TOKEN`，再通过支持 HTTPS 与 WebSocket 的反向代理转发流量（或使用 Tailscale / WireGuard / SSH 隧道）。详细配置见 [公网部署](/manual/ops/deployment) 或 [常用场景](/manual/ops/scenarios#remote-access)。
:::

## 下一步

- [快速上手](../quickstart)：完成 4 步初始化向导并发送第一条消息。
- [公网部署](/manual/ops/deployment)：配置 Nginx / Caddy 反向代理、HTTPS 与备份。
- [桌面客户端](./desktop)：在本地电脑上通过桌面客户端远程连接该容器实例。
