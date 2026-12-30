# 更新实例 {#updating}

更新前，你可以在[各版本介绍](/releases/)中查看新功能、默认设置和插件接口的变化。

如果你想用某个插件刚发布的功能，可以直接在「插件市场 → 可更新」中找到它。打开详情，查看「更新日志」，选中要更新的插件并确认。页面提示「需要重启」时，再按提示重启实例。详见[更新插件](../usage/plugins#updating-plugins)。

如果要更新桌面客户端、Docker 镜像或一次更新多个依赖，建议先[备份实例](./backup)。这样，即使新版本改变了数据的存储方式，你也可以用更新前的版本和备份恢复运行。

:::tip 从 alpha.2 升级
[alpha.3](/releases/v2.0.0-alpha.3.md#plugin-api) 更改了部分服务名。首次启动时，ChatLuna 会自动更新实例清单。如果你还安装了第三方插件，请检查插件市场中是否有兼容 Cordis 4.0.0-rc.16 的版本。自己编写的插件可以按[更新已有插件](/guide/develop/updating#development)中的步骤修改。
:::

## 桌面客户端 {#desktop}

退出客户端，下载新版安装包并覆盖安装。下次启动本地实例时，客户端会检查随应用提供的运行模板，并在需要时更新内置依赖。你自己的配置、数据和后来安装的插件会保留下来。

如果客户端连接的是远程实例，服务器上的 ChatLuna 需要在服务器上单独更新。

## Docker 镜像 {#docker}

在 `compose.yml` 所在的目录中运行以下命令。

```sh
docker compose pull chatluna
docker compose up -d chatluna
docker compose logs -f chatluna
```

`pull` 下载配置中指定的镜像，`up -d` 用新镜像重新创建容器。如果你在 `.env` 中用 `CHATLUNA_TAG` 指定了版本，记得先改成目标版本。

为什么更换了镜像，某个插件却还是旧版本？官方镜像在第一次启动时将实例模板复制到 `/data/instances/default/`。之后，这个目录跟着数据卷保留下来。要更新里面的插件，可以打开[插件市场](../usage/plugins#updating-plugins)。

## 命令行实例 {#cli}

在[项目模板](../starter/cli)创建的实例目录里运行以下命令，先看一下计划更新哪些插件。

```sh
yarn chatluna update --dir . --plugins --dry-run
```

`--dir .` 指定当前实例，`--plugins` 将更新范围限定在实例的插件依赖。去掉 `--dry-run`，就可以按提示确认更新了。如果实例交给了[系统服务](./service)管理，请先停止服务，避免更新期间被系统重新拉起。

```sh
yarn chatluna update --dir . --plugins
```

启动器会停止正在运行的实例，把 `package.json` 和锁文件保存到 `data/chatluna/update-snapshots/` 下，再安装新的依赖。安装完成后，它会临时启动一个工作进程，检查能否在 60 秒内收到 `ready` 消息。检查结束后，这个进程就会退出。

更新成功后，按原来的方式重新启动实例。例如，之前在终端中运行的实例可以这样启动。

```sh
yarn chatluna start --dir .
```

### 如果更新失败 {#rollback}

如果安装依赖失败，或新的工作进程未能按时启动，启动器会尝试从这次更新的快照中还原依赖文件，重新安装并再次检查启动情况。

如果回滚也失败了，终端会打印这次快照所在的目录。你可以在实例目录中运行 `yarn chatluna repair --dir .` 生成报告，按提示让本地编程助手[尝试修复](/api/cli#维护诊断)。要连同数据库和插件数据一起恢复，请使用[更新前的完整备份](./backup)。
