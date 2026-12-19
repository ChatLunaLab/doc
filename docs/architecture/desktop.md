# 桌面客户端

ChatLuna Desktop 是基于 Electron（`45.6.1`）与 Cordis 4 构建的跨平台桌面壳层，直接复用 `chatluna` 启动器的实例监管管线与 WebUI 前端，不包含冗余的外层管理页面。它同时支持托管本地实例、接入本机外部实例以及连接远程 HTTPS 实例，并提供原生窗口材质、系统托盘、自动运行时同步与本地免密登录。

## 模块边界

桌面端拆分为四个职责清晰、边界严格的包，核心运行时库不反向依赖任何 Electron 代码：

| 包名 | 目录 | 职责与运行位置 |
| --- | --- | --- |
| `@chatluna/desktop` | `packages/desktop/core` | 零 Electron 依赖的共享契约：注册表与外观类型、`ViewPoolLru`、Node 26 选型与镜像规则、控制信道消息解析、`chatluna://` 深度链接校验 |
| `@chatluna/desktop-app` | `packages/apps/desktop/app` | Electron 主进程 Cordis 内核、5 个核心服务、5 个生命周期子插件、Preload 沙箱脚本、启动页 `splash/index.html` 与多平台打包脚本 |
| `@chatluna/desktop-bridge` | `packages/apps/desktop/bridge` | 运行在受管 Node worker 中的零 `cordis` 运行时导入插件（随 `app.asar.unpacked/dist/bridge/index.js` 解包），通过私有管道与主进程双向通信 |
| `@chatluna/desktop-webui` | `packages/desktop/webui` | 双面 WebUI 插件：普通浏览器中检测到无 `window.__CHATLUNA_DESKTOP__` 时直接退出；在桌面端内注册「设置 → 常规 → 外观」插槽与「设置 → 桌面端」独立页签 |

```mermaid
flowchart TB
    subgraph Main["Electron 主进程 (Cordis 4 Context)"]
        Launcher["Launcher + packageLayout 迁移"]
        Reg["DesktopRegistryService (~/.chatluna/desktop.json)"]
        NodeSvc["DesktopNodeService (Node 26 解析与下载)"]
        Ctrl["DesktopControlService (私有 UDS / Named Pipe)"]
        Inst["DesktopInstancesService (复用 startSupervisedInstance)"]
        Win["DesktopWindowService (LRU BrowserWindow 池 + Splash)"]
        Plugins["子插件: materials / ipc / tray / deeplink / lifecycle"]
    end

    subgraph Renderers["沙箱渲染进程 (sandbox + contextIsolation)"]
        BW1["BrowserWindow (persist:instance-A)\npreload/instance.cjs → window.__CHATLUNA_DESKTOP__"]
        Splash["WebContentsView Splash 遮罩\n(仅启动/错误态挂载，首帧后销毁)"]
        BW1 -.-> Splash
    end

    subgraph Worker["受管本地 Node Worker (独立 Node 24/26 进程)"]
        Sup["Supervisor (.chatluna.lock)"]
        Bridge["@chatluna/desktop-bridge (prelude 注入)"]
        Server["chatluna-http-server (5028) + chatluna_server + WebUI"]
        Sup --> Bridge
        Sup --> Server
    end

    Inst --> Launcher
    Inst --> NodeSvc
    Inst -->|"spawnWorker (独立节点)"| Sup
    Bridge <-->|"私有 UDS / Named Pipe + 一次性 Token"| Ctrl
    Win --> BW1
    BW1 <-->|"HTTP / WS / SSE + chatluna-bg://"| Server
```

### 主进程 Cordis 装配顺序

`packages/apps/desktop/app/src/main/index.ts` 在 `app.whenReady()` 之后按依赖顺序挂载 Cordis 插件：

1. 并行挂载基础设施服务：`Launcher`、`packageLayout`（自动迁移注册）、`DesktopRegistryService`、`DesktopNodeService`、`DesktopControlService`。
2. 依次挂载 `DesktopInstancesService` 与 `DesktopWindowService`。
3. 并行挂载 5 个生命周期子插件：`materials`、`ipc`、`tray`、`deeplink`、`lifecycle`。
4. 所有 IPC 与事件处理器就绪后，再调用 `ctx.desktop_window.open()` 展示窗口。

## 窗口隔离模型

1. **按实例隔离的沙箱 `BrowserWindow` 池**：每个活跃实例独占一个 `BrowserWindow`，使用独立的 Electron Session 分区 `persist:instance-<id>`，隔离 Cookie、缓存与本地存储。渲染进程强制开启 `sandbox: true`、`contextIsolation: true`、`nodeIntegration: false`、`webSecurity: true`，并仅通过 `preload/instance.cjs` 暴露最小无特权桥接对象 `window.__CHATLUNA_DESKTOP__`。
2. **为何不把 WebUI 放进透明 `WebContentsView`**：为了规避 Electron 在 macOS 上透明 `WebContentsView` 帧合成残影问题（`#42335`），主 WebUI 直接承载于 `BrowserWindow` 中；而启动、停机或报错界面使用单个不透明的 `WebContentsView`（`src/splash/index.html` + `preload/splash.cjs`）覆盖在当前 `BrowserWindow` 之上，避免启动或重启时切换窗口闪烁。待真实 WebUI 完成首次绘制（`reportInstanceChrome`）后，`DesktopWindowService.destroySplash()` 会彻底销毁启动页进程，不残留第二个空闲 Chromium 渲染进程。
3. **有界 LRU 池与内存控制**：多实例切换由 `ViewPoolLru` 管理，默认保留最多 3 个热实例窗口（可在「设置 → 桌面端」调整为 1–6），超出上限按 LRU 回收。隐藏到系统托盘且启用「隐藏至托盘时释放渲染内存」时，清空窗口池释放内存；未发送的聊天草稿持久化在 `@chatluna/ui-storage`（按 `(instanceId, conversationId)` 索引，最多保留 32 条），回收窗口后不丢草稿。
4. **统一的受管 Node Worker**：本地实例直接调用 `packages/cli/launcher` 的 `startSupervisedInstance()`，与 CLI 共用 `.chatluna.lock` 目录锁（防止 CLI 与桌面端重复启动同一实例）、配置迁移、更新维护与崩溃恢复流水线。桌面端启动的本地 worker 会附加 `--max-semi-space-size=8` 和 `--max-old-space-size=512` 的 V8 堆限制，并对回环流量设置 `Accept-Encoding: identity` 以省去本机编解码开销。

## Node.js 运行时解析（`DesktopNodeService`）

本地实例要求 Node.js `>= 24.0.0` 且 CPU 架构与当前系统一致，优先使用 Node 26 LTS（默认推荐版本 `26.14.0`，配套打包 Yarn `4.18.1`）。

### 候选优先级

`selectBestNodeCandidate()` 在满足架构与主版本 `>= 24` 的候选中按以下顺序排序：

1. **`custom`**：用户在实例配置中显式指定的 Node 可执行文件路径（只要兼容始终最高优先）。
2. **版本偏好**：Node 26 LTS 优先于其他兼容主版本（如 24.x / 25.x）。
3. **来源排序**：`bundled`（Full 版内置于 `resources/runtime/node/`） > `managed`（桌面端下载缓存于 `~/.chatluna/runtime/node/v<version>/`） > `system`（`PATH` 与常见系统目录） > `manager`（`nvm`、`fnm`、`volta`、`mise`、`asdf`、`scoop`）。
4. **同级比较**：按语义化版本从高到低选择。

### 便携下载

- **启动快速路径（`resolveFast`）**：优先核对 `~/.chatluna/runtime/node/last-node.json` 缓存文件的 `size` 与 `mtimeMs`，命中时直接复用而无需拉起子进程探测或扫描登录 Shell；未命中时先探测直接路径，全部失败才回退到完整的 `probeAll()`（包含 macOS/Linux 登录 Shell `PATH` 探测与版本管理器目录扫描）。
- **便携版下载（Lite 版按需触发）**：默认优先从中国镜像（`https://registry.npmmirror.com/-/binary/node`）拉取，失败后回退到官方 `https://nodejs.org/dist`（可用 `CHATLUNA_NODE_MIRROR` 覆盖）。下载过程强制拉取 `SHASUMS256.txt` 做 SHA-256 流式校验，通过后原子解压（macOS/Linux 用 `tar`，Windows 用系统内置 `System32\tar.exe`）并落盘至 `managed` 目录。

## 本地免密登录

托管本地实例在桌面端打开时无需手动输入访问令牌，也不在任何页面 URL 或渲染进程中暴露明文口令：

```mermaid
sequenceDiagram
    autonumber
    participant Main as DesktopInstancesService
    participant Ctrl as DesktopControlService (UDS / Named Pipe)
    participant Worker as Node Worker (@chatluna/desktop-bridge)
    participant Win as DesktopWindowService (BrowserWindow)

    Main->>Ctrl: issueToken(instanceId) 生成 24 字节随机 Token + generationId
    Main->>Worker: 通过 env 注入控制端点、Token、generationId，prelude 加载 bridge
    Worker->>Ctrl: connect + { type: "hello", token, instanceId, generationId, pid }
    Ctrl->>Ctrl: 校验 Token 与 instanceId（不匹配直接销毁 socket）
    Worker->>Ctrl: { type: "listening", host, port, url }
    Worker->>Ctrl: { type: "session", session }（由 ctx.chatluna_server.auth.issue() 预签发）
    Worker->>Ctrl: { type: "ready", url }（server + chatluna_server + chatluna_webui 就绪）
    Ctrl-->>Main: 触发 desktop/bridge-session 与 desktop/bridge-ready
    Main-->>Win: 通知实例就绪
    Win->>Win: 向 persist:instance-<id> 写入 HttpOnly SameSite=Strict Cookie (chatluna_session)
    Win->>Worker: BrowserWindow 加载 WebUI（同源 IPC consumeSession 一次性同步会话）
```

控制信道的关键约束：

- **端点隔离**：macOS/Linux 使用临时目录下的 Unix Domain Socket（`<tmpdir>/chatluna-desktop/ctrl-<pid>-<rand>.sock`），Windows 使用命名管道（`\\.\pipe\chatluna-desktop-<pid>-<rand>`）。
- **单向认证与身份绑定**：每条控制信道连接必须先发送 `hello` 帧验证一次性 Token；后续所有消息若 `instanceId` 与已认证身份不符会被立即断连。
- **一次性会话领取**：`window.__CHATLUNA_DESKTOP__.consumeSession()` 在主进程同时校验发送方 `WebContents` 与精确的页面 `origin`，读取一次后即从内存清除。
- **扩展桥接能力**：同一私有管道还承载原生系统通知（`notify`）、托盘动态操作（`tray-actions` / `invoke-tray-action`）、角标计数（`tray-badge`）、活跃任务计数（`active-tasks`，用于退出前原生弹窗确认）以及宿主断连保护（Electron 异常退出时 worker 感知管道关闭后自动优雅退出，不留孤儿进程）。

## 模板自动同步

重新安装或升级桌面客户端安装包时，应用内嵌的 `resources/template/` 会随之更新，但用户现有的 `~/.chatluna/instances/default` 仍停留在旧版内置包。`template-sync.ts` 解决了壳层与受管实例运行时脱节的问题：

1. **确定性指纹比对**：打包脚本为模板的 `package.json`、`.yarnrc.yml`、`vendor/` 和 `.patchbay/` 计算 SHA-256 指纹写入 `.template-stamp.json`。受管 `local` 实例每次启动前仅比对一份 JSON 文件，指纹一致时零开销直接跳过。
2. **仅同步内置运行时，不碰用户数据**：指纹变化时，先备份现有 `package.json`、`yarn.lock`、`.yarnrc.yml` 及 `vendor/`、`.patchbay/`、`.yarn/` 目录，然后合并 `package.json`（更新内置依赖与 `resolutions`、清理已废弃的内置包、保留用户从市场安装的第三方插件与自定义配置）。**绝不修改** `data/`、`chatluna.yml`、`cordis.yml`、`.env` 与 `external/`。
3. **离线快速路径**：若合并后的依赖与模板完全一致（无额外第三方包），直接复制模板附带的 `yarn.lock`，触发 `pm.ts` 的离线 `yarn install --immutable`（Full 版预置 `.yarn/cache`），可在数秒内无网完成升级。
4. **失败自动回滚**：安装失败（如离线且存在未缓存的第三方包）时，自动还原全部备份目录与清单文件，继续以原有运行时启动，确保实例不会因升级中断而无法使用。
5. **外部目录豁免**：`local-external` 实例与源码开发工作区完全跳过模板同步。

## 多实例注册表

### 多实例注册表（`~/.chatluna/desktop.json`）

`DesktopRegistryService` 以「临时文件 + 原子 `rename`」维护 `~/.chatluna/desktop.json`，支持三类实例：

- **`local`**：位于 `~/.chatluna/instances/<name>` 的受管本地实例。首次启动无实例时自动初始化 `local:default` 并扫描已有 CLI 实例。
- **`local-external`**：指向本机已有 CLI/源码工作区或本地 URL 的外部实例，仅在用户显式开启 `manageLifecycle` 时由桌面端监管。
- **`remote`**：连接远程 HTTPS 服务器的实例（URL 会自动剥离内嵌账密与 hash）。

源码开发运行（`yarn desktop:dev` / `yarn desktop:start`）会创建内存态的临时实例条目（`dev:workspace` / `start:workspace`），写入磁盘时自动过滤，不会污染用户的 `desktop.json`。

### 托盘保护

- `tray` 插件构建跨平台系统托盘，将多实例切换与当前实例启停/桥接动作收纳于二级「Instances」菜单，并提供外观快捷开关与开机自启（macOS/Windows 使用 `app.setLoginItemSettings`，Linux 写入 `~/.config/autostart/chatluna-desktop.desktop` 并附加 `--hidden`）。
- 关闭窗口时遵循 `closeToTray` 偏好（默认最小化至托盘后台保活）；真正退出前，`lifecycle` 插件检查 `totalActiveTasks()`，若本地实例仍有活跃任务正在运行，弹出原生确认框由用户决定继续运行还是停止并退出。

### 原生材质

- **跨平台材质（`materials.ts`）**：支持 `sidebar`（默认，仅侧边栏半透明、主卡片保持不透明）、`full`（全窗口）和 `opaque`（纯色）；全屏或开启「禁用半透明效果」时自动回退为 `opaque`。macOS 使用 `setVibrancy('sidebar' | 'under-window')` 与 `visualEffectState: 'followWindow'`；Windows 11 先设透明背景色再调用 `setBackgroundMaterial('mica' | 'tabbed' | 'acrylic')`（避免 Win32 不透明画刷破坏 Mica）；Linux 通过 WebUI CSS `backdrop-filter` 渲染。
- **本地壁纸与自定义协议（`background.ts`）**：用户选择的壁纸经主进程原生文件对话框校验扩展名（`png`/`jpg`/`jpeg`/`webp`/`gif`/`avif`）和 `12 MiB` 上限后，存入 `~/.chatluna/desktop-backgrounds/background-<ts>.<ext>` 并清理旧文件。壁纸通过注册为特权协议的 `chatluna-bg://local/<filename>` 提供给渲染进程（严格限制为安全 basename、拒绝路径穿越），避免在 IPC 和 CSS 中传递大体积 base64 数据，同时本地与远程实例共享同一份本机壁纸而不上传到远端服务器。

## 安全边界

### `chatluna://` 深度链接校验

`deeplink` 插件注册默认协议 `chatluna://`，格式限定为：

```text
chatluna://open/<instanceId>[/route/path[?safeQuery]]
```

`parseDesktopDeepLink()` 在跳转前执行严格过滤：

- 仅接受主机名为 `open` 且 `<instanceId>` 存在于当前注册表的链接，拒绝拉起未知外部地址。
- 拒绝包含 `username` 或 `password` 的 URL。
- 拒绝查询参数中包含任何敏感键名（`token`、`access_token`、`auth`、`authorization`、`key`、`api_key`、`secret`、`password`、`session`、`cookie`），防止外部链接诱导凭证注入或泄露。

### IPC 校验

- **发送方严格校验**：管理类 IPC（增删实例、探测/下载 Node、读取实例日志）在 `ipc.ts` 中严格校验 `event.sender === splashWebContents`；实例窗口 IPC（上报主题、更新外观、选取壁纸、领取一次性会话）严格校验 `ctx.desktop_window.isInstanceWebContents(event.sender)`，且外观补丁经过白名单过滤（不允许渲染进程直接指定任意 `backgroundImage` 路径）。
- **外链隔离**：实例窗口内的 `window.open` 与跨源 `will-navigate` 均被拦截，仅允许 `http:` / `https:` 外链交由系统默认浏览器打开。
- **Electron Fuses**：打包阶段通过 `scripts/apply-fuses.ts` 关闭 `RunAsNode`，禁止将客户端二进制作为通用 Node 解释器滥用。

## 下一步

- [桌面客户端安装指南](/manual/starter/desktop)：面向终端用户的下载、版本选型与远程连接步骤。
- [启动引导](./boot)：了解桌面端复用的 `Launcher`、Supervisor 与配置快照恢复机制。
- [观测存储](./storage)：了解 WebUI 主题同步与双面插件（`@chatluna/desktop-webui`）的加载边界。
