# 实例清单 {#configuration}

:::info 参考
ChatLuna 使用 Cordis 加载插件。关于清单中的配置字段和运行时变更，请参阅以下章节。

- [Cordis 插件实例](https://cordis.dev/reference/cordis/cordis/fiber)
- [插件配置](./config)
- [配置默认值](./defaults)
- [环境变量](./environment)
:::

启动器选定实例目录后，Cordis 从根清单加载插件。默认模板的 `cordis.yml` 指定加载器及预加载模块，`chatluna.yml` 保存实例的插件树。

## cordis.yml {#boot}

以下是默认模板中负责加载插件树的条目节选。`path` 相对于根清单所在目录解析。

```yaml [cordis.yml]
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

`prelude` 先加载 `chatluna/namespace` 注册 `ctx.chatluna`，再依次加载日志、环境变量、Koishi 兼容层、凭据服务和本地模块支持。实例进程由 ChatLuna 启动器监管，因此模板关闭加载器自己的守护进程。

## chatluna.yml {#plugin-tree}

插件树是一个 YAML 序列。分组的 `config` 仍为条目序列，普通插件的 `config` 则交给该插件声明的构型解析。

```yaml [chatluna.yml]
- id: extensions
  name: '@cordisjs/group'
  label: 扩展
  config: !!raw
    - id: hello
      name: chatluna-plugin-hello
      config:
        greeting: 你好
```

- `id`　持久化的条目标识。同一个插件包的不同实例应使用不同 ID。
- `name`　加载的包名或模块路径。
- `disabled`　设为 `true` 时跳过加载。
- `label`　控制台中的显示名称。
- `bundle`　分组所属的[插件包](/guide/develop/bundles)的包名。
- `config`　插件选项。默认值由对应的 [Schema](./schema) 提供。

`@cordisjs/group` 的 `config` 使用 `!!raw`，以便将子条目原样交给分组插件。在同一份清单中，分组下的 `hello` 仍由 `hello` 标识。通过 `@cordisjs/include` 加载其他文件时，子清单的条目 ID 带有[文件前缀](./config#entries)。

插件可以通过 [ctx.chatluna.config](./config) 修改清单。若配置需要按会话变化，应通过 [ctx.chatluna.routing](./routing) 声明命名空间。

## 启动器目录 {#home}

默认目录为 `~/.chatluna/`，可由 [CHATLUNA_HOME](./environment#home) 修改。

- `config.yml`　默认实例名、安装源和维护选项。
- `instances/<name>/`　受管实例的根目录。
- `logs/`　后台实例日志和诊断报告。
- `cache/`　模板、版本检查和编译缓存。
- `desktop.json`　桌面端的实例列表和偏好设置。

## 实例目录 {#data}

以下路径相对于实例根目录。SQLite 文件和业务数据目录分别配置。

```text
my-bot/
├─ package.json
├─ cordis.yml
├─ chatluna.yml
├─ external/
└─ data/
   ├─ chatluna.db
   └─ chatluna/
      ├─ auth.json
      ├─ .secret-key
      ├─ presets/
      └─ blobs/
```

`auth.json` 保存文件模式的认证数据，`.secret-key` 用于解密保存的凭据。`presets/` 保存预设源文件，`blobs/` 存放按内容寻址的数据。修改 `CHATLUNA_DATA` 只会改变业务数据目录。迁移实例时，需同时处理数据库和密钥文件。详见[实例备份](/manual/ops/backup)。
