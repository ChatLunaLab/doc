# 创作模式 {#creator-mode}

假设你想给机器人添加一个 `/倒数日` 指令，输入日期，它就会告诉你还剩多少天。除了[自己编写插件](/guide/develop/first-plugin)，你也可以让机器人在对话中编写并测试这个插件。

## 进入创作模式 {#entering-creator-mode}

在[插件设置](./plugin-settings)中搜索 `runtime-dynamic`，确认动态插件管理器已启用。

![动态插件管理器的校验超时时间和内存告警阈值](/webui/creator.png)

[所有者](./adapters#binding-an-owner)可以直接在对话中描述想要的功能。机器人会参考 [`chatluna-developer` 技能](./skills#built-in)，通过 [`chatluna` 工具](./tools#self-configuration)创建插件。以开头的 `/倒数日` 指令为例。

> 进入创作模式，写一个 /倒数日 指令，接受 YYYY-MM-DD 格式的日期。先测试，等我确认后再启用。

模型会通过 `creator.enter` 请求进入创作模式。所有者批准后，当前会话就可以使用编写、测试和运行插件所需的管理功能了。

## 测试插件 {#testing-a-plugin}

模型通过 `plugin.define` 提交代码，得到一个插件 ID。接下来，`plugin.test` 会在独立的测试环境中按指定的配置加载这个版本，检查它能否正常启动。校验失败时，模型可以通过 `plugin.logs` 查看报错和缺少的服务，再修改代码。

通过加载测试后，还需要检查指令的行为。比如，给它一个已经过去的日期时，你希望它显示「已过去 3 天」，还是提示你换一个日期？把你的要求告诉模型，它可以继续修改并测试。

## 在当前实例中运行 {#running-a-plugin}

确认代码和测试结果后，告诉机器人「现在启用这个插件」。模型会通过 `plugin.mount` 请求所有者批准。批准后，插件就会在当前实例中运行，你可以在聊天里发送刚才创建的指令。

要暂停试用，可以让机器人通过 `plugin.unmount` 停止这个版本。定义会保留，之后仍可以再次加载。

::: warning
沙箱校验只用于测试。批准加载后，插件会在实际运行的 ChatLuna 实例中执行，拥有该进程的系统权限。
:::

## 保存插件 {#saving-a-plugin}

如果你希望重启后继续使用它，可以让机器人把插件保存到本地。所有者批准 `plugin.save` 后，ChatLuna 会将源码、包信息和说明写入 `data/chatluna/plugins/<名称>/`，并在「扩展」分组中添加配置条目。以后可以像管理其他插件一样管理它。

比如，将插件命名为 `countdown` 后，可以在下面的目录里找到它：

```text
data/chatluna/plugins/countdown/
├── index.ts
├── package.json
└── README.md
```

## 退出创作模式 {#exiting-creator-mode}

告诉机器人「退出创作模式」，或在当前聊天中发送：

```text
/chatluna.creator.off
```

退出后，这段对话会收起创作模式的提示词和管理功能。已经运行的插件仍会继续运行，尚未保存的版本需要单独请求保存。
