---
layout: home
markdownStyles: false
title: ChatLuna v2
titleTemplate: 可组合的 Agent Harness，接入任何聊天平台
description: ChatLuna v2 是基于 Cordis 4 的可组合 Agent Harness。接入 QQ、飞书、钉钉、微信、Discord、Telegram 等聊天平台，通过桌面客户端或网页控制台统一配置模型、角色、场景规则与工具，每一轮回复都有完整轨迹可回放。
---

<script setup lang="ts">
import AppWindow from './.vitepress/theme/components/home/AppWindow.vue'
import HomeHero from './.vitepress/theme/components/home/HomeHero.vue'
import HomeLogo from './.vitepress/theme/components/home/HomeLogo.vue'
import HomeShot from './.vitepress/theme/components/home/HomeShot.vue'
import HomeSky from './.vitepress/theme/components/home/HomeSky.vue'
</script>

<HomeHero />

<section class="home-row" aria-labelledby="routing-title">
<div class="home-row-text">
<h2 id="routing-title" class="home-heading">场景规则</h2>
<p>为不同群、不同 Bot 配置不同的模型、预设、回复频率和工具集。</p>
<div class="home-links"><a class="home-link" href="/manual/usage/rules.html">了解场景规则</a><a class="home-link" href="/manual/ops/scenarios.html">常用场景</a></div>
</div>
<div class="home-panel">
<HomeSky class="home-panel-sky" tone="panel" />
<HomeShot page="routing" path="/routing" guide="/manual/usage/rules.html" alt="天文社的场景规则，单独设置人设并继承全局模型" />
</div>
</section>

<section class="home-row is-flipped" aria-labelledby="adapters-title">
<div class="home-row-text">
<h2 id="adapters-title" class="home-heading">连接平台和模型</h2>
<p>基于 Satori，支持 QQ、飞书、钉钉、微信、Telegram、Discord 等主流平台。DeepSeek、OpenAI、Anthropic、Google 等模型服务也同步支持。</p>
<div class="home-links"><a class="home-link" href="/manual/usage/adapters.html">接入聊天平台</a><a class="home-link" href="/manual/usage/models.html">配置模型</a></div>
</div>
<div class="home-panel is-dusk">
<HomeSky class="home-panel-sky" tone="panel" />
<HomeShot page="adapters" path="/adapters" guide="/manual/usage/adapters.html" alt="控制台中可连接的聊天平台" />
</div>
</section>

<section class="home-row" aria-labelledby="trace-title">
<div class="home-row-text">
<h2 id="trace-title" class="home-heading">运行轨迹</h2>
<p>在控制台查看运行状态、用量和 Token。单次回复调用了什么工具、用了哪些上下文，也能在轨迹中直接查看。</p>
<div class="home-links"><a class="home-link" href="/manual/usage/observability.html">查看轨迹</a><a class="home-link" href="/manual/usage/webui.html">认识控制台</a></div>
</div>
<div class="home-panel">
<HomeSky class="home-panel-sky" tone="panel" />
<HomeShot page="trace" path="/traces" guide="/manual/usage/observability.html" alt="读取观测计划时的工具调用和模型请求详情" />
</div>
</section>

<section class="home-section home-highlights-wrap" aria-label="核心特点">
<div class="home-highlights">
<div class="home-highlight">
<h2>能力齐备</h2>
<p>内置工具调用、技能、MCP、长期记忆与定时任务，按需开启即可工作，不必从零拼装。</p>
</div>
<div class="home-highlight">
<h2>边界清晰</h2>
<p>按群聊和私聊分层覆盖模型、预设与回复策略；文件读写与命令执行均受权限和工作区约束。</p>
</div>
<div class="home-highlight">
<h2>易于扩展</h2>
<p>基于 Cordis 4 插件体系，支持兼容 Satori 与 Koishi 生态，所有模块均可热重载替换。</p>
</div>
</div>
</section>

<section class="home-row" aria-labelledby="dev-title">
<div class="home-row-text">
<h2 id="dev-title" class="home-heading">编写插件</h2>
<p>ChatLuna 运行在 Cordis 上，一切能力都由插件组装。</p>
<p>让 Agent 能查天气，写成插件只需要这几行代码：</p>
<div class="home-links"><a class="home-link" href="/guide/develop/first-plugin.html">第一个插件</a><a class="home-link" href="/guide/extend/tools.html">工具开发</a><a class="home-link" href="/api/">API 参考</a></div>
</div>
<div class="home-panel is-code">
<HomeSky class="home-panel-sky" tone="panel" />
<AppWindow class="home-editor" title="weather.ts">
<div class="vp-doc">

```ts
import type { Context } from "cordis";
import { Schema } from "@chatluna/schema";
import { defineTool } from "@chatluna/tool";

export const name = "weather";
export const inject = ["tools"];

export function apply(ctx: Context) {
  ctx.tools.define(
    defineTool({
      name: "weather_forecast",
      description: "查询城市未来几天的天气",
      args: Schema.object({
        city: Schema.string().required(),
        days: Schema.number().default(3),
      }),
      async run({ city, days }) {
        const response = await fetch(
          `https://weather.example/v1?city=${city}&days=${days}`,
        );
        return await response.text();
      },
    }),
  );
}
```

</div>
</AppWindow>
</div>
</section>

<section class="home-row is-flipped" aria-labelledby="install-title">
<div class="home-row-text">
<h2 id="install-title" class="home-heading">即刻运行</h2>
<p>个人电脑推荐使用<a href="/manual/starter/desktop.html">桌面客户端</a>，内置运行环境，打开后直接进入初始化引导；服务器部署推荐使用 Docker。</p>
<p>目前处于封闭内测阶段，获取安装包或镜像请先填写<a href="https://wj.qq.com/s2/28498345/j60d/" target="_blank" rel="noreferrer">报名问卷</a>。</p>
<div class="home-links"><a class="home-link" href="/manual/starter/desktop.html">桌面客户端</a><a class="home-link" href="/manual/starter/">安装方式</a><a class="home-link" href="/manual/quickstart.html">快速上手</a></div>
</div>
<div class="home-panel is-code is-dusk">
<HomeSky class="home-panel-sky" tone="panel" />
<div class="vp-doc home-code">

::: code-group

```sh [Docker（内测）]
docker login ghcr.io -u <GitHub用户名>
curl -fsSL https://raw.githubusercontent.com/ChatLunaLab/v2/main/docker/install.sh -o install.sh
sh install.sh
```

```sh [模板仓库（CLI）]
git clone https://github.com/ChatLunaLab/boilerplate.git my-bot
cd my-bot && yarn install
yarn chatluna start --dir .
```

```sh [源码构建]
git clone https://github.com/ChatLunaLab/v2.git && cd v2
yarn install && yarn build
yarn start
```

:::

</div>
</div>
</section>

<section class="home-section home-community" aria-labelledby="community-title">
<div class="home-wrap home-center">
<HomeLogo class="home-logo" />
<h2 id="community-title" class="home-heading">加入社区</h2>
<p>使用过程中遇到任何问题，都欢迎随时来社区里交流。</p>
<div class="home-pills"><a class="home-pill" href="https://qm.qq.com/q/UPl46h6omI">QQ 交流群 282381753</a><a class="home-pill" href="https://qm.qq.com/q/NwwPwOrAoo">QQ 闲聊群 391122026</a><a class="home-pill" href="https://t.me/koishi_chatluna">Telegram 群组</a><a class="home-pill" href="https://t.me/koishi_chatluna_channel">Telegram 频道</a><a class="home-pill" href="https://github.com/ChatLunaLab/v2">GitHub</a></div>
<p class="home-note">还在使用 v1？<a href="https://v1.chatluna.chat">v1 文档</a>仍可访问，升级前建议先阅读<a href="/manual/ops/migration.html">迁移指南</a>。</p>
</div>
</section>
