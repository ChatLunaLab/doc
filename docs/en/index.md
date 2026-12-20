# ChatLuna v2

**A standalone, composable Agent Harness built on Cordis 4 for IM platforms and desktop workflows.**

ChatLuna v2 connects large language models, tools, skills, MCP servers, long-term memory, and character personas to chat platforms such as QQ, Telegram, Discord, Feishu, WeCom, DingTalk, WeChat, and the built-in WebUI. Every capability runs on a hot-reloadable Cordis 4 plugin tree behind a single HTTP port (`5028`), with 14 preinstalled feature packs ready out of the box.

::: warning Closed Beta
ChatLuna v2 is currently in **2.0 Alpha (Closed Beta)**. It is a standalone application, not an in-place upgrade for ChatLuna v1 on Koishi. Request beta access for Desktop builds, private Docker images, and repositories via the [Beta Registration Form](https://wj.qq.com/s2/28498345/j60d/).
:::

::: tip Language Notice
Full documentation is maintained in **Simplified Chinese**. These three English pages cover the core overview, deployment options, and first-run setup.
:::

## Start Here

<div class="doc-card-grid">
  <a class="doc-card" href="./desktop">
    <p class="doc-card-title">Desktop &amp; Deploy</p>
    <p class="doc-card-desc">Compare Desktop Full vs Lite, Docker (<code>edge</code> / <code>edge-lite</code>), and CLI deployment via <code>boilerplate</code>.</p>
  </a>
  <a class="doc-card" href="./quickstart">
    <p class="doc-card-title">Quickstart</p>
    <p class="doc-card-desc">Complete the 4-step <code>/setup</code> wizard (Model, Extensions, Platform, Finish) and send your first message.</p>
  </a>
  <a class="doc-card" href="/manual/introduction">
    <p class="doc-card-title">Full Docs (中文)</p>
    <p class="doc-card-desc">Complete user manual, architecture explanations, developer guide, and API reference.</p>
  </a>
</div>

## Core Highlights

- **Single-Port Runtime (`5028`)**: WebUI console, REST API, Durable/Live SSE streams, and platform webhooks share one process and port.
- **14 Preinstalled Packs**: Ships with search, local workspace (`local` / `ssh` / `e2b`), hybrid memory (`@chatluna/luna-vdb` + BM25), MCP, skills, character engine, platform adapters, and observability tools pre-bundled; optional packs such as `coding` can be added in `/setup` or via CLI.
- **Append-Only Session Logs & Replay**: Every turn, prompt snapshot, and tool call is appended to `ctx.sessions` and `ctx.trace`, allowing local request reconstruction without re-running models or tools.

## Links

- Repository (v2): [ChatLunaLab/v2](https://github.com/ChatLunaLab/v2)
- Beta Access Form: [Apply here](https://wj.qq.com/s2/28498345/j60d/)
- Legacy Docs (v1 Koishi plugin): [ChatLuna v1](https://v1.chatluna.chat)
