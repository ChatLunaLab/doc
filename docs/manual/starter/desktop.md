# 桌面客户端

ChatLuna 桌面客户端把本地实例托管、系统托盘常驻与控制台界面整合在一个原生应用中，适合在个人电脑上直接使用，也支持连接已部署在远程服务器上的 ChatLuna 实例。

::: warning 内测获取方式
公测后各平台安装包将发布至 GitHub Releases。当前封闭内测期间，请通过[内测报名问卷](https://wj.qq.com/s2/28498345/j60d/)获取内测安装包下载地址。
:::

## 选择安装包

桌面客户端提供 **Full** 与 **Lite** 两种构建变体，核心功能一致，区别在于是否内置 Node.js 运行环境。

| 版本 | 内置内容 | 运行环境要求 | 提供架构 |
| :--- | :--- | :--- | :--- |
| **Full（推荐）** | 内置 Node.js 26 LTS（`26.14.0`）、Yarn `4.18.1` 与完整运行模板 | 无需预先安装任何开发环境，支持离线首次启动 | macOS（`arm64`）、Windows（`x64`）、Linux（`x64`） |
| **Lite** | 仅含客户端外壳与模板，体积更小 | 复用本机 Node.js（`>= 24`）；未检测到时可在启动页在线下载便携版 Node.js 26 LTS，或直接连接远程实例 | macOS（`arm64` / `x64`）、Windows（`x64` / `arm64`）、Linux（`x64`） |

Lite 版在启动页下载便携版 Node.js 26 LTS 时，会优先从国内镜像（`npmmirror`）拉取并校验 SHA-256，若不可达则自动回退至 `nodejs.org` 官方源；你也可以点击 `Select Node Binary` 手动指定本机已安装的 Node 可执行文件。

### 各平台安装包格式

| 系统 | 架构 | 安装包格式 |
| :--- | :--- | :--- |
| macOS | Apple Silicon（`arm64`）/ Intel（`x64`，仅 Lite） | `.dmg`、`.zip` |
| Windows | `x64` / `arm64`（仅 Lite） | `.exe`（NSIS 安装程序）、`.zip` |
| Linux | `x64` | `.deb`、`.AppImage` |

## 安装步骤

- **macOS**：双击打开 `.dmg`，将 `ChatLuna` 拖入「应用程序」文件夹后打开。
- **Windows**：运行 `.exe` 安装程序，可自定义安装目录，完成后从桌面或开始菜单启动。
- **Linux**：按发行版选择 `.deb` 或 `.AppImage`（部分发行版运行 AppImage 需先安装 `libfuse2`）：

::: code-group

```sh [Linux (.deb)]
sudo dpkg -i ChatLuna-*.deb
```

```sh [Linux (.AppImage)]
chmod +x ChatLuna-*.AppImage
./ChatLuna-*.AppImage
```

:::

::: details 首次启动遇到系统安全提示
内测预览版尚未进行商业代码签名，首次打开可能触发系统拦截：

- **macOS（Gatekeeper）**：打开「系统设置 → 隐私与安全性」，点击底部的「仍要打开」；或在终端执行以下命令移除隔离属性：

```sh
xattr -cr /Applications/ChatLuna.app
```

- **Windows（SmartScreen）**：在「Windows 已保护你的电脑」弹窗中点击「更多信息」→「仍要运行」。
:::

## 首次启动

桌面客户端首次启动时会自动完成以下步骤，整个过程无需命令行操作：

1. 在 `~/.chatluna/instances/default` 创建并初始化默认本地实例。
2. 复用与 CLI 相同的守护进程与锁文件机制启动服务，默认监听端口 `5028`（端口被占用时自动改用空闲端口）。
3. 服务就绪后由客户端完成本地会话自动登录，**不会弹出访问令牌输入框**，直接进入 `/setup` [初始化向导](../quickstart)。

![桌面客户端主窗口](/webui/desktop-window.png)

如果本地环境缺少 Node.js（Lite 版）或你想直接连接远程服务器，启动页会显示以下快捷按钮：

- `Download Node 26 LTS`：自动下载并校验便携版 Node.js 26 LTS 后启动实例。
- `Select Node Binary`：手动选择本机已安装的 Node 可执行文件（`>= 24`）。
- `Connect Remote URL`：直接添加远程服务器地址，不启动本地实例。

## 桌面端专属功能

### 系统托盘

点击或右键系统托盘图标可快速操作运行中的实例：

- **`Instances` 菜单**：查看已配置的本地与远程实例及运行状态，随时切换当前窗口显示的实例，或对本地实例执行 `Start` / `Stop` / `Restart` 与 `Open in Browser`。
- **后台常驻与自启**：直接勾选 `Close to Tray`（关闭窗口时隐藏到托盘继续运行）和 `Launch at Login`（开机自动启动）。
- **快捷入口**：通过 `Open ChatLuna Data Folder` 在文件管理器中直接打开 `~/.chatluna/`，通过 `Desktop Settings…` 跳转桌面设置，选择 `Quit ChatLuna` 彻底退出客户端与托管进程。

### 连接远程服务器

如果你已在云服务器、NAS 或 Docker 中部署了 ChatLuna，可以通过桌面客户端统一管理远程实例：

1. 在启动页点击 `Connect Remote URL`（或在已有实例运行后通过实例管理添加远程地址）。
2. 输入远程控制台地址（例如 `https://chatluna.example.com`）并点击 `Connect`。
3. 在窗口中输入该远程实例的访问令牌登录。之后即可通过系统托盘的 `Instances` 菜单在本地与远程实例之间随时切换。

### 外观定制

在控制台点击「设置」，进入「桌面端」分组下的「外观与材质」与「窗口与托盘」页面（部分外观项也可在「通用 → 外观」中调整）：

- **窗口背景材质**：支持「仅侧边栏（默认）」、「全窗口」和「禁用（纯色）」三种模式；开启「禁用半透明效果」可强制使用实色背景以提升文字对比度并降低图形开销。
- **Windows 11 背景材质**：在 Windows 11 上可进一步选择 `Mica`、`Mica Alt` 或 `Acrylic`，并在启用全窗口材质或背景图时调节「主视图遮罩不透明度」。
- **自定义背景图像**：点击「选择图像」加载本地图片（支持 PNG、JPG、WebP、GIF、AVIF，单张上限 `12 MB`），可调节「背景图像不透明度」、「背景图像模糊半径」和「背景缩放模式」（「填充裁剪（Cover）」、「完整适配（Contain）」、「拉伸填充（Fill）」）。所选图片仅保存在本机 `~/.chatluna/desktop-backgrounds/`，不会上传到服务器或跨设备同步。
- **窗口与内存控制**：支持配置「关闭窗口时最小化至托盘」、「隐藏至托盘时释放渲染内存」、「开机自动启动」以及「后台实例视图缓存上限」（1 至 6 个实例）。

![桌面端外观与托盘设置](/webui/desktop-settings.png)

### 协议链接（Deep Link）

桌面客户端会注册 `chatluna://` 自定义协议，允许从浏览器、快捷指令或外部脚本直接唤起窗口并打开指定实例的特定页面：

```text
chatluna://open/<instanceId>
chatluna://open/<instanceId>/chat
```

出于安全考虑，协议链接仅响应已在客户端注册过的实例 ID，并自动忽略包含令牌、密钥或认证参数的查询串。

## 升级备份

- **升级方式**：下载新版安装包直接覆盖安装即可。下次启动时，客户端会自动检测内置运行模板是否有更新，并同步核心依赖与运行文件；你的 `chatluna.yml`、`.env`、`data/` 以及自行安装的插件均会被完整保留。如果升级过程中依赖安装失败，系统会自动回滚至升级前的状态。
- **数据位置**：桌面客户端与 CLI 共用根目录 `~/.chatluna/`（Windows 为 `%USERPROFILE%\.chatluna\`，可通过环境变量 `CHATLUNA_HOME` 修改），默认实例位于 `~/.chatluna/instances/default/`。
- **备份与迁移**：先在托盘点击 `Quit ChatLuna` 完全停止实例，再完整复制 `~/.chatluna/` 目录即可。

## 下一步

- [快速上手](../quickstart)：完成 4 步初始化向导并发送第一条消息。
- [常用场景](/manual/ops/scenarios)：按步骤接入 QQ、飞书、Discord 或配置拟人角色与 MCP 助手。
- [控制台](../usage/webui)：了解控制台各页面的布局与用途。
