# 本地实例管理 {#desktop-runtime}

`DesktopInstancesService` 负责启动桌面端托管的本地实例。它先解析实例目录和 Node.js 可执行文件，准备本地依赖，再调用与命令行共用的 `startSupervisedInstance()`。

## 选择 Node.js {#node}

运行时需要 Node.js 24 或更高版本，并且 CPU 架构与当前系统匹配。`resolveFast()` 会先检查已有探测结果和本地缓存，接着尝试直接可用的路径。快速查找没有找到兼容版本时，`probeAll()` 才会搜索登录 Shell 的路径和版本管理器目录。

在完整候选列表中，显式指定且兼容的可执行文件优先。其余候选优先使用 Node.js 26，再按随应用打包、由桌面端管理、系统安装、版本管理器的顺序比较来源，最后比较版本号。

如果快速查找已经选中一个兼容版本，桌面端就会直接用它启动实例。因此，桌面端和终端里的 `node` 可能来自不同目录。

在常规桌面模式下，[启动器](./supervisor#worker-exit)为工作进程设置 `--max-semi-space-size=8`，老生代的上限交给 V8 决定。显式指定的内存参数优先。

## 同步实例模板 {#template}

桌面端和 [`chatluna migrate`](/api/cli-maintenance#migrate) 共用启动器的 `syncManagedInstanceTemplate()`。`.template-stamp.json` 记录上次同步的模板指纹、内置依赖和版本解析规则。模板指纹变化时，启动器会重新合并清单。

模板按包记录从 npm 安装的版本。同步时，桌面端合并模板维护的依赖和解析规则，移除模板已停用的包，并保留用户自己安装的插件。

从旧模板升级时，桌面端会备份 `vendor/`，清理指向旧压缩包的 `file:./vendor/` 解析规则，再安装依赖。安装失败时，桌面端会尝试恢复原有的包清单、锁文件和备份目录。

这一步处理本地依赖。运行过程中用户修改的 `chatluna.yml` 由[配置服务](./configuration)维护。

## 本地登录 {#login}

受管实例启动时，桌面端为这次启动分配 `generationId`，并通过预加载配置将 `desktop-bridge` 加入子进程。在支持私有套接字的平台上使用 Unix Domain Socket，在 Windows 上使用命名管道。

```mermaid
sequenceDiagram
  participant M as 主进程
  participant B as 本地实例桥接插件
  participant W as 实例窗口
  M->>B: 启动实例，提供控制通道和握手凭据
  B->>M: 建立控制连接
  B-->>M: 报告监听地址与登录会话
  M->>W: 向实例分区写入 Cookie
  M->>W: 加载 WebUI
```

控制通道的握手凭据和浏览器登录会话分别用于两个地方。前者让主进程识别连接进来的子进程。后者由实例中的 `ctx.chatluna.server.auth.issue()` 签发，经控制通道交给主进程。窗口服务在加载页面前尝试将 `chatluna_session` 写入该实例的 Cookie 分区。

页面请求领取启动会话时，主进程核对 `WebContents`、窗口所属实例和发起请求的页面来源。`consumeSession()` 取出后即清除主进程保存的这份启动会话。

## 重启期间的状态更新 {#generation}

本地实例重启时，实例 ID 保持不变，启动代号会变化。旧进程迟到的 `ready`、`listening` 或 `session` 消息如果只按实例 ID 匹配，就可能把旧端口或登录状态写回新窗口。因此实例服务还会检查 `generationId` 是否与当前记录一致。

目标端口被占用时，受管本地实例可以改用临时端口。窗口最终使用实例报告的实际地址。[目录锁、崩溃重启和安全模式](./supervisor)由启动器负责。

参见[运行时选择](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/desktop/core/src/node-selection.ts)、[模板同步](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/cli/launcher/src/instance/template-sync.ts)、[实例服务](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/apps/desktop/app/src/main/services/instances.ts)与[桥接插件](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/packages/apps/desktop/bridge/src/service.ts)。
