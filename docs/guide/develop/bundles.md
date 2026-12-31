# 插件包 {#plugin-bundles}

**插件包**可以把几个相关的插件放在一起分发。比如，ChatLuna 的 `@chatluna/bundle-compaction` 包含三个插件，分别负责生成摘要、自动触发压缩和优化提示词缓存。你可以安装整个插件包，也可以只保留生成摘要的插件，手动触发压缩。

和普通插件一样，插件包也在 `package.json` 的 `peerDependencies` 中声明兼容的 `chatluna` 和 `cordis` 版本。插件包的成员则列在 `chatluna.bundle` 数组中。

```json{3,8-9} [package.json]
{
  "peerDependencies": {
    "chatluna": "^2.0.0-alpha.4",
    "cordis": "^4.0.0-rc.16"
  },
  "chatluna": {
    "bundle": [
      "chatluna-plugin-hello",
      "chatluna-plugin-hello/goodbye"
    ]
  }
}
```

成员名的写法和[插件条目](./config#plugin-entries)中的 `name` 相同。第一项是一个包名，第二项指向这个包导出的[子路径](./entries#adding-an-entry)。

## 创建插件包 {#creating-a-bundle}

让我们把前面写过的 `/hello`、`/goodbye` 和 `/welcome` 放到同一个插件包里。`/welcome` 还用到了一个单独的[问候服务](./dependencies)，因此我们也把提供这个服务的插件加进来。

在项目根目录运行以下命令。

```sh
yarn chatluna new bundle greetings --dir . \
  --members chatluna-plugin-hello,chatluna-plugin-hello/goodbye,chatluna-plugin-welcome,chatluna-plugin-greeter
```

打开 `external/greetings/`，你会看到两个文件。

```text
greetings/
├─ package.json
└─ README.md
```

脚手架已经把 `--members` 中的名字写进了 `chatluna.bundle`，并将 `cordis.exports["."]` 设为 `null`。这个包只负责声明成员，实际执行的代码仍在各个成员的入口里。因此，我们可以直接编辑这两个文件，无需为 `greetings` 编写 `apply` 函数。

## 选择要安装的成员 {#selecting-members}

使用字符串声明的成员在首次安装时默认勾选，用户可以取消勾选。如果你想让 `/hello` 始终随包安装，而 `/goodbye` 只在用户选中时才启用，可以把这两项改成对象。

保留脚手架生成的其他字段，修改 `external/greetings/package.json` 中的 `chatluna` 部分。

```json{6-7,11,16} [external/greetings/package.json]
{
  "chatluna": {
    "bundle": [
      {
        "name": "chatluna-plugin-hello",
        "required": true,
        "config": { "greeting": "早上好" }
      },
      {
        "name": "chatluna-plugin-hello/goodbye",
        "optional": true
      },
      "chatluna-plugin-welcome",
      {
        "name": "chatluna-plugin-greeter",
        "optional": true
      }
    ]
  }
}
```

发布后，用户在[插件市场的安装窗口](/manual/usage/plugins#installing-a-pack)中会看到 `hello` 标为「必装」，`goodbye` 则默认不勾选。它们来自同一个 npm 包，所以即使只选了 `hello`，两个入口的文件也都会下载到本地。选中 `goodbye` 后，ChatLuna 才会为它创建单独的条目。

`required: true` 的优先级高于 `optional: true`。对于允许用户取消勾选、但希望默认安装的成员，像上面的 `welcome` 一样省略这两个选项即可。

### 根据服务依赖选择成员 {#service-dependencies}

在一个已经加载了 Koishi 的新实例中，安装窗口会同时选中 `welcome` 和 `greeter`。虽然 `greeter` 被标记为可选，但 `welcome` 需要它提供的服务。

市场通过两个成员各自的 `package.json` 了解这种依赖关系。

::: code-group

```json [welcome/package.json]
{
  "cordis": {
    "service": { "required": ["koishi", "chatluna:greeter"] }
  }
}
```

```json [greeter/package.json]
{
  "cordis": {
    "service": { "implements": ["chatluna:greeter"] }
  }
}
```

:::

如果实例中已经有插件提供了 `chatluna:greeter` 服务，安装 `welcome` 时就可以省去 `greeter` 这个成员。否则，市场会从包内查找提供这个服务的成员，优先使用已经选中的成员。如果有多个候选项且都没有选中，就选取声明顺序中的第一个。新选中的成员还可能依赖其他服务，市场会继续处理这些依赖。

`service.optional` 声明的服务不会触发自动选择。包内也找不到必需的服务时，市场无法补齐这个依赖。运行时，Cordis 仍按插件的 [`inject` 声明](../plugin/service#required-dependencies)等待服务就绪。

:::tip Koishi 插件
通过 `ctx.command()` 注册指令的 ChatLuna 插件可以作为成员。对于 `koishi-plugin-*` 和 `@koishijs/plugin-*` 这样的 Koishi 插件，请在市场中单独安装。把它们列为成员会导致插件包安装失败。
:::

## 设置初始配置 {#initial-config}

注意上例中 `hello` 的 `config`。从市场首次安装时，ChatLuna 会把它写入 `hello` 条目。此时发送 `/hello 小明`，你会收到「早上好，小明！」。

有些插件需要用户先填写配置才能启动。例如，一个翻译插件可能需要用户提供 API 密钥。你可以让它随包安装，并将新建的条目设为停用。

```json
{
  "name": "chatluna-plugin-translate",
  "disabled": true,
  "label": { "zh": "翻译", "en": "Translation" },
  "description": { "zh": "填写翻译服务的 API 密钥后启用。" }
}
```

`optional` 决定首次安装时是否默认勾选成员，`disabled` 决定创建条目后是否启用它。用户也可以取消勾选「安装后启用条目」，稍后再启用整个分组。

## 在本地加载插件包 {#local-group}

创建 `greetings` 时，如果脚手架找到了「扩展」分组，它还会在 `chatluna.yml` 中添加一个**默认停用**的子分组。这个分组记录的是创建时传入的成员列表。之后编辑 `package.json`，已有的 YAML 条目不会随之改变。

要在本地试用上例的默认组合，请先编译各成员。在 `chatluna.yml` 中，把原来的 `hello`、`greeter` 和 `welcome` 条目移到 `greetings` 分组中，替换脚手架生成的子条目。去掉分组上的 `disabled: true`。如果之前单独启用了 `goodbye`，可以先停用它。

```yaml [chatluna.yml]
- id: greetings
  name: '@cordisjs/group'
  label: 问候指令
  bundle: chatluna-plugin-greetings
  config: !!raw
    - id: hello
      name: chatluna-plugin-hello
      config:
        greeting: 早上好
    - id: greeter
      name: chatluna-plugin-greeter
    - id: welcome
      name: chatluna-plugin-welcome
```

这里的 `bundle` 是插件包的完整名称。`config: !!raw` 下的三个条目分别对应实例实际加载的成员。运行 `yarn install` 和 `yarn chatluna start --dir .` 后，打开「插件 → [插件设置](/manual/usage/plugin-settings)」，展开「问候指令」分组，就能看到 `hello`、`greeter` 和 `welcome`。

停用 `welcome` 只会移除 `/welcome` 指令，`/hello` 仍然可用。停用整个分组，两条指令和问候服务都会一起停用。

要让其他人从插件市场安装这个组合，请参阅[发布插件包](./publish#publishing-a-bundle)。如果你正在编写管理插件，也可以通过 [`ctx.chatluna.installer.bundles`](/api/installer#bundles) 读取已安装的成员和可更新的版本。
