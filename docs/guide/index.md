# 开发指南

本指南面向需要在 ChatLuna v2 上开发插件、扩展系统能力或调整运行行为的开发者。

ChatLuna v2 基于 **Cordis 4** 构建。插件通过上下文 `ctx` 声明服务依赖、注册能力、监听事件并挂载副作用（`ctx.effect`）；插件停用或热重载时，所有绑定到生命周期的资源都会自动回收。

## 开发者入口

<div class="doc-card-grid">
  <a class="doc-card" href="./develop/setup">
    <p class="doc-card-title">插件开发</p>
    <p class="doc-card-desc">搭建工作区，创建、调试并发布独立的 ChatLuna 插件。</p>
  </a>
  <a class="doc-card" href="/architecture/">
    <p class="doc-card-title">系统架构</p>
    <p class="doc-card-desc">查看启动引导、消息管线、会话引擎、提示词、模型运行时及权限存储设计。</p>
  </a>
  <a class="doc-card" href="/api/">
    <p class="doc-card-title">API 参考</p>
    <p class="doc-card-desc">查阅核心服务、扩展服务、Cordis 基础接口、CLI 命令及 HTTP API。</p>
  </a>
</div>

::: tip 前置要求
开发 ChatLuna v2 插件需要掌握 TypeScript 与 Node.js 24+（工作区默认使用 Yarn 4）。如需扩展 WebUI 页面，建议具备 React 基础。
:::

## 开发起步

<div class="doc-card-grid">
  <a class="doc-card" href="./develop/setup">
    <p class="doc-card-title">1. 环境搭建</p>
    <p class="doc-card-desc">准备源码工作区或外挂插件目录，启动开发热重载。</p>
  </a>
  <a class="doc-card" href="./develop/config">
    <p class="doc-card-title">2. 配置文件</p>
    <p class="doc-card-desc">理解 <code>chatluna.yml</code> 插件树条目结构与凭据引用方式。</p>
  </a>
  <a class="doc-card" href="./develop/first-plugin">
    <p class="doc-card-title">3. 第一个插件</p>
    <p class="doc-card-desc">使用 <code>chatluna new plugin</code> 生成骨架并注册第一条指令。</p>
  </a>
  <a class="doc-card" href="./develop/publish">
    <p class="doc-card-title">4. 发布插件</p>
    <p class="doc-card-desc">配置 <code>package.json</code> 清单元数据，构建产物并发布到 npm。</p>
  </a>
</div>

## 框架机制

- [生命周期](./plugin/lifecycle)：Fiber 节点、`apply` 同步挂载、`ctx.effect` 回收与热重载约束。
- [服务注入](./plugin/service)：继承 `Service` 注册服务，通过 `inject` 声明必选与可选依赖。
- [事件系统](./plugin/events)：事件命名规范及 `emit`、`serial`、`waterfall`、`bail` 调度模式。
- [配置构型](./plugin/schema)：使用 `@chatluna/schema` 生成类型校验与 WebUI 配置表单。

## 扩展能力

| 扩展方向 | 适用场景 | 关联架构 |
| --- | --- | --- |
| [工具开发](./extend/tools) | 向模型暴露可调用工具、权限规则与结果渲染器 | [能力体系](/architecture/tools) |
| [提示词分区](./extend/prompts) | 向 `system`、`context`、`input` 分区注入区块与变量 | [提示词](/architecture/prompts) |
| [路由命名空间](./extend/routing) | 让插件配置支持按群聊、机器人或用户分层覆写 | [消息管线](/architecture/chat-pipeline) |
| [执行引擎](./extend/engines) | 打包提示词、工具过滤与停止条件为独立运行模式 | [会话引擎](/architecture/engine) |
| [模型提供商](./extend/provider) | 接入新的模型配方与多模态运行时后端 | [模型运行时](/architecture/models) |
| [平台适配器](./extend/adapters) | 扩展现有平台负载或接入新的聊天协议 | [消息管线](/architecture/chat-pipeline) |
| [数据存储](./extend/storage) | 读写数据库表、临时文件、凭据与向量索引 | [观测存储](/architecture/storage) |
| [WebUI 扩展](./extend/webui) | 构建双面插件，注册控制台页面、插槽与设置项 | [桌面客户端](/architecture/desktop) |
| [插件测试](./extend/testing) | 使用 Vitest 与假提供商编写可重复执行的测试 | [核心服务](/api/core-services) |

## 下一步

- 准备开始编码：阅读 [环境搭建](./develop/setup)。
- 需要先了解整体边界：查看 [系统架构](/architecture/)。
- 查询具体接口与命令：查阅 [API 参考](/api/)。
