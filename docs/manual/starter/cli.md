# 通过命令行运行 {#cli}

桌面客户端在本地启动 ChatLuna 时，使用的是一个名为 `chatluna` 的命令行启动器 (CLI)。如果你习惯在终端里工作，也可以直接使用这个启动器。启动后，在浏览器里就能打开和桌面端一样的控制台。

:::tip 前提条件

- 已安装 [Node.js](https://nodejs.org/) 24 或更高版本。我们推荐使用 Node.js 26 LTS。
- 已安装 Git，且可以在终端中运行 `yarn`。模板仓库自带 Yarn 4.18.1。
- 已通过[内测申请](https://wj.qq.com/s2/28498345/j60d/)，可以访问 GitHub 上的 `ChatLunaLab/boilerplate` 仓库。
:::

## 创建一个实例 {#create-an-instance}

我们准备了一个包含默认配置和常用插件的项目模板。打开终端，进入你想存放项目的目录，运行以下命令。

```sh
git clone https://github.com/ChatLunaLab/boilerplate.git my-bot
cd my-bot
yarn install
```

这里我们把项目命名为 `my-bot`，你也可以换成自己喜欢的名字。安装好依赖后，在这个目录下启动 ChatLuna。

```sh
yarn chatluna start --dir .
```

`--dir .` 告诉启动器使用当前目录作为**实例目录**。打开这个目录，你会看到 `chatluna.yml`，里面列出了要加载的插件和它们的配置。以后在控制台里修改插件配置时，改动也会写回这个文件。

服务启动后，终端会显示控制台地址，默认为 `http://127.0.0.1:5028`。如果没有预先设置 `CHATLUNA_TOKEN`，首次启动时还会打印一行 `Access token: …`。请保存这个令牌，用它登录控制台，就可以跟着[快速上手](../quickstart)配置模型了。

:::tip 在服务器上运行？
`127.0.0.1` 只能从运行 ChatLuna 的那台机器访问。要在自己的电脑上打开服务器上的控制台，请参考[远程访问](../ops/scenarios#remote-access)。
:::

## 在后台运行 {#running-in-the-background}

刚才的命令会占用当前终端。按下 `Ctrl+C` 可以停止实例。如果希望关掉终端后机器人仍然在线，可以在下次启动时加上 `-d` 选项。

```sh
yarn chatluna start --dir . -d
```

这时启动器会把日志写到 `~/.chatluna/logs/` 下。要停止这个实例，回到 `my-bot` 目录运行下面的命令。

```sh
yarn chatluna stop --dir .
```

`-d` 只对这次启动生效。如果你想让 ChatLuna 随系统启动，可以把它交给 systemd 或 launchd 管理。这种情况下，请使用最开始的前台命令，让系统服务管理器跟踪启动器进程。

### 启动器是如何工作的？ {#supervisor}

`chatluna start` 会启动一个守护进程 (Supervisor)，再由它创建实际运行 ChatLuna 的工作进程。即使使用前台命令，守护进程也会监控工作进程的状态。

如果工作进程意外退出或长时间没有响应，守护进程会尝试重启它。如果工作进程在启动时反复崩溃，守护进程会尝试恢复上一次能正常启动的配置。仍然无法启动时，它会尝试进入安全模式。

## 管理多个实例 {#multiple-instances}

假设你想在本机试用一个新插件，又希望正在运行的机器人继续使用原来的配置。你可以用同一份模板再创建一个目录，比如 `test-bot`。两个实例各自有独立的插件依赖、配置和数据。要同时运行它们，可以在启动第二个实例前用环境变量 `CHATLUNA_PORT` 指定另一个端口，比如 `5029`。

除了用 `--dir` 指定目录，启动器也可以按名称管理实例。默认情况下，这些实例和桌面客户端创建的实例一起存放在 `~/.chatluna/instances/` 下。你可以运行以下命令查看它们。

```sh
yarn chatluna list
```

注意，前面创建的 `my-bot` 如果放在这个目录之外，就不会出现在列表里。你仍然可以回到 `my-bot` 目录，运行 `yarn chatluna start --dir .` 启动它。

## 更新插件 {#updating-plugins}

在实例目录中运行以下命令，可以先看一下哪些插件会被更新。

```sh
yarn chatluna update --dir . --plugins --dry-run
```

确认版本后，去掉 `--dry-run` 再执行一次。启动器会先备份 `package.json` 和锁文件，再安装依赖并检查实例能否正常启动。如果更新后的实例启动失败，启动器会尝试回滚。

关于更新和回滚的详细步骤，请参考[更新实例](../ops/updates#cli)。完整的命令列表见 [CLI 参考](/api/cli)。
