# 配置文件 {#configuration-files}

[项目模板](./setup)使用两个 YAML 文件。`cordis.yml` 指定启动参数，`chatluna.yml` 声明实例要加载的插件及其配置。

打开 `cordis.yml`，找到 `@cordisjs/cli-cordis` 这一项。下面省略了和当前示例无关的设置。

```yaml{4} [cordis.yml]
- id: cli-cordis
  name: '@cordisjs/cli-cordis'
  config:
    path: ./chatluna.yml
```

启动器会先读取 `cordis.yml`。这里的 `path` 指向插件树所在的文件，所以添加插件、调整分组或修改插件配置时，我们通常只需要改 **`chatluna.yml`**。

同一份文件中的 `prelude` 指定了先于插件树加载的模块。其中的第一项 `chatluna/namespace` 注册了 `ctx.chatluna`，后面的插件就可以在这个命名空间中[提供服务](../plugin/service)。完整的加载顺序见[实例清单](/api/configuration#boot)。

## 插件条目 {#plugin-entries}

在 `chatluna.yml` 中搜索 `id: koishi`，你会看到类似下面的内容。

```yaml [chatluna.yml]
- id: koishi
  name: koishi
  config:
    prefix:
      - /
```

`name` 指定要加载的模块。这里加载的 `koishi` 提供了指令等功能。`config` 中的 `prefix` 配置了指令前缀，这就是为什么我们在聊天时会输入 `/help`。

这个例子里 `id` 和 `name` 碰巧相同。如果我们把 `id` 改成 `my-commands`，加载的仍然是 `koishi`。**`id` 标识树中的一条记录，`name` 标识要加载的模块**。同一个包可以有多个实例，每个实例有自己的 `id` 和 `config`。

## 插件树 {#plugin-tree}

再搜索一下 `id: extensions`。把刚才的条目和这个分组放在一起看，文件的大致结构就清楚了。

```yaml [chatluna.yml]
- id: runtime
  name: '@cordisjs/group'
  label: 运行时
  config: !!raw
    - id: koishi
      name: koishi
      config:
        prefix: ['/']
    # 其他运行时插件……

- id: extensions
  name: '@cordisjs/group'
  label: 扩展
  config: !!raw
    # 其他扩展……
    - id: hello
      name: chatluna-plugin-hello
      config:
        greeting: 早上好
```

分组本身也是插件。`!!raw` 让 Cordis 将这组子条目原样交给 `@cordisjs/group`，再由它依次加载。子条目还可以是另一个分组。`label` 是你在控制台里看到的分组名称。停用一个分组时，组内的插件也会一起停用。

上面的 `hello` 是我们[下一节](./first-plugin)要创建的插件，现在先不用把它写进文件。加载这个条目时，Cordis 会把 `config` 中的内容交给插件。

```ts twoslash
import type { Context } from 'cordis'
interface Config { greeting: string }
// ---cut---
export function apply(ctx: Context, config: Config) {
  console.log(config.greeting) // 早上好
}
```

插件可以通过[配置构型](../plugin/schema)为 `greeting` 指定默认值。加载器负责处理分组、`id` 和 `label` 等信息，传给插件的 `config` 只包含插件自己的设置。

### 暂时停用插件 {#disabling-a-plugin}

要保留问候语，暂时关闭指令，可以在 `hello` 条目上添加 `disabled: true`。注意它和 `config` 的缩进相同。

```yaml{3}
- id: hello
  name: chatluna-plugin-hello
  disabled: true
  config:
    greeting: 早上好
```

在控制台点击「停用」也能达到同样的效果。再次启用时，`greeting` 的值仍然是「早上好」。关于文件修改后哪些内容会重新加载，请参阅[本地调试](./debugging#reloading)。

如果你在编写管理插件，可以通过[配置服务](/api/config#save)修改条目。`save()` 可以只修改 `disabled`。`reset()` 会同时清空配置，`erase()` 则会删除整个条目。

## 文件路径 {#file-paths}

插件拿到 `'./notes'` 这样的字符串时，Node.js 的文件 API 默认会从进程的工作目录开始查找。如果你从另一个目录启动实例，这个位置就可能变了。

可以用 `@chatluna/utils` 提供的 `resolveDataPath()` 解析路径。下面假设插件允许用户指定一个存放笔记的目录。

```ts twoslash
import type { Context } from 'cordis'
declare const ctx: Context
declare const config: { directory?: string }
// ---cut---
import { resolveDataPath } from '@chatluna/utils'

const directory = resolveDataPath(ctx, config.directory, 'notes')
```

如果填写了 `./notes`，它会根据 `ctx.std.fs.baseUrl` 解析相对路径。在上面的项目中，结果是 `my-bot/notes/`。留空时，它会把最后一个参数拼到实例的[数据目录](/api/configuration)下，默认是 `my-bot/data/chatluna/notes/`。绝对路径则直接使用。

## 凭据 {#credentials}

在控制台保存过密钥后，你可能会在文件中看到一个 `$credential` 引用。它指向实例凭据库中的一条记录。加载插件时，凭据服务会在校验配置之前解析这个引用，插件拿到的是实际的值。

如果你的插件也需要用户填写密钥，请在[构型中标记这个字段](../plugin/schema#secrets)，通过控制台填写。自己把明文写进 YAML 时，文件里仍然会留下明文。
