# 桌面客户端 {#desktop}

ChatLuna Desktop 使用 Electron。主进程管理实例、窗口和操作系统集成，渲染进程加载实例提供的 WebUI。受管的本地实例在单独的 Node.js 子进程中运行。

## 进程结构 {#processes}

```mermaid
flowchart TD
  M[Electron 主进程] -->|创建窗口| W[BrowserWindow]
  M -->|监管| N[本地 Node.js 实例]
  N <-->|私有控制通道| M
  W <-->|HTTP / SSE / WebSocket| N
  M -->|连接已有实例| R[远程实例窗口]
  R <-->|HTTP / SSE / WebSocket| S[远程 ChatLuna 服务]
```

`packages/desktop/core` 定义实例、运行时选择、控制消息和深度链接等共享契约。`packages/apps/desktop/app` 包含 Electron 主进程和预加载脚本。`packages/apps/desktop/bridge` 随受管实例加载，负责向主进程报告状态。`packages/desktop/webui` 为网页控制台提供桌面端专用设置。

主进程在 `app.whenReady()` 后通过 `installNamespace(new Context())` 创建独立的 Cordis 上下文。它先挂载日志、启动器和目录迁移插件，再依次加载实例注册表、Node.js 运行时和控制通道服务。`await ctx.use(DesktopInstances)` 和 `await ctx.use(DesktopWindow)` 分别取得实例服务和窗口服务。托盘、IPC、深度链接等插件就绪后才打开窗口。

## 实例的连接方式 {#instances}

- `local` 由桌面端管理本地目录、运行时和子进程。
- `local-external` 指向一个已有的本地实例。`manageLifecycle` 决定桌面端是只连接现有地址，还是根据目录启动和停止它。
- `remote` 连接已部署的实例。桌面端通过 `/api/health` 判断地址是否可达，服务的启停由远端管理。

可用实例、当前选中项和外观设置保存在桌面注册表中。受管模式的进程创建、升级和登录详见[本地实例管理](./desktop-runtime)。

## 窗口隔离 {#windows}

每个活跃实例使用独立的 `BrowserWindow`。`partitionForInstance()` 根据实例 ID 生成 `persist:instance-<id>` 分区，Cookie、页面缓存和浏览器存储随分区隔离。即使两个本地实例先后使用相同端口，窗口仍按实例分区。

`ViewPoolLru` 默认保留 3 个近期使用的实例窗口，容量可在 1 到 6 之间调整。切换实例时，超出容量的旧窗口会被回收。窗口池管理的是渲染资源，受管实例进程由实例服务单独管理。开启隐藏时释放渲染内存后，窗口可以在后台任务仍然运行时被释放。

启动和错误界面由覆盖在窗口上的 `WebContentsView` 显示。WebUI 报告首帧界面就绪后，窗口服务可以销毁启动视图。实例重启时则可以在已有窗口上重新显示启动视图。

## 进程间通信 {#ipc}

渲染窗口启用沙箱和上下文隔离，预加载脚本通过 `window.__CHATLUNA_DESKTOP__` 暴露有限的桌面操作。管理实例的特权 IPC 会检查发送方是否为受信任的启动视图。实例页面上的操作则检查发送窗口，获取登录会话时还要验证页面来源。

`chatluna://open/<instanceId>/…` 用于打开已登记实例中的页面。解析器检查协议、主机和实例 ID，并拒绝包含内嵌凭据或令牌类查询参数的链接。退出应用时，主进程还会汇总受管实例报告的活跃任务数，供用户确认是否中止运行。

源码见[桌面启动入口](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/apps/desktop/app/src/main/index.ts)、[窗口管理](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/apps/desktop/app/src/main/services/window.ts)、[IPC](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/apps/desktop/app/src/main/plugins/ipc.ts)和[深度链接](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/desktop/core/src/deep-link.ts)。
