# MCP {#mcp}

[模型上下文协议](https://modelcontextprotocol.io/) (Model Context Protocol，简称 MCP) 约定了应用如何发现和调用外部服务提供的工具。比如，你使用的文档系统已经提供了 MCP 服务，就可以把它接入 ChatLuna，让机器人直接搜索其中的文档。

## 连接远程服务 {#remote-server}

启用 `@chatluna/bundle-mcp` 后，在「能力 → MCP」中点击「添加服务」。

假设我们要为文档服务取名 `docs`。在「服务 ID」中填入 `docs`，选择「远程服务」，再粘贴服务提供方给出的 MCP 地址。如果服务要求身份验证，按它的说明添加请求头。

![添加服务 ID 为 docs 的远程 MCP 服务](/webui/mcp.png)

图中的 `https://docs.example.com/mcp` 是示例地址，请换成你自己的服务地址。

点击「测试连接」。连接成功后，你会看到服务提供的工具数量。点击「保存」并保持「保存后立即连接」开启，ChatLuna 就会连接这个服务。测试时建立的临时连接会在测试结束后关闭。

::: tip
远程服务默认使用 Streamable HTTP。如果连接失败，ChatLuna 还会尝试旧版 SSE。若页面提示「缺少传输插件」，请检查 `@chatluna/mcp-sdk` 是否已启用。
:::

## 启动本地程序 {#local-server}

有些服务提供的是一条启动命令。例如，如果文档要求运行 `uvx mcp-server-fetch`，选择「本地程序」，将 `uvx` 填入「命令」，将 `mcp-server-fetch` 填入「参数」。有多个参数时，每行填写一个。

ChatLuna 会启动这个进程，通过标准输入和输出（stdio）与它通信。程序使用 ChatLuna 进程的系统权限。用 Docker 部署时，命令和工作目录都要在容器里可用。

## 导入已有配置 {#importing-configuration}

如果你在其他客户端配置过 MCP，可以点击「粘贴导入」，直接使用已有的 JSON 配置。上面的远程服务可以写成：

```json
{
  "mcpServers": {
    "docs": {
      "url": "https://docs.example.com/mcp"
    }
  }
}
```

点击「识别配置」，检查服务 ID 和地址，再点击「导入 1 个服务」。有同名服务时，可以选择是否替换原有配置。

![粘贴导入后识别出的 docs 服务及其 HTTP 地址](/webui/mcp-import.png)

## 使用服务提供的工具 {#using-tools}

打开已连接的服务，切换到「工具」。假设 `docs` 提供了一个叫 `search` 的工具，模型看到的名字就是 `mcp__docs__search`。即使另一个服务也提供了 `search`，模型仍然可以区分它们。

点击「在工具页查看」可以修改使用规则。例如，你可以允许搜索文档，要求修改文档前先询问。要在某个群里禁用这个服务的全部工具，可以在[这个群的工具设置](./tools#per-chat)中添加 `mcp__docs__*`。

当服务通知 ChatLuna 工具列表有变化时，ChatLuna 会自动刷新列表。

如果服务已连接，但有些工具没有出现在工具页，可以回到服务详情查看。有些工具只供 MCP 应用的交互界面调用。对于参数格式不兼容的工具，页面会标出「无法使用」以及具体原因。

「高级选项」中的「最长等待时间」默认为 120 秒。若当前会话设为 [5 秒后转入后台](./background#handoff)，工具在第 5 秒就会转到后台，执行满 120 秒仍未完成时会中止。未启用后台服务时，工具会在前台等待，达到时限后中止。
