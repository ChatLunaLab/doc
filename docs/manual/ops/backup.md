# 实例备份 {#backup-and-restore}

要把机器人搬到另一台机器上，我们需要带走哪些文件？

打开实例目录，你会看到一个 `chatluna.yml`。它记录了要加载的插件和各自的配置。你在聊天窗口里的对话、自己写的预设和机器人记住的事则保存在其他文件中。使用默认配置时，最简单的做法是**停止实例，复制整个实例目录**。

## 找到实例目录 {#instance-directory}

- **桌面客户端**：在托盘菜单中选择 `Open ChatLuna Data Folder`。打开的目录里有一个 `instances` 文件夹，每个本地实例各占一个子目录。默认实例是 `instances/default/`。如果连接的是远程实例，请在服务器上备份。
- **命令行**：使用 `yarn chatluna start --dir .` 启动时，当前项目就是实例目录。按名称管理的实例默认放在 `~/.chatluna/instances/` 下，设置过 `CHATLUNA_HOME` 时则在该目录的 `instances/` 下。
- **Docker**：[官方镜像](../starter/docker)的默认实例在容器内的 `/data/instances/default/`。我们可以直接[备份整个数据卷](#docker)。

以命令行安装的 `my-bot` 为例，下面是其中一部分文件。

```text
my-bot/
├─ chatluna.yml
├─ package.json
├─ yarn.lock
└─ data/
   ├─ chatluna.db
   └─ chatluna/
      ├─ auth.json
      ├─ blobs/
      ├─ presets/
      └─ skills/
```

注意 `chatluna.db` 和 `chatluna/` 的位置。只复制 `data/chatluna/` 会漏掉同级的 SQLite 数据库。反过来，如果只保存数据库，就会漏掉预设和 `blobs/` 里的附件等文件。

:::warning 使用了自定义路径？
`CHATLUNA_DATA` 可以把 `data/chatluna/` 移到其他地方，主数据库的路径则由数据库插件单独配置。请一并备份这些路径、实例目录外的[工作区](../usage/machines)，以及你使用的外部数据库。

复制时请保留隐藏文件，例如 `.env` 和数据目录中可能存在的 `.secret-key`。备份里含有登录凭据和聊天记录，请妥善保管。
:::

## 备份本地实例 {#local-backup}

使用桌面客户端时，先打开数据目录，再从托盘菜单中选择 `Quit ChatLuna`。等本地实例退出后，复制刚才打开的整个目录，就可以同时保留所有本地实例和启动器配置。

使用命令行时，在前台运行的实例可以按 `Ctrl+C` 停止。下面以后台运行的 `my-bot` 为例，在它的**上一级目录**里执行以下命令。示例使用 macOS 或 Linux 的终端。

```sh
cd my-bot
yarn chatluna stop --dir .
cd ..
tar -czf my-bot.tar.gz my-bot
```

每次备份请换一个新的文件名。如果配置了[系统服务](./service)，请通过服务管理器停止和启动实例。

:::details 为什么要先停止实例？
SQLite 可能会把最近提交的改动暂时写入 `chatluna.db-wal`。一边写入一边逐个复制文件，可能会让数据库、日志和附件对应不同的时间点。停止实例后再复制完整目录，就可以让这些文件保持一致。
:::

### 恢复本地实例 {#local-restore}

在目标机器上准备好相同版本的客户端或[命令行环境](../starter/cli)。桌面客户端退出后，把备份放回它的数据目录，默认是 `~/.chatluna/`，Windows 上是 `%USERPROFILE%\.chatluna\`。如果目标目录已有内容，请先把它移到别处。

要恢复上例中的命令行实例，在一个空目录里解压备份。换过操作系统或处理器架构时，移走解压出来的 `node_modules`，让 Yarn 在新机器上重新安装依赖。

```sh
tar -xzf /path/to/my-bot.tar.gz
cd my-bot
yarn install --immutable
yarn chatluna start --dir .
```

## 备份 Docker 数据卷 {#docker}

以下命令使用[安装指南](../starter/docker#docker-compose)中的 Compose 配置。在 `compose.yml` 所在的目录下，用 Linux 或 macOS 的终端运行。除了数据卷，请另外保存 `compose.yml` 和同目录下的 `.env`（如果有）。

```sh
docker compose stop chatluna
docker compose run --rm --no-deps -T --entrypoint tar chatluna -C /data -czf - . > chatluna-data.tar.gz
tar -tzf chatluna-data.tar.gz > /dev/null
```

第二条命令用同一份卷启动一个临时容器，只在里面执行 `tar`。`-T` 关闭伪终端，让压缩文件直接写到宿主机上。最后一条命令会读完整个压缩包，检查能否正常列出内容。

如果只是做一次日常备份，现在就可以运行 `docker compose start chatluna`。如果准备换机器，请让原实例保持停止，避免两边同时登录相同的机器人账号。

### 在新机器上恢复 {#docker-restore}

把 Compose 配置、环境变量文件和压缩包放到新机器的同一个目录里。使用原来的镜像版本和一个**空的数据卷**。先解压，再启动服务。

```sh
docker compose run --rm --no-deps -T --entrypoint tar chatluna -C /data -xzf - < chatluna-data.tar.gz
docker compose up -d
docker compose logs -f chatluna
```

## 检查恢复结果 {#checking-the-restore}

登录控制台后，打开一份自己写过的预设，在[轨迹](../usage/observability)中找一段旧对话，再试着打开其中的附件。最后，私聊机器人发一条消息，确认它能用原来的模型回复。

如果看到的是初始化向导，先检查启动时用的实例目录，或用 `docker compose config --volumes` 核对数据卷配置。Compose 默认根据项目名区分数据卷，换了部署目录后，可能会挂载一个新卷。
