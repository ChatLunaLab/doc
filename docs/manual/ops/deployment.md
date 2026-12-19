# 公网部署

本页介绍如何安全地将 ChatLuna v2 接入局域网或公网，包括监听地址配置、Nginx / Caddy / Cloudflare Tunnel 反向代理配置、系统服务托管与数据备份。

ChatLuna v2 整个插件树共享同一个 HTTP 服务（`chatluna-http-server`），默认监听 `127.0.0.1:5028`。WebUI、`/api` 接口、`/cordis` 控制台以及平台 Webhook 都挂载在这一个端口上。

```mermaid
flowchart LR
    Client["浏览器 / 手机 / 桌面端远程连接"] -->|HTTPS / WSS| Proxy["反向代理 (Nginx / Caddy / Cloudflare Tunnel)"]
    Proxy -->|"HTTP / WS / SSE (本机回环)"| App["ChatLuna 实例 (127.0.0.1:5028)"]
    App --> Store["数据目录 (data/chatluna & 数据库)"]
```

## 远程访问的唯一开关：`host`

**`chatluna-http-server` 的监听地址 `host` 是控制本机与远程访问的唯一开关**，不需要配置额外的远程开关：

| 场景 | 监听地址（`host`） | 说明 |
| --- | --- | --- |
| 本机使用 / 同机反向代理 | `127.0.0.1`（默认） | 仅接受本机回环连接。反向代理部署在同一台机器上时，保持此默认值即可 |
| 局域网直连 / Docker 容器内 | `0.0.0.0` 或指定内网 IP | 暴露给对应网卡可达的设备，所有接口仍强制校验访问令牌与登录会话 |

修改方式二选一：

- **环境变量（推荐用于服务器与容器）**：启动前设置 `CHATLUNA_HOST=0.0.0.0`（必要时配合 `CHATLUNA_PORT=5028`），启动器会在加载阶段以补丁形式覆盖监听地址，不改写磁盘文件。
- **清单或 WebUI**：在 `chatluna.yml` 的 `chatluna-http-server`（`@cordisjs/plugin-server`）条目中修改 `config.host`，或在 WebUI 的插件设置页修改后重启。

::: warning
如果实例运行在公网服务器上，不要直接把 `5028` 端口暴露到公网。应保持 `host: 127.0.0.1`，在前端放置启用 HTTPS 的反向代理，并设置强访问令牌（至少 12 位，包含大小写字母、数字和符号中的至少 3 类）。
:::

## 反向代理必须满足的四项条件

无论使用 Nginx、Caddy 还是 Cloudflare Tunnel，代理层都必须满足：

1. **支持 WebSocket 协议升级**：控制台通过 `/api/webui/socket` 推送实时状态与操作响应，代理必须透传 `Upgrade` 和 `Connection` 请求头。
2. **关闭响应缓冲**：对话回复、轨迹详情与实时日志依赖 SSE 流式传输，开启缓冲会导致内容卡住几秒后一次性弹出。
3. **足够长的读写超时**：代理默认超时通常为 30 秒或 60 秒，会在长对话或长连接空闲时主动断开。建议将读写超时设为 `3600s` 或更高。
4. **传递真实来源与协议头**：透传 `Host`、`X-Real-IP`、`X-Forwarded-For` 和 `X-Forwarded-Proto`，确保登录限频（单 IP 10 分钟内最多 10 次失败）与访问日志准确记录来源。

## 反向代理配置示例

以下示例假设 ChatLuna 实例运行在同机 `127.0.0.1:5028`，外部域名为 `chatluna.example.com`。

### Nginx

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 80;
    server_name chatluna.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name chatluna.example.com;

    ssl_certificate     /etc/letsencrypt/live/chatluna.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/chatluna.example.com/privkey.pem;

    # 允许上传较大的图片、音频或预设文件
    client_max_body_size 50m;

    location / {
        proxy_pass http://127.0.0.1:5028;
        proxy_http_version 1.1;

        # 透传真实来源与协议
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # WebSocket 协议升级（/api/webui/socket）
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;

        # 关闭缓冲，保证 SSE 流式对话与轨迹实时刷新
        proxy_buffering off;
        proxy_request_buffering off;
        proxy_cache off;
        add_header X-Accel-Buffering no;

        # 延长长连接超时，避免流式输出或 WebSocket 意外断开
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }
}
```

### Caddy

Caddy 默认支持自动 HTTPS、WebSocket 透传与流式刷新，配置非常简洁。建议显式设置 `flush_interval -1` 以禁用 SSE 响应缓冲：

```text
chatluna.example.com {
    reverse_proxy 127.0.0.1:5028 {
        flush_interval -1
        header_up Host {host}
        header_up X-Real-IP {remote_host}
        header_up X-Forwarded-Proto {scheme}
    }
}
```

### Cloudflare Tunnel

如果服务器位于 NAT 后或没有公网 IP，可以通过 `cloudflared` 将本机 `127.0.0.1:5028` 映射到自有域名，无需开放任何入站防火墙端口：

```yaml
# /etc/cloudflared/config.yml
tunnel: <your-tunnel-id>
credentials-file: /etc/cloudflared/<your-tunnel-id>.json

ingress:
  - hostname: chatluna.example.com
    service: http://127.0.0.1:5028
    originRequest:
      noTLSVerify: false
      http2Origin: false
      keepAliveTimeout: 90s
  - service: http_status:404
```

::: tip
Cloudflare Tunnel 原生支持 WebSocket 与 SSE 流式响应。如果在 Cloudflare 仪表盘中启用了「Auto Minify」或「Rocket Loader」，建议为 ChatLuna 所在子域名关闭它们，避免干扰前端模块加载。
:::

## 其他远程接入方式

| 方式 | 适用场景 | 说明 |
| --- | --- | --- |
| 反向代理 + 域名 | 长期公网访问、手机端或桌面端远程连接 | 配合 HTTPS 证书与固定强令牌使用 |
| WireGuard / Tailscale | 家用 NAS、个人服务器、私有内网 | 不暴露公网端口，客户端接入组网后直接访问内网地址 |
| SSH 端口转发 | 临时排错或单次维护 | 运行 `ssh -L 5028:127.0.0.1:5028 user@server`，在本地打开 `http://127.0.0.1:5028`，断开即关闭 |

## 系统服务托管

使用 CLI 部署在 Linux 或 macOS 服务器上时，可以交给 `systemd` 或 `launchd` 实现开机自启。

::: danger
在 `systemd` 或 `launchd` 服务单元中，**必须以前台模式运行 `chatluna start`**，严禁传入 `-d` 或 `--detach`。`chatluna start` 自带外层 supervisor 管理子进程、健康检查与自动恢复；传入 `-d` 会导致主进程立即退出，使服务管理器误判进程死亡并触发反复拉起循环。
:::

### Linux（systemd）

创建 `/etc/systemd/system/chatluna.service`（按实际用户名、Node 路径和实例名调整）：

```ini
[Unit]
Description=ChatLuna v2 Instance (default)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=chatluna
WorkingDirectory=/home/chatluna
Environment=CHATLUNA_HOME=/home/chatluna/.chatluna
Environment=CHATLUNA_NO_OPEN=1
Environment=CHATLUNA_HOST=127.0.0.1
Environment=CHATLUNA_PORT=5028
# 建议通过单独的 EnvironmentFile 存放 CHATLUNA_TOKEN，并设置权限 600
# EnvironmentFile=/etc/chatluna/env
ExecStart=/usr/local/bin/chatluna start default
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
KillSignal=SIGTERM
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

启用并启动服务：

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now chatluna
sudo journalctl -u chatluna -f
```

### macOS（launchd）

创建 `~/Library/LaunchAgents/io.chatluna.default.plist`：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>io.chatluna.default</string>
  <key>ProgramArguments</key>
  <array>
    <string>/opt/homebrew/bin/chatluna</string>
    <string>start</string>
    <string>default</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>CHATLUNA_NO_OPEN</key>
    <string>1</string>
    <key>PATH</key>
    <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
  </dict>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <dict>
    <key>SuccessfulExit</key>
    <false/>
  </dict>
  <key>StandardOutPath</key>
  <string>/Users/yourname/.chatluna/logs/default.launchd.log</string>
  <key>StandardErrorPath</key>
  <string>/Users/yourname/.chatluna/logs/default.launchd.err.log</string>
</dict>
</plist>
```

加载并启动：

```sh
launchctl load -w ~/Library/LaunchAgents/io.chatluna.default.plist
```

## 数据备份

受管实例默认位于 `~/.chatluna/instances/<name>/`（可通过 `CHATLUNA_HOME` 覆盖）。完整备份应覆盖以下内容：

| 路径 | 内容 | 备份说明 |
| --- | --- | --- |
| `~/.chatluna/config.yml` | 启动器默认实例、镜像源与修复偏好 | 文本文件，直接备份 |
| `~/.chatluna/desktop.json` | 桌面端实例列表与外观设置（如使用桌面端） | 文本文件，直接备份 |
| `<instance>/cordis.yml`、`chatluna.yml` | 引导清单与完整插件树 | 包含路由规则与插件配置 |
| `<instance>/package.json`、锁文件、`.env` | 依赖声明、版本锁定与环境变量 | 恢复环境所需 |
| `<instance>/data/chatluna/` | `auth.json`、`.secret-key`、预设、大对象 `blobs/`、配置快照 | **`.secret-key` 丢失将导致加密凭据无法解密** |
| 主数据库 | 默认 SQLite：`data/chatluna.db`（或外部 PostgreSQL / MySQL） | 见下方一致性备份说明 |

### 数据库备份要点

- **SQLite（默认）**：不要直接 `cp` 正在写入的 `chatluna.db`（WAL 模式下可能产生不一致副本）。最稳妥的做法是先执行 `chatluna stop default` 停机后归档整个实例目录，或使用 `sqlite3 data/chatluna.db ".backup /path/to/backup.db"` 生成在线一致快照。
- **PostgreSQL / MySQL**：使用数据库原生逻辑备份工具（如 `pg_dump -Fc` 或 `mysqldump --single-transaction`）定期备份数据库，并与 `<instance>/data/chatluna/`（特别是 `.secret-key` 和 `blobs/`）同步留档。
- **Docker 部署**：官方 `compose.yml` 将整个 `/data` 挂载为命名卷 `chatluna`（其中包含 `instances/default`、`logs` 与 `config.yml`）。建议停掉容器后对数据卷执行打包备份。

::: danger
备份文件包含 `.secret-key`、凭据密文、会话历史与 `.env`。请为备份目录设置严格权限（如 `chmod 700`），不要提交到公开代码仓库。
:::

## 上线前自检

1. **外网可达性**：使用手机蜂窝网络打开 `https://chatluna.example.com`，确认登录页正常加载且无混合内容警告。
2. **认证拦截**：未登录状态下请求 `https://chatluna.example.com/api/auth/session`，确认返回 `401`。
3. **WebSocket 与实时状态**：登录后打开控制台仪表盘或日志页（`/logs`），确认状态实时刷新，浏览器开发者工具「网络」面板中 `/api/webui/socket` 状态为 `101 Switching Protocols`。
4. **SSE 流式输出**：发起一次对话，确认回复逐字输出而非整段延迟弹出；切到轨迹页（`/traces`），确认步骤实时更新。
5. **健康检查**：在本机验证 `curl --fail http://127.0.0.1:5028/api/health` 返回 `{"ok":true,...}`。

## 下一步

- [权限](/manual/usage/permissions)：配置访问令牌、用户权限等级与工具审批策略。
- [排错](./troubleshooting)：排查 401、WebSocket 断连、流式卡顿与使用命令行诊断。
- [CLI 参考](/api/cli)：查阅 `chatluna update`、`repair` 与守护进程完整参数。
