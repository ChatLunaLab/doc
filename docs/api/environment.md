# 环境变量 {#environment}

:::info 参考
启动器、实例进程和容器入口分别读取各自的环境变量。具体的配置方式请参阅以下章节。

- [实例目录](./configuration#data)
- [命令行安装](/manual/starter/cli)
- [容器部署](/manual/starter/docker)
:::

影响启动器选择实例的变量需要在执行命令前设置。

## CHATLUNA_HOME {#home}

启动器根目录。桌面端和命令行默认使用 `~/.chatluna`。容器入口默认使用 `/data`，其中的默认实例位于 `/data/instances/default`。

## CHATLUNA_DATA {#data}

实例的业务数据目录。`@chatluna/core` 依次读取插件的 `dataDir`、`CHATLUNA_DATA` 和默认值 `data/chatluna`。相对路径以实例基目录为起点。数据库路径由数据库插件配置。

## CHATLUNA_DB_PATH {#db-path}

指定 `chatluna export` 读取的 SQLite 数据库文件。默认路径是实例下的 `data/chatluna.db`。

## CHATLUNA_HOST {#host}

启动器使用此值覆盖实例 HTTP 服务的监听地址。设置此变量后，命令行启动时也会关闭自动打开浏览器的行为。

## CHATLUNA_PORT {#port}

启动器接受非负整数作为 HTTP 端口。默认实例使用 `5028`。仓库附带的 Docker Compose 文件使用该变量选择宿主机端口，容器内目标端口为 `5028`。

## CHATLUNA_TOKEN {#token}

指定固定的实例访问令牌。认证服务优先使用插件的非空 `config.token`，其次读取 `CHATLUNA_TOKEN`。两者都未设置时使用文件模式，首次启动生成令牌并显示在启动日志中。

固定令牌需要在对应来源中修改。文件模式可以使用 [POST /api/auth/token](./http#token) 更新。

## CHATLUNA_NO_OPEN {#no-open}

设置后禁止命令行在交互式启动时自动打开浏览器。启动器检查的是变量是否存在。

```sh
CHATLUNA_NO_OPEN=1 chatluna start --dir .
```

## CHATLUNA_TELEMETRY_DISABLED {#telemetry}

设置为 `1` 时，[匿名统计插件](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/telemetry/telemetry/src/service.ts)会停用统计上报。`CI=true` 时也会停用。这两个环境变量只影响当前进程，插件仍然保留控制台中保存的开关值。

## CHATLUNA_AUTO_MIGRATE {#auto-migrate}

官方 Docker 镜像默认在启动时检查已有实例的模板标记 `.template-stamp.json`。标记缺失或与镜像中的标记不同时，容器会执行 [`chatluna migrate`](./cli-maintenance#migrate)。设置为 `false` 可以关闭自动迁移。

使用 Docker Compose 时，在 `compose.yml` 的服务定义中加入以下配置。请保留已有的其他环境变量。

```yaml [compose.yml]
services:
  chatluna:
    environment:
      CHATLUNA_AUTO_MIGRATE: "false"
```

## 镜像和桌面端 {#distribution}

- `CHATLUNA_TAG`　指定 Docker Compose 使用的镜像标签。仓库的 `docker/compose.yml` 默认为 `latest`。
- `CHATLUNA_PACKS`　容器入口首次初始化实例时添加的扩展包，多个名称用逗号分隔。
- `CHATLUNA_SEED_DIR`　指定随发行包提供的实例模板目录。容器入口默认使用 `/opt/chatluna/seed`。
- `CHATLUNA_NODE_MIRROR`　指定桌面客户端下载 Node.js 运行时的镜像地址。
- `TZ`　容器时区。仓库的 Compose 文件默认为 `Asia/Shanghai`。
