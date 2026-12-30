# 实例启动 {#boot}

启动器负责解析实例目录和监管进程。子进程加载 Cordis 插件树，启动 HTTP 服务并接收平台事件。命令行和桌面客户端共用这一启动流程。

## 实例锁 {#starting-an-instance}

包含配置、依赖和数据的工作目录称为**实例**。启动本地实例时，命令行和[桌面客户端](./desktop)都通过 `Launcher.start()` 调用 `startSupervisedInstance()`。

```mermaid
flowchart TD
  CLI[命令行] --> L[启动器]
  D[桌面主进程] --> L
  L --> S[取得实例锁，启动监管器]
  S --> W[Node.js 子进程]
  W --> C[cordis.yml]
  C --> M[chatluna.yml]
  M --> T[Cordis 插件树]
```

启动器在实例目录取得 `.chatluna.lock`，锁内记录进程号、启动方式和获取时间。锁的持有进程仍在运行时，第二次启动返回 `busy` 及持有者信息。持有进程已经退出时，启动器可回收失效的锁。

常规启动在创建子进程前调用 `launcher.prepare()` 执行目录迁移。迁移失败且回滚成功时，启动器沿用原目录，在下一次启动时重试迁移。回滚也失败时，启动器释放锁并终止启动。此时[子进程监管器](./supervisor)尚未接管。

## 两级清单 {#manifests}

`cordis.yml` 定义加载器及其预加载顺序。默认模板中的 `cli-cordis` 条目如下。

```yaml{4,7} [cordis.yml]
- id: cli-cordis
  name: '@cordisjs/cli-cordis'
  config:
    path: ./chatluna.yml
    daemon:
      enabled: false
    prelude:
      - name: chatluna/namespace
      - name: '@cordisjs/logger-console'
      - name: '@cordisjs/env'
      - name: '@chatluna/runtime-koishi'
      - name: '@chatluna/runtime-credentials'
      - name: '@chatluna/runtime-dynamic/local'
```

`path` 指定应用清单。在加载它之前，`prelude` 先用 `chatluna/namespace` 注册 [`ctx.chatluna`](./context#services)，再依次加载日志、环境变量、Koishi 兼容层、凭据服务和本地模块支持。这样，加载器在解析提供商配置时就可以读取环境变量和[凭据引用](./configuration#credentials)。

这里关闭了 Cordis 自带的守护功能。子进程退出后，由持有实例锁的[监管器](./supervisor)决定是否重新启动。

## 插件树 {#entries}

`chatluna.yml` 定义应用插件树。以下是 `base` 分组中的数据库服务和 SQLite 驱动。

```yaml [chatluna.yml]
- id: base
  name: '@cordisjs/group'
  config: !!raw
    - id: database
      name: '@cordisjs/database'
    - id: database-driver
      name: '@cordisjs/database-sqlite'
      config:
        path: ./data/chatluna.db
```

`name` 用于加载模块，`id` 用于找到树上的这个**条目** (Entry)。同一个适配器包可以有两个条目，分别登录不同的机器人账号。要停用其中一个账号，控制台需要知道具体的条目 ID。

分组的 `config` 是子条目数组。扩展包也以分组加载，`bundle` 字段记录所属包名。例如 `bundle-compaction` 包含摘要实现、自动触发和缓存统计三个独立条目，停用自动触发后仍可手动发起压缩。

条目在树中的顺序还不足以判断哪个插件先开始工作。上例中的数据库服务和 SQLite 驱动各自有自己的生命周期。只有当插件声明的必需服务都可用时，Cordis 才会执行它的 `apply`。有关这一过程，参见[服务注入](/guide/plugin/service)。

## Koishi 兼容层 {#koishi-兼容层}

Koishi 插件可以通过 `package.json` 或模块导出的 `inject` 声明服务依赖。

`@chatluna/runtime-koishi` 在预加载阶段安装模块解析钩子，通过 `@cordisjs/spec` 的 `setImporter()` 包装原有的模块导入函数。识别出 Koishi 插件后，`wrapKoishiPlugin()` 会合并两处声明，把必需服务交给 Cordis。通常它还会补上 `koishi` 依赖，已经显式依赖 `koishi` 或 `satori` 的插件除外。可选服务只在可用时提供给插件。

例如，一个声明了必需服务 `database` 和可选服务 `server` 的 Koishi 指令插件，可以在数据库可用后开始注册指令。用到旧式服务器接口时，兼容层还会把相应调用转交给 `ctx.std.server`。

:::details 模块导入的串行化
不同分组可以并行加载。如果一个 CommonJS 插件用 `require()` 读取一个正由 `import()` 加载的 ES 模块，Node.js 可能报告 `ERR_REQUIRE_ESM_RACE_CONDITION`，还会在进程中缓存这次失败。兼容层把相关的模块导入串行化。插件运行后的消息处理仍然可以并发进行。
:::

可以从启动器的[实例启动函数](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/cli/launcher/src/supervisor/run.ts)开始读，再对照[引导清单](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/cli/launcher/resources/cordis.yml)、[应用清单](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/cli/launcher/resources/chatluna.yml)和[Koishi 插件包装器](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/runtime/koishi/src/wrap.ts)。
