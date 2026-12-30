# 插件管理命令 {#cli-plugins}

:::info 参考
插件管理命令由 `chatluna` 启动器提供。关于插件项目的创建和调试，请参阅以下章节。

- [第一个插件](/guide/develop/first-plugin)
- [本地调试](/guide/develop/debugging)
:::

以下命令通过 `--instance <name>` 选择受管实例，或通过 `--dir <path>` 指定项目目录。省略时遵循[实例选择](./cli#instance)规则。

## chatluna add {#add}

安装一个或多个包。包版本写在包名后。插件是否启动取决于[实例清单](./configuration#plugin-tree)中的条目和依赖的服务。

```sh
chatluna add <pkg...> [--instance <name>] [--dir <path>]
```

## chatluna remove {#remove}

从实例中移除指定的包依赖。只想暂停插件运行时，可以在插件设置中停用对应的条目。

```sh
chatluna remove <pkg...> [--instance <name>] [--dir <path>]
```

## chatluna link {#link}

将本地包目录链接到实例。启动器从目标目录的 `package.json` 读取包名，因此目录名可以与包名不同。

```sh
chatluna link ../hello --dir .
chatluna list --plugins --dir .
```

## chatluna unlink {#unlink}

按包名移除本地链接。假设上例中 `../hello/package.json` 声明的包名为 `chatluna-plugin-hello`，解除链接时使用以下命令。

```sh
chatluna unlink chatluna-plugin-hello --dir .
```

## chatluna new {#new}

在 `external/<name>` 中创建[插件](/guide/develop/first-plugin)或[插件包](/guide/develop/bundles)。

```sh
chatluna new plugin word-list --dir . --service
chatluna new plugin observatory --dir . --webui
chatluna new bundle club --dir . --members chatluna-plugin-word-list,chatluna-plugin-observatory
```

- `--service`　生成 `src/service.ts`，在插件入口中用 `ctx.use(PluginService)` 挂载服务。上例中 `word-list` 对应的服务名是 `chatluna:word_list`，访问方式为 `ctx.chatluna.word_list`。
- `--webui`　生成客户端入口及中英文语言文件。
- `--scope <scope>`　使用带作用域的 npm 包名。
- `--group <group>`　按分组 ID 或标签选择插件树中的目标分组。
- `--description <text>`　填写插件说明。
- `--icon <name>`　指定插件图标。
- `--members <names>`　为 `bundle` 指定成员包名，以逗号分隔。
