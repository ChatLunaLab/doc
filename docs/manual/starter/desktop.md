# 桌面客户端 {#desktop}

使用桌面客户端时，你只需要像平常一样打开 ChatLuna。客户端会在本机启动一个 ChatLuna 实例，并自动登录它的控制台。已经在服务器上部署了 ChatLuna？你也可以直接[连接到远程实例](#remote-instance)。

## 选择安装包 {#choosing-a-package}

目前，macOS、Windows 和 Linux 的安装包都通过[封闭内测](https://wj.qq.com/s2/28498345/j60d/)提供。打开下载页时，你会看到有些平台同时提供了 Full 和 Lite 两个版本。该选哪一个呢？

ChatLuna 需要 Node.js 来运行本地实例。**Full** 版已经包含了 Node.js 26 和完整的运行模板，第一次启动时即使离线也能完成安装。大多数情况下，我们推荐下载这个版本。

如果你的电脑上已经安装了 Node.js 24 或更高版本，可以下载体积较小的 **Lite** 版。两个版本提供的桌面功能是一样的。对于只连接远程实例的用户，使用 Lite 版就足够了。

:::tip 下载页上只有 Lite 版？
目前，搭载 Intel 处理器的 Mac 和 Windows on Arm 设备只提供 Lite 版。首次启动时，如果 ChatLuna 没有找到合适的 Node.js，点击 `Download Node 26 LTS` 就可以让它自动下载。你也可以点击 `Select Node Binary`，手动选择已安装的 Node.js 可执行文件。
:::

## 安装 {#installation}

### macOS {#macos}

在苹果菜单中打开「关于本机」。如果你看到的是 Apple 芯片，请下载 `arm64` 版本。如果是 Intel 处理器，请下载 `x64` 版本。

双击打开 `.dmg` 文件，将 ChatLuna 拖到「应用程序」文件夹中，然后从这里打开它。

### Windows {#windows}

大多数 Windows 电脑使用 `x64` 版本。使用 Windows on Arm 时，请选择 `arm64` 版本。双击下载好的 `.exe` 文件，按照提示安装，然后从开始菜单打开 ChatLuna。

:::details 首次打开时遇到系统提示？
内测版尚未签名。确认安装包来自内测下载页后，在 macOS 上可以打开「系统设置 → 隐私与安全性」，找到 ChatLuna 并点击「仍要打开」。如果 Windows 显示「Windows 已保护你的电脑」，点击「更多信息」即可看到「仍要运行」选项。
:::

### Linux {#linux}

目前我们提供 `x64` 的 Debian 软件包和 AppImage。在下载目录中，按你选择的格式运行相应的命令。

::: code-group

```sh [Debian / Ubuntu]
sudo apt install ./ChatLuna-*.deb
```

```sh [AppImage]
chmod +x ChatLuna-*.AppImage
./ChatLuna-*.AppImage
```

:::

安装 `.deb` 包后，从应用程序菜单打开 ChatLuna 即可。如果运行 AppImage 时提示找不到 `libfuse.so.2`，请先安装发行版提供的 FUSE 2 兼容库。

## 第一次启动 {#first-launch}

第一次打开 ChatLuna 时，客户端会创建一个名为 `default` 的本地实例。等它启动后，窗口中会出现初始化向导。跟着[快速上手](../quickstart)选好模型，就可以开始对话了。

![ChatLuna 桌面客户端主窗口](/webui/desktop-window.png)

如果希望关掉窗口后机器人继续运行，请在系统托盘菜单中勾选 `Close to Tray`。这样，关闭窗口时 ChatLuna 就会收起到系统托盘。勾选 `Launch at Login` 还可以让它在你登录系统时自动启动。

你随时可以从托盘的 `Instances` 菜单切换实例、重启本地实例，或是用 `Open in Browser` 在浏览器里打开同一个控制台。

## 连接到远程实例 {#remote-instance}

假设你已经在家里的 NAS 上运行了 ChatLuna。要在笔记本上查看那里的对话记录，只需让桌面客户端连接到 NAS 上的实例。

```mermaid
flowchart TB
    Desktop["桌面客户端"] -->|启动和管理| Local["本地实例<br/>个人电脑"]
    Desktop -->|远程连接| Remote["远程实例<br/>服务器或 NAS"]
    Browser["浏览器"] -->|访问控制台| Remote
```

先确认你能在笔记本的浏览器里打开[远程控制台](../ops/scenarios#remote-access)。接着，在客户端启动页点击 `Connect Remote URL`，填入相同的地址并点击 `Connect`。如果你已经进入了本地实例，也可以在实例管理中添加远程地址。

第一次连接时，请使用远程实例的访问令牌登录。

连接后，机器人依然运行在 NAS 上。即使退出桌面客户端，你的机器人也会继续在线。

## 桌面端设置 {#desktop-settings}

在「设置 → 桌面端」中，你可以调整窗口的背景材质、设置背景图片，或是更改窗口和托盘的行为。例如，如果你经常在几个实例之间切换，可以调整后台缓存的实例视图数量。背景图片只保存在这台电脑上。

![桌面端的外观、窗口和托盘设置](/webui/desktop-settings.png)

:::details 从浏览器或快捷指令打开指定实例
安装客户端后，可以通过 `chatluna://` 链接打开已添加的实例。将下面的 `<instanceId>` 替换为实例 ID。第一个链接打开实例，第二个直接打开聊天页面。

```text
chatluna://open/<instanceId>
chatluna://open/<instanceId>/chat
```
:::

## 更新客户端 {#updating}

下载新版安装包并覆盖安装即可。下次启动时，客户端会更新本地实例的运行模板，保留你的 `chatluna.yml`、`.env`、`data/` 和自己安装的插件。

## 备份本地实例 {#backup}

先在托盘菜单中选择 `Open ChatLuna Data Folder` 打开数据目录，再选择 `Quit ChatLuna` 退出客户端。等本地实例停止后，复制整个目录即可。默认目录是 `~/.chatluna/`，在 Windows 上是 `%USERPROFILE%\.chatluna\`。远程实例的数据则需要在运行它的服务器上备份。
