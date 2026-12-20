# 开机自启 {#starting-automatically}

在终端中用 `-d` 启动 ChatLuna 后，即使关闭终端，机器人也会继续运行。不过，重启电脑后，仍然需要有人再执行一次启动命令。我们可以让操作系统来做这件事。

如果你使用的是[桌面客户端](../starter/desktop#first-launch)，在托盘菜单中勾选 `Launch at Login` 即可。下次登录系统时，客户端会自动打开。勾选 `Close to Tray` 还可以在关闭窗口后继续运行本地实例。

## 使用 Docker Compose {#docker-compose}

[安装指南](../starter/docker#docker-compose)中的配置已经包含了重启策略。

```yaml [compose.yml]
services:
  chatluna:
    restart: unless-stopped
    # ...
```

只要 Docker 随系统启动，之前在运行的容器也会跟着启动。如果你主动执行了 `docker compose stop chatluna`，Docker 会记住这个选择。需要时，运行 `docker compose up -d` 就可以让它重新上线。

## 使用命令行启动器 {#cli}

下面以[命令行安装](../starter/cli)时创建的 `my-bot` 项目为例。先进入项目目录，确认能在前台启动实例。

```sh
pwd
command -v node
command -v yarn
yarn chatluna start --dir .
```

记下前三条命令输出的路径，稍后要在服务配置中用到。看到实例正常启动后，按 `Ctrl+C` 停止它。如果原来用的是后台模式，请先用 `yarn chatluna stop --dir .` 停止已有实例。

下面的配置都使用前台命令。这样，系统服务管理器可以跟踪启动器进程，启动器再负责[监控工作进程](../starter/cli#supervisor)。

### Linux 上的 systemd {#systemd}

假设运行 ChatLuna 的用户叫 `luna`，项目在 `/home/luna/my-bot`，Node.js 和 Yarn 都安装在 `/usr/local/bin` 下。创建 `/etc/systemd/system/chatluna.service`，按刚才的输出修改用户名、工作目录和可执行文件路径。

```ini [chatluna.service]
[Unit]
Description=ChatLuna
Wants=network-online.target
After=network-online.target

[Service]
Type=simple
User=luna
WorkingDirectory=/home/luna/my-bot
Environment=PATH=/usr/local/bin:/usr/bin:/bin
ExecStart=/usr/local/bin/yarn chatluna start --dir .
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

加载刚写好的配置，启动服务并设置开机自启。

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now chatluna
sudo systemctl status chatluna
```

现在可以用 `sudo journalctl -u chatluna -f` 跟踪启动日志。按 `Ctrl+C` 退出日志查看时，服务会继续运行。

要临时停止服务，运行 `sudo systemctl stop chatluna`。要同时取消开机自启，运行 `sudo systemctl disable --now chatluna`。

### macOS 上的 launchd {#launchd}

如果你希望在登录 macOS 后自动启动命令行实例，可以为当前用户创建一个启动代理 (Launch Agent)。在 `~/Library/LaunchAgents/` 下创建 `chat.chatluna.bot.plist`，把示例中的路径替换为你自己的绝对路径。

```xml [chat.chatluna.bot.plist]
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>chat.chatluna.bot</string>
    <key>WorkingDirectory</key>
    <string>/Users/luna/my-bot</string>
    <key>EnvironmentVariables</key>
    <dict>
        <key>PATH</key>
        <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
    </dict>
    <key>ProgramArguments</key>
    <array>
        <string>/opt/homebrew/bin/yarn</string>
        <string>chatluna</string>
        <string>start</string>
        <string>--dir</string>
        <string>.</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/Users/luna/Library/Logs/chatluna.log</string>
    <key>StandardErrorPath</key>
    <string>/Users/luna/Library/Logs/chatluna-error.log</string>
</dict>
</plist>
```

在终端中检查文件格式，加载配置并查看运行状态。

```sh
plutil -lint ~/Library/LaunchAgents/chat.chatluna.bot.plist
launchctl bootstrap "gui/$(id -u)" ~/Library/LaunchAgents/chat.chatluna.bot.plist
launchctl print "gui/$(id -u)/chat.chatluna.bot"
```

如果需要修改配置，先运行以下命令卸载启动代理，修改后再执行上面的 `bootstrap` 命令。要取消登录自启，卸载后将这个文件移出 `LaunchAgents` 目录即可。

```sh
launchctl bootout "gui/$(id -u)/chat.chatluna.bot"
```

:::tip 在终端里能启动，作为服务却找不到 Node.js？
系统服务通常不会读取你的 Shell 启动脚本。如果你使用了版本管理器，请确认服务配置中的 `PATH` 包含 `command -v node` 所显示的目录。即使写了 Yarn 的绝对路径，Yarn 本身也需要找到 Node.js。
:::
