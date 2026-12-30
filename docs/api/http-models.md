# 模型接口 {#http-models}

:::info 参考
模型目录由 `@chatluna/ai-runtime` 提供。要为指定的会话切换模型，请参阅以下章节。

- [会话选项](./http-sessions#options)
:::

查询模型列表前可先读取提供商状态。`provider` 是已注册的提供商 ID，`model` 是该提供商内部的模型 ID。两者组成[模型地址](./glossary#model)。

## GET /api/models/providers {#providers}

返回 `active` 和 `configurable` 两个列表。前者包含已注册的提供商及其 `modalities`，后者是控制台可配置的选项。可配置的提供商需要完成配置并加载后才能调用。

## GET /api/models {#models}

返回 `providers` 和可选的 `default`。服务端使用 `web` 平台的私聊身份解析 `chat.model`。无法从路由取得具体地址时省略 `default`。某个会话可能另有用户指定的模型。

```sh
curl -H "Authorization: Bearer $CHATLUNA_TOKEN" http://127.0.0.1:5028/api/models
```

## GET /api/models/catalog {#catalog}

返回当前模型目录。调用方可用它展示模型选项。要列出可以添加的提供商，请使用 [providers](#providers)。

## POST /api/models/discover {#discover}

通过指定的提供商实现查询远端端点。`provider` 和 `baseURL` 必填，`apiKey` 可选。注意 `baseURL` 中的大小写。

```ts twoslash
interface DiscoverBody {
  provider: string
  baseURL: string
  apiKey?: string
}
```

成功返回 `{ models }`。该操作使用所提交的连接参数探测模型列表。保存配置请使用[提供商配方](./providers#setup)。

## GET /api/engines {#engines}

返回 `{ items }`。每一项包含 `id`、`label`、`runtime`、`capabilities` 和 `presets`，可以带有 `description`。列表只包含已启用、未隐藏的引擎。`presets` 是与该引擎兼容的预设集合。

`runtime` 是运行时 ID。`capabilities` 给出[合并后的能力](./agent-runtime#capabilities)。例如，`model` 为 `self-managed` 时可以省略模型选择，`fork` 为 `head-only` 时只能从末尾分叉。
