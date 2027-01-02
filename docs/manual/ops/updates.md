# 更新实例 {#updating}

更新前，你可以在[更新日志](/releases/)中查看新功能、默认设置和插件接口的变化。

如果你想用某个插件刚发布的功能，可以直接在「插件市场 → 可更新」中找到它。打开详情，查看「更新日志」，选中要更新的插件并确认。页面提示「需要重启」时，再按提示重启实例。详见[更新插件](../usage/plugins#updating-plugins)。

如果要更新桌面客户端、Docker 镜像或一次更新多个依赖，建议先[备份实例](./backup)。这样，即使新版本改变了数据的存储方式，你也可以用更新前的版本和备份恢复运行。

:::tip 从旧版升级
从 alpha.4 升级到 [alpha.5](/releases/v2.0.0-alpha.5.md) 时，已有对话可以直接打开。如果你维护的前端插件使用了 `useConversation()`，请按[升级指南](/guide/develop/updating#alpha-5)调整读取消息的方式。

从更早的版本升级时，启动器还会迁移[图片处理插件和旧版 HTML 组件](/releases/v2.0.0-alpha.4.md#interactive-replies)的配置。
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

从 alpha.4 起，官方镜像会在启动时比较镜像内的模板和数据卷中上次同步的模板。模板有变化时，容器会先迁移 `/data/instances/default/` 下的实例，再启动 ChatLuna。你自己安装的插件和实例数据会保留下来。迁移失败时，启动器会尝试回滚，容器会继续用卷中的文件启动。

如果你想自行安排迁移时间，可以在 `compose.yml` 的 `services.chatluna.environment` 中设置 [`CHATLUNA_AUTO_MIGRATE`](/api/environment#auto-migrate) 为 `"false"`。需要迁移时，移除这项设置，执行 `docker compose up -d chatluna` 重新创建容器。

## 命令行实例 {#cli}

### 同步实例模板 {#migrate}

从 alpha.3 升级时，项目里的启动器还没有 `migrate` 命令。先安装新版[全局启动器](../starter/cli#install-the-launcher)，再进入已有实例的目录，预览这次迁移。

```sh
npm install -g chatluna@alpha
chatluna migrate --dir . --dry-run
```

`--dir .` 指定当前目录。对于用 `chatluna create my-bot` 创建的受管实例，把 `--dir .` 换成 `my-bot` 即可。

终端会列出要更新的依赖、补丁和配置。例如，从 alpha.3 的默认模板升级时，你会看到 `@chatluna/image-preview` 和 `@chatluna/image-describe` 合并到了 `@chatluna/image`。预览时，正在运行的实例可以继续接收消息。

确认迁移计划后，去掉 `--dry-run` 再运行一次。如果你用[系统服务](./service)管理实例，请先停掉该服务，避免它在迁移期间重新启动实例。

```sh
chatluna migrate --dir .
```

确认后，启动器会停止实例，保存快照，同步内置依赖和补丁，再将已有的配置迁移到新版本。安装完成后，启动器会临时启动一个工作进程，检查它能否在 60 秒内就绪。检查结束后，临时进程就会退出。

迁移成功后，按原来的方式启动实例。例如，在终端中运行的实例可以这样启动。

```sh
chatluna start --dir .
```

### 更新插件 {#plugins}

如果你还想更新自己安装的插件，可以先查看能够升级到哪些版本。

```sh
chatluna update --dir . --plugins --dry-run
```

去掉 `--dry-run` 即可按提示更新。省略 `--plugins` 时，`chatluna update` 还会检查全局启动器的版本。全局启动器更新成功后，新版本会接着处理模板迁移和插件更新。详见[维护命令](/api/cli-maintenance#update)。

### 如果更新失败 {#rollback}

如果安装依赖失败，或工作进程未能按时就绪，启动器会尝试从 `data/chatluna/update-snapshots/` 下的快照恢复文件，重新安装依赖并检查启动情况。

迁移快照包括包清单、锁文件、配置和补丁。插件更新另存一份依赖快照。要连同数据库和插件数据一起恢复，请使用[更新前的完整备份](./backup)。

如果回滚也失败了，终端会打印这次快照所在的目录。你可以在实例目录里运行 [`chatluna repair --dir .`](/api/cli-maintenance#repair) 生成报告。
