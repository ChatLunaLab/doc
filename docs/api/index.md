# API 参考

ChatLuna v2 基于 Cordis 4 服务注入与事件总线构建。插件开发优先通过 `inject` 注入所需服务，并利用 `@chatluna/schema` 声明配置构型；外部系统可通过 REST API、Durable SSE 与命令行工具与实例交互。

<div class="doc-card-grid">
  <a class="doc-card" href="./core-services">
    <p class="doc-card-title">核心服务</p>
    <p class="doc-card-desc"><code>conversations</code>、<code>sessions</code>、<code>agents</code>、<code>ai</code>、<code>prompt</code>、<code>routing</code>、<code>presets</code> 接口与事件。</p>
  </a>
  <a class="doc-card" href="./extension-services">
    <p class="doc-card-title">扩展服务</p>
    <p class="doc-card-desc"><code>tools</code>、<code>skills</code>、<code>mcp</code>、<code>computer</code>、<code>subagents</code>、<code>permissions</code>、<code>memory</code>、<code>schedule</code>、<code>background</code>、<code>trace</code> 与适配器。</p>
  </a>
  <a class="doc-card" href="./cordis">
    <p class="doc-card-title">Cordis 基础</p>
    <p class="doc-card-desc"><code>Context</code> 生命周期、<code>Service</code> 声明、四类事件调度与 <code>@chatluna/schema</code>。</p>
  </a>
  <a class="doc-card" href="./cli">
    <p class="doc-card-title">命令行</p>
    <p class="doc-card-desc"><code>chatluna</code> 启动器命令、运维子命令与聊天平台内置指令。</p>
  </a>
  <a class="doc-card" href="./configuration">
    <p class="doc-card-title">配置项</p>
    <p class="doc-card-desc"><code>cordis.yml</code>、<code>chatluna.yml</code> 目录约定、子系统默认值与环境变量。</p>
  </a>
  <a class="doc-card" href="./http">
    <p class="doc-card-title">HTTP API</p>
    <p class="doc-card-desc">单端口 <code>5028</code> 认证、REST 接口、Durable / Live SSE 流与错误信封。</p>
  </a>
  <a class="doc-card" href="./glossary">
    <p class="doc-card-title">术语表</p>
    <p class="doc-card-desc">运行时、会话、模型、提示词缓存与能力治理的核心概念边界。</p>
  </a>
</div>
