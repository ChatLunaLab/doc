# WebUI 状态同步 {#webui}

WebUI 插件有服务端和浏览器两个入口。服务端注册客户端资源、可订阅的状态 (State) 和可执行的操作 (Action)。浏览器加载入口模块，再将页面和组件注册到对应的插槽。

## 插件入口 {#entries}

[`addEntry()`](/api/webui#add-entry) 注册客户端入口。开发模式下，服务端将 `source` 解析为 Vite 的 `/vite/@fs/` 地址。生产模式下，服务端读取 `bundle` 和与它同名的样式表，分别计算文件内容的 SHA-1 摘要，取前 12 位作为各自的版本号。例如，脚本的 URL 为 `/plugins/<id>/<rev>/client.js`。

入口脚本还可能通过 `import()` 动态加载页面，样式表也可能引用字体和图片。服务端从入口所在目录的 `.vite/manifest.json` 中读取 `file`、`css` 和 `assets`，只提供清单中列出的、位于同一构建目录内且类型受支持的附加资源。匹配当前版本的响应允许浏览器长期缓存。

生产模式下，服务端将第一份入口列表写入 HTML 中的 `CLIENT_CONFIG.boot`，浏览器可以在连接建立前开始加载插件。

浏览器通过 `/api/webui/socket` 建立 WebSocket 连接。服务端核对客户端携带的启动 ID、应用版本和入口版本。三者都一致时，可以省去完整的初始化消息。否则通过 `entry:init` 发送当前入口列表。

插件重启时，服务端暂缓发布移除通知。如果同一个 ID 很快重新注册，服务端就能比较前后的入口信息，避免让浏览器重复卸载和加载完全相同的模块。

## 状态订阅 {#subscriptions}

[开发指南的观测室插件](/guide/extend/webui-data)注册了状态 `observatory.status` 和操作 `observatory.setOpen`。两个浏览器窗口同时打开这个页面时，状态的传播过程如下。

```mermaid
sequenceDiagram
  participant A as 窗口 A
  participant H as LiveHub
  participant P as 服务端插件
  participant B as 窗口 B
  A->>H: 订阅状态
  B->>H: 订阅同一状态
  A->>H: POST 操作
  H->>P: 校验输入，调用处理函数
  P->>H: refresh
  H->>P: get
  P-->>H: 最新状态
  H-->>A: 状态更新
  H-->>B: 状态更新
```

每个浏览器标签页对应一个 `LiveClient`。同一连接可以拥有多个订阅 ID。服务端 `LiveHub` 用状态名和序列化参数查找数据源 (`Source`)，每个数据源记录哪些客户端的哪些订阅正在使用它。

对于按用户返回不同内容的状态，插件应设置 `principalScoped: true`。此时数据源的键还包括当前身份。即使两个用户订阅时传入了相同的参数，也会分别计算和发布结果。

## 增量推送 {#snapshots}

一次 `refresh()` 表示数据可能已经改变。默认情况下，同一个数据源在 100 毫秒窗口内的刷新可以合并。实际发布时，服务端会重新调用 `get()` 并比较新旧快照的哈希值。

- 哈希值相同，跳过本次推送。
- 状态提供了 `diff` 且能够生成补丁时，发送差异、基准哈希和新哈希。
- 其他情况发送完整快照。同一份快照只需序列化一次，再写入各个订阅 ID 对应的帧中。

订阅本身也可能在等待查询时发生变化。例如用户快速切换两次会话，第一次的查询最后才返回。服务端会在发送结果前重新核对订阅 ID 是否仍指向原来的数据源。

客户端收到差异时会核对基准哈希。基准不一致时，客户端会清除本地哈希并重新订阅。基准一致时，[`useLive()`](/api/webui-client#use-live) 会返回带有 `delta: true` 的快照，由使用这个状态的组件合并增量。

日志等数组状态还可以通过 `append()` 直接推送新增条目。服务端会清除这些订阅的哈希和上一次的比较值。普通订阅在客户端合并新条目，提供了 [`onAppend`](/api/webui-client#subscribe-live) 的订阅则直接收到本次追加的数组。

## 切换页面 {#retained-state}

离开观测室页面后，如果当前窗口中没有其他组件使用 `observatory.status`，客户端就会取消订阅。为了让用户切回页面时能立即看到上一次的结果，客户端会暂存完整快照，最多保留 16 份，有效期为 60 秒。重新订阅后，界面会随服务器返回的最新结果更新。

日志、插件市场、轨迹和用量明细等较大的状态会跳过暂存。`2.0.0-alpha.2` 之后的[开发版](https://github.com/ChatLunaLab/v2/blob/fbf23bd75afc5de3e14fb44074f834a61bf4ee83/packages/ui/client/client/api/live.ts)还会跳过文件改动、轨迹索引和上下文详情。浏览器中的[聊天记录缓存](/api/chat-ui#cache)由消息查询单独管理。

## 操作请求 {#actions}

浏览器通过 `POST /api/action/:name` 调用操作。服务端根据名称找到处理函数，使用注册时的构型验证输入，再把调用者身份交给处理函数。需要指定权限等级的操作还要做[权限检查](./permissions)。写操作可以使用[幂等键](./server#idempotency)合并重复请求。

操作返回和状态刷新是两次独立通信。即使操作已经成功，浏览器也可能要等到下一次发布才能收到更新。一个状态如果同时受聊天指令和控制台操作影响，可以用 `refreshOn` 订阅两者共同发出的事件。

源码见[入口清单](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ui/server/src/manifest.ts)、[静态资源](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ui/server/src/assets.ts)、[WebUI 服务](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ui/server/src/index.ts)、[LiveHub](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ui/server/src/live.ts)和[客户端插槽](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/ui/client/client/plugins/slots.ts)。
