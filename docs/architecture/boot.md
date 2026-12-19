# 启动引导

ChatLuna v2 采用「外层监管器 + 两级清单 + Cordis 4 插件树」的启动架构。无论通过命令行、Docker 容器还是桌面客户端拉起，本地实例都经过同一套迁移检查、目录互斥锁、健康探测与崩溃恢复流水线。

## 两级清单装配

之所以将启动清单拆分为 `cordis.yml` 与 `chatluna.yml`，是为了把**引导期预加载**与**业务插件树热配置**彻底隔离：

| 清单文件 | 职责 | 管理方式 |
| :--- | :--- | :--- |
| `cordis.yml` | 引导 `@cordisjs/plugin-cli` 与 `@cordisjs/plugin-cli-cordis`，配置 `prelude` 并指向 `./chatluna.yml` | 由启动器维护，不添加业务插件 |
| `chatluna.yml` | 按分组组织全部业务插件、扩展包（`bundle-*`）与单端口 HTTP 服务 | 由 `ctx.chatluna_config` 原子读写 |

```yaml [cordis.yml 核心结构]
- id: cli
  name: '@cordisjs/plugin-cli'
  config:
    name: chatluna
- id: cli-cordis
  name: '@cordisjs/plugin-cli-cordis'
  config:
    path: ./chatluna.yml
    daemon:
      enabled: false
    prelude:
      - name: '@cordisjs/plugin-logger'
      - name: '@cordisjs/plugin-logger-console'
      - name: '@cordisjs/plugin-env'
      - name: '@chatluna/runtime-koishi'
      - name: '@chatluna/runtime-credentials'
      - name: '@chatluna/runtime-dynamic/local'
```

- **关闭加载器 `daemon`**：进程保活交由外层 Supervisor 统一负责，避免两层守护策略相互冲突。
- **`prelude` 执行顺序**：先加载日志与 `.env`（使配置中的环境变量插值在装配前就绪），再挂入 Koishi 兼容层与凭据解密边界，最后启用本地动态模块加载。
- **单端口共生**：`runtime` 分组中的 `chatluna-http-server`（`@cordisjs/plugin-server`，默认 `127.0.0.1:5028`）承载整个实例的 WebUI、REST API、Durable SSE 与挂在 `/cordis` 的官方 Cordis 控制台，不再对分组隔离 `server`；是否接受远程连接完全由 `host` 决定。

## Supervisor 状态流

CLI 与桌面端共同调用 `packages/cli/launcher` 中的监管逻辑，并通过实例根目录的 `.chatluna.lock` 锁防止多个宿主进程同时启动同一实例。

```mermaid
stateDiagram-v2
    [*] --> prepare: 校验锁并执行包布局迁移与 patchbay 同步
    prepare --> starting: 拉起独立 Node Worker (注入 IPC 通道)
    starting --> running: 60 秒内收到 Worker IPC ready
    starting --> backoff: 启动异常或健康窗口超时
    running --> backoff: 进程崩溃或心跳断开
    backoff --> starting: 指数退避重试 (1s 起步，上限 30s，默认 3 次)
    backoff --> recovering: 重试预算耗尽
    recovering --> starting: 回滚至最近一次健康配置快照 (config-snapshots)
    recovering --> safe: 无可用快照或恢复后仍失败
    safe: 安全模式 (写入 safe-mode.yml，仅加载诊断与适配器)
```

- **为什么用快照回退而不直接崩溃退出**：用户在控制台误改配置或安装冲突插件后，往往无法再打开 WebUI 修复；Supervisor 在重启预算耗尽后自动先将当前配置备份至 `*-before-recover`，再还原最近一份标记 `good: true` 的 `chatluna.yml` 快照。
- **安全模式（Safe Mode）**：快照仍不可用时，Supervisor 生成仅包含 `@chatluna/runtime-daemon/safe-mode`、诊断模块与原平台适配器的 `safe-mode.yml`，让管理员仍能登录 WebUI 或通过私聊禁用问题插件。
- **开发模式例外**：`chatluna dev` 直接通过 `oxc-node` 与 Vite HMR 运行源码，刻意关闭恢复与安全模式，避免吞掉真实的编译与启动错误。

## Koishi 兼容层

ChatLuna v2 未分叉 Cordis，而是在 `@chatluna/runtime-koishi`（搭配 `@chatluna/patchbay`）中桥接 Satori / Koishi 生态：

| 机制 | 解决的问题 |
| :--- | :--- |
| **串行化插件导入** | 拦截 `EntryTree.prototype.import`，把并行分组的模块加载排队串行执行，规避 Node.js 中 CJS 插件 `require()` 与 ESM `import()` 并发触发的 `ERR_REQUIRE_ESM_RACE_CONDITION` |
| **Cordis 3 成员映射** | 为旧版 Koishi 插件补齐被 Cordis 4 移除的 `baseDir`、`using`（映射为 `inject`）、`lifecycle`（映射为 `events`）、`accept`/`decline` 与 `alias` |
| **包名迁移提示** | 当已更名或合并的旧包缺失时，自动结合迁移表给出明确修复提示，而非抛出晦涩的模块未找到错误 |
| **补丁同步器（Patchbay）** | 在每次安装依赖前自动对齐 overrides 与源码补丁（例如为 `@cordisjs/plugin-database-sqlite` 默认启用 WAL 与 `synchronous=FULL`） |

## 扩展包模型

| 维度 | 设计边界 |
| :--- | :--- |
| **内核（`packages/`）** | 标记 `chatluna.builtin: true`，提供核心服务与抽象接缝，不反向依赖任何 `plugins/` |
| **扩展（`plugins/`）** | 可选能力插件与官方扩展包（`plugins/bundle/bundle-*`），默认预装 14 个核心包，`bundle-coding` 等按需加装 |
| **依赖反转** | 下层包需要上层或叶子插件能力时，不引入 `*Like` 鸭子接口，而是在下层服务暴露基于 `ctx.effect()` 的注册钩子 |

## 热重载边界

- **配置热生效**：通过控制台或 `chatluna_config` 事务修改 `chatluna.yml` 时，配置服务以 SHA-256 `revision` 乐观锁写入，仅重建或更新受影响的插件 Fiber。
- **外部文件监听**：`@chatluna/runtime-watcher` 监听工作区 `chatluna.yml` 的外部编辑（同时抑制自身写入回声）并触发树同步；但修改 `package.json` 依赖或原生二进制模块后，必须重启 Worker 进程刷新 Node.js 模块缓存。

## 相关页面

- [观测存储](./storage)：了解配置快照、SQLite WAL 与单端口 WebUI 的持久化细节。
- [命令行参考](/api/cli)：查看 `start`、`update`、`repair` 与 `dev` 的完整参数。
- [配置项参考](/api/configuration)：查看 `cordis.yml`、`chatluna.yml` 与环境变量说明。
