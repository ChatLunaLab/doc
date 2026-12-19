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

<section class="home-row" aria-labelledby="control-title">
<div class="home-row-text">
<h2 id="control-title" class="home-heading">可视化控制台</h2>
<p>把大模型、人设、长期记忆和外部工具组装成长期在线的聊天机器人。在桌面客户端或网页控制台中调整配置，修改后即时生效，不必手改繁琐的配置文件。</p>
<div class="home-links"><a class="home-link" href="/manual/usage/webui.html">认识控制台</a><a class="home-link" href="/manual/starter/desktop.html">桌面客户端</a></div>
</div>
<div class="home-panel">
<HomeSky class="home-panel-sky" tone="panel" />
<HomeShot page="control" path="/control" alt="控制台的快捷设置页面" />
</div>
</section>

<section class="home-row is-flipped" aria-labelledby="routing-title">
<div class="home-row-text">
<h2 id="routing-title" class="home-heading">场景规则</h2>
<p>一个实例即可管理多个聊天群与多个机器人账号。按全局、账号、群聊和私聊分层覆盖模型、预设、回复频率与工具权限，不同群各自独立。</p>
<div class="home-links"><a class="home-link" href="/manual/usage/rules.html">了解场景规则</a><a class="home-link" href="/manual/ops/scenarios.html">常用场景</a></div>
</div>
<div class="home-panel is-dusk">
<HomeSky class="home-panel-sky" tone="panel" />
<HomeShot page="routing" path="/routing" alt="控制台的场景规则页面" />
</div>
</section>

<section class="home-row" aria-labelledby="adapters-title">
<div class="home-row-text">
<h2 id="adapters-title" class="home-heading">连接平台和模型</h2>
<p>通过适配器接入 QQ、OneBot、飞书、钉钉、微信、Telegram、Discord、KOOK 与内置 WebChat。模型层统一支持 DeepSeek、OpenAI、Anthropic、Google Gemini、本地 Ollama 及自定义网关。</p>
<div class="home-links"><a class="home-link" href="/manual/usage/adapters.html">接入聊天平台</a><a class="home-link" href="/manual/usage/models.html">配置模型</a></div>
</div>
<div class="home-panel">
<HomeSky class="home-panel-sky" tone="panel" />
<HomeShot page="adapters" path="/adapters" alt="控制台的聊天平台页面" />
</div>
</section>

<section class="home-row is-flipped" aria-labelledby="dashboard-title">
<div class="home-row-text">
<h2 id="dashboard-title" class="home-heading">可观测性</h2>
<p>在控制台实时查看运行状态、Token 用量与估算费用。每一轮对话的提示词、模型请求和工具调用参数都会记录在轨迹页，随时回放排查。</p>
<div class="home-links"><a class="home-link" href="/manual/usage/observability.html">查看轨迹</a></div>
</div>
<div class="home-panel is-dusk">
<HomeSky class="home-panel-sky" tone="panel" />
<HomeShot page="dashboard" path="/dashboard" alt="控制台的仪表盘页面" />
</div>
</section>

<section class="home-section" aria-labelledby="ability-title">
<div class="home-wrap">
<div class="home-intro is-wide">
<h2 id="ability-title" class="home-heading">按需组合能力</h2>
<p>预设、模型、工具、技能、MCP 服务与执行环境均为独立模块，按实际需求开启、限制或替换。</p>
</div>
<div class="home-lists">
<ul class="home-list" aria-label="能力">
<li><a href="/manual/usage/tools.html"><span class="home-icon" style="--tint: #4d5a8c"><span class="i-ic-round-build"></span></span><span class="home-body"><span class="home-item"><strong>工具</strong><span>读写文件、执行命令、联网搜索，模型在需要时自行调用。</span></span><span class="home-chevron i-ic-round-chevron-right" aria-hidden="true"></span></span></a></li>
<li><a href="/manual/usage/skills.html"><span class="home-icon" style="--tint: #6b5b95"><span class="i-ic-round-menu-book"></span></span><span class="home-body"><span class="home-item"><strong>技能</strong><span>将领域知识与操作流程写成技能文档，模型按需加载执行。</span></span><span class="home-chevron i-ic-round-chevron-right" aria-hidden="true"></span></span></a></li>
<li><a href="/manual/usage/mcp.html"><span class="home-icon" style="--tint: #3d6f86"><span class="i-ic-round-hub"></span></span><span class="home-body"><span class="home-item"><strong>MCP</strong><span>接入本地或远程 MCP 服务，把外部数据源与工具挂载进统一工具箱。</span></span><span class="home-chevron i-ic-round-chevron-right" aria-hidden="true"></span></span></a></li>
<li><a href="/manual/usage/memory.html"><span class="home-icon" style="--tint: #7a5c8a"><span class="i-ic-round-psychology"></span></span><span class="home-body"><span class="home-item"><strong>长期记忆</strong><span>记住用户的喜好与约定，跨会话按需检索。</span></span><span class="home-chevron i-ic-round-chevron-right" aria-hidden="true"></span></span></a></li>
<li><a href="/manual/usage/subagents.html"><span class="home-icon" style="--tint: #46658f"><span class="i-ic-round-account-tree"></span></span><span class="home-body"><span class="home-item"><strong>子代理</strong><span>将复杂或耗时的任务交由隔离子会话处理，只把最终结果带回对话。</span></span><span class="home-chevron i-ic-round-chevron-right" aria-hidden="true"></span></span></a></li>
<li><a href="/manual/usage/automation.html"><span class="home-icon" style="--tint: #5d6b7f"><span class="i-ic-round-schedule"></span></span><span class="home-body"><span class="home-item"><strong>定时任务</strong><span>按计划时间或条件触发任务，耗时操作可转入后台继续执行。</span></span><span class="home-chevron i-ic-round-chevron-right" aria-hidden="true"></span></span></a></li>
</ul>
<ul class="home-list" aria-label="分寸">
<li><a href="/manual/usage/rules.html"><span class="home-icon" style="--tint: #45465e"><span class="i-ic-round-alt-route"></span></span><span class="home-body"><span class="home-item"><strong>场景规则</strong><span>同一个机器人在不同群聊和私聊中使用不同的预设、模型与策略。</span></span><span class="home-chevron i-ic-round-chevron-right" aria-hidden="true"></span></span></a></li>
<li><a href="/manual/usage/groupchat.html"><span class="home-icon" style="--tint: #6b798e"><span class="i-ic-round-forum"></span></span><span class="home-body"><span class="home-item"><strong>群聊</strong><span>被 @ 时回复、话题相关时插话、冷场时主动搭话，均可独立开关。</span></span><span class="home-chevron i-ic-round-chevron-right" aria-hidden="true"></span></span></a></li>
<li><a href="/manual/usage/permissions.html"><span class="home-icon" style="--tint: #3f6a68"><span class="i-ic-round-shield"></span></span><span class="home-body"><span class="home-item"><strong>权限</strong><span>工具调用与文件读写均经过权限检查，敏感操作可要求人工审批。</span></span><span class="home-chevron i-ic-round-chevron-right" aria-hidden="true"></span></span></a></li>
<li><a href="/manual/usage/machines.html"><span class="home-icon" style="--tint: #54606f"><span class="i-ic-round-dns"></span></span><span class="home-body"><span class="home-item"><strong>工作区</strong><span>明确指定命令在哪台机器上执行、模型可以读写哪个工作目录。</span></span><span class="home-chevron i-ic-round-chevron-right" aria-hidden="true"></span></span></a></li>
<li><a href="/manual/usage/observability.html"><span class="home-icon" style="--tint: #5a5687"><span class="i-ic-round-timeline"></span></span><span class="home-body"><span class="home-item"><strong>轨迹</strong><span>随时回放单轮对话的完整执行过程，费用与 Token 消耗清晰可查。</span></span><span class="home-chevron i-ic-round-chevron-right" aria-hidden="true"></span></span></a></li>
</ul>
</div>
</div>
</section>

<section class="home-row" aria-labelledby="dev-title">
<div class="home-row-text">
<h2 id="dev-title" class="home-heading">编写插件，扩展新能力</h2>
<p>ChatLuna 运行在 Cordis 4 上，所有能力均以插件形式装配和热重载。</p>
<p>为 Agent 新增一个查询天气的工具，只需编写下面几行 TypeScript：</p>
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
<p>个人电脑推荐安装 <strong>桌面客户端（Full 版）</strong>：内置 Node.js 26 与完整运行环境，无需配置命令行，启动后免密自动进入 4 步初始化向导。</p>
<p>服务器部署推荐使用 Docker；命令行与源码运行需要 Node.js 24 及以上版本，默认在 <code>http://127.0.0.1:5028</code> 启动控制台。</p>
<p><strong>当前处于封闭内测阶段</strong>，桌面客户端、私有 Docker 镜像与内测仓库需申请获取，公测后将同步开放 GitHub Releases、<code>latest</code> 镜像与 <code>npm i -g chatluna</code>。请先填写<a href="https://wj.qq.com/s2/28498345/j60d/" target="_blank" rel="noreferrer">内测报名问卷</a>。</p>
<div class="home-links"><a class="home-link" href="/manual/starter/desktop.html">桌面客户端</a><a class="home-link" href="/manual/starter/">比较安装方式</a><a class="home-link" href="/manual/quickstart.html">首次配置</a></div>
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
<p>使用或开发过程中遇到问题，欢迎在社区中交流反馈。</p>
<div class="home-pills"><a class="home-pill" href="https://qm.qq.com/q/UPl46h6omI">QQ 交流群 282381753</a><a class="home-pill" href="https://qm.qq.com/q/NwwPwOrAoo">QQ 闲聊群 391122026</a><a class="home-pill" href="https://t.me/koishi_chatluna">Telegram 群组</a><a class="home-pill" href="https://t.me/koishi_chatluna_channel">Telegram 频道</a><a class="home-pill" href="https://github.com/ChatLunaLab/v2">GitHub</a></div>
<p class="home-note">还在使用 v1？<a href="https://v1.chatluna.chat">v1 文档</a>仍可访问，升级前请先阅读<a href="/manual/ops/migration.html">迁移指南</a>。</p>
</div>
</section>
