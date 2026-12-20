# 使用 Docker 部署 {#docker}

如果你的服务器或 NAS 上已经运行着其他 Docker 应用，可以像管理它们一样，用 Docker Compose 来管理 ChatLuna。官方镜像中已经包含了 Node.js。

:::tip 前提条件

- 已安装 Docker Desktop，或 Docker Engine 和 Compose v2。你可以运行 `docker compose version` 检查一下。
- 已通过[内测申请](https://wj.qq.com/s2/28498345/j60d/)，并获得了拉取镜像的权限。
:::

目前我们提供的镜像适用于 `linux/amd64`。如果你的设备使用 ARM64 处理器，请跳到[从源码构建镜像](#build-from-source)。

## 登录镜像仓库 {#registry}

内测期间，ChatLuna 的镜像托管在 GitHub Container Registry (GHCR) 的私有仓库中。请在准备运行 ChatLuna 的机器上执行下面的命令，将 `YOUR_USERNAME` 替换成你的 GitHub 用户名。

```sh
docker login ghcr.io -u YOUR_USERNAME
```

看到 `Password:` 时，粘贴一个带有 `read:packages` 权限的 GitHub 个人访问令牌。你可以在 GitHub 的 [Tokens (classic)](https://github.com/settings/tokens) 页面创建它。注意，这里需要选择 **Tokens (classic)**，使用细粒度令牌 (Fine-grained token) 拉取镜像会得到 `unauthorized` 错误。

## 使用 Docker Compose {#docker-compose}

新建一个目录，在其中创建一个名为 `compose.yml` 的文件，写入以下内容。

```yaml [compose.yml]
services:
  chatluna:
    image: ghcr.io/chatlunalab/chatluna:${CHATLUNA_TAG:-edge}
    restart: unless-stopped
    init: true
    ports:
      - '127.0.0.1:${CHATLUNA_PORT:-5028}:5028'
    volumes:
      - chatluna:/data
    environment:
      TZ: ${TZ:-Asia/Shanghai}
      CHATLUNA_TOKEN: ${CHATLUNA_TOKEN:-}

volumes:
  chatluna: {}
```

这个例子使用的是完整版镜像 `edge`。它预装了 Python、Go、Git、Chromium 和 FFmpeg，方便机器人在容器里运行脚本、浏览网页或处理音视频。如果你只打算调用远程模型来聊天，可以使用体积更小的 `edge-lite`。

在 `compose.yml` 所在的目录中运行以下命令。

```sh
docker compose up -d
docker compose logs -f chatluna
```

第一个命令会拉取镜像并在后台启动容器。第二个命令会显示 ChatLuna 的启动日志。如果你没有设置 `CHATLUNA_TOKEN`，第一次启动时会在日志里看到类似下面的输出。

```text
[chatluna-server] Access token: <自动生成的访问令牌>
```

请保存这个令牌，稍后登录控制台时会用到它。现在可以按 `Ctrl+C` 退出日志查看，容器会继续运行。

:::details 在 Linux 或 macOS 上使用安装脚本
如果你已经克隆了 [ChatLuna 源码仓库](./source#clone)，也可以在仓库根目录运行安装脚本，让它帮你生成 `compose.yml` 和 `.env` 并启动容器。

```sh
sh docker/install.sh
```

按提示选择安装目录和镜像版本 (`full` 或 `lite`)。在 `release channel` 这一步，内测期间请输入 `edge`。如果其余选项都使用默认值，脚本会将文件写入 `~/chatluna`，并在启动后打印控制台地址。
:::

## 打开控制台 {#open-the-console}

如果 Docker 就运行在本机，在浏览器中打开 [http://127.0.0.1:5028](http://127.0.0.1:5028)，输入刚才保存的令牌即可。登录后，你可以跟着[快速上手](../quickstart)配置模型和聊天平台。

如果你是在服务器上运行 Docker，直接在自己的电脑上打开这个地址就行不通了。`127.0.0.1` 指向的是你自己的电脑，而上面的 Compose 配置只允许从服务器本机访问控制台。

一种简单的做法是通过 SSH 转发端口。在**自己的电脑**上运行下面的命令，将 `user@server` 换成你平时登录服务器用的用户名和地址。

```sh
ssh -N -L 5028:127.0.0.1:5028 user@server
```

保持这个终端窗口打开，再访问 `http://127.0.0.1:5028`，就能看到服务器上的控制台了。如果想通过域名访问，请参考[公网部署](../ops/deployment)。

## 修改配置 {#configuration}

上面的 Compose 文件使用了一些带有默认值的环境变量。比如，想要改用精简版镜像，并把本机端口改为 `8080`，只需在 `compose.yml` 旁边新建一个 `.env` 文件。

```dotenv [.env]
CHATLUNA_TAG=edge-lite
CHATLUNA_PORT=8080
```

再次运行 `docker compose up -d` 后，本机的控制台地址就变成了 `http://127.0.0.1:8080`。如果你还在使用上面的 SSH 隧道，记得把转发参数改为 `-L 5028:127.0.0.1:8080`。这样，你自己电脑上的访问地址依然是 `http://127.0.0.1:5028`。

你也可以在 `.env` 文件中用 `TZ` 指定时区，或用 `CHATLUNA_TOKEN` 指定自己的访问令牌。

## 更新镜像 {#updating}

你可能已经注意到，`compose.yml` 中有一行 `chatluna:/data`。这里的 `chatluna` 是一个由 Docker 管理的数据卷。第一次启动时，ChatLuna 会在卷内的 `/data/instances/default` 目录创建默认实例。之后，即使重建容器，只要继续挂载原来的卷，就可以沿用之前的配置、插件和数据库。

内测期间，我们建议先备份数据卷，再回到部署目录运行以下命令。

```sh
docker compose pull
docker compose up -d
```

镜像和数据卷中的插件可以分别更新。下面的命令会在容器中运行 ChatLuna 的[命令行启动器](./cli#updating-plugins)，更新当前实例的插件。

```sh
docker compose exec chatluna chatluna update --plugins
```

## 从源码构建镜像 {#build-from-source}

如果你使用的是 ARM64 设备，或者想试试自己修改过的 ChatLuna，可以[克隆源码仓库](./source#clone)，然后在仓库根目录下运行以下命令。

```sh
docker compose -f docker/compose.yml up -d --build
docker compose -f docker/compose.yml logs -f chatluna
```

这里使用的是仓库里的 `docker/Dockerfile.dev`。Docker 会在构建镜像时安装依赖并编译源码。等服务启动后，就可以按前面的说明[打开控制台](#open-the-console)了。
