---
footer: false
---

# 简介 {#introduction}

> [!INFO] 你正在阅读的是 ChatLuna v2 的文档！
>
> - ChatLuna v2 目前处于 **2.0 Alpha** 阶段。想参与封闭内测？请填写[报名问卷](https://wj.qq.com/s2/28498345/j60d/)。
> - 想从 v1 升级？v2 需要独立部署，无法在原有的 Koishi 实例中直接升级。请参考[迁移指南](./ops/migration)。

## 什么是 ChatLuna？ {#what-is-chatluna}

ChatLuna 是一个基于 Cordis 4 构建的聊天智能体框架 (Agent Harness)。它提供了管理会话、组织模型上下文和调用工具所需的运行环境，让你可以在 QQ、飞书、钉钉、微信、Discord 和 Telegram 等聊天平台上使用大语言模型。

在 ChatLuna 中，聊天平台和模型的选择是相互独立的。你可以在多个平台上使用同一个模型，也可以让同一个机器人在不同的群里使用不同的模型。所有这些机器人账号、模型和对话设置都可以在一个 ChatLuna 实例中管理。

ChatLuna 自带网页控制台 (WebUI)，同时提供 macOS、Windows 和 Linux 桌面客户端。你可以直接在其中与模型对话、管理插件，或是查看机器人的运行状况。

:::tip 初次使用 ChatLuna？
第一次启动时，初始化向导会引导你配置模型、选装扩展、接入聊天平台并绑定所有者。如果你只是想先试用一下，选好模型后就可以跳过平台设置，直接在内置的聊天窗口中开始对话。
:::

## 核心概念 {#core-concepts}

### 角色设定 {#presets-and-characters}

我们通常会用一段系统提示词来描述机器人的身份、说话风格以及它应该遵循的规则。在 ChatLuna 中，你可以把这些内容和示例对话写在同一份 Markdown 文件里。我们称之为**预设** (Preset)。

预设描述了一个角色是什么样的。有些特征却会随着对话的进行而变化，比如角色当前的心情、对某位群友的印象和好感度。这些状态由[角色引擎](./usage/characters)维护。你还可以为角色安排作息，让它根据最近的群聊内容判断何时参与讨论。

如果希望机器人在新的会话中也能记得之前的约定，可以启用[长期记忆](./usage/memory)。记忆可以属于某个角色、群聊或用户。这样，角色对一位用户的称呼偏好和整个群共同遵守的约定就可以分别保存，按需检索。

### 场景规则 {#routing}

假设一个机器人加入了十个群，其中只有一个群需要使用不同的预设。为此维护十份几乎一样的配置显然很麻烦。

[场景规则](./usage/rules)允许我们先为所有对话指定一组默认值，再针对某个机器人账号、群聊或私聊单独设置其中的几项。在上面的例子中，我们只需为那个群指定一份预设。今后更换全局默认模型时，这个群也会跟着使用新模型。

除了模型和预设，你还可以用同样的方式设置回复条件、对话引擎以及模型可以使用的工具。

### 能力扩展 {#tools-and-skills}

**工具** (Tool) 让模型可以执行一个具体的操作，例如搜索网页、读取文件或运行命令。**技能** (Skill) 则把完成一项任务所需的知识和步骤写成文档，供模型在需要时加载。一份技能可以用到多个工具，同一个工具也可以用在不同的技能中。

除了内置工具，你还可以通过[模型上下文协议 (MCP)](./usage/mcp) 接入本地或远程服务提供的工具。

对于文件和命令操作，[工作区](./usage/machines)决定了操作在哪台机器上执行，以及可以访问哪些目录。你可以使用本机、通过 SSH 连接的远程主机或 E2B 云沙箱。[权限规则](./usage/permissions)则根据用户的权限等级和具体操作，决定直接放行、请求审批或拒绝执行。

### 任务调度 {#subagents-and-scheduled-tasks}

有些任务会产生大量中间结果。例如，让模型在一个代码仓库中查找某个函数的所有调用方，可能需要读取几十个文件，而接下来的讨论只用得上最后整理出的那几处调用。

这时可以把检索工作交给一个[子代理](./usage/subagents) (Subagent)。它在独立的会话中完成任务，只把结果带回主对话。这样，读取过的文件内容就不会占用主对话的上下文窗口。

如果任务需要在特定时间执行，或是每隔一段时间重复执行，可以将它设为[定时任务](./usage/automation)。耗时较长的任务也可以放到后台运行，完成后再通知你。

## 轨迹回放 {#tracing}

你在预设里写下的提示词只是模型实际收到的内容的一部分。当前会话的历史消息、检索到的记忆以及插件提供的工具定义，都会影响模型的回复。调试预设时，知道模型当时究竟看到了什么往往很有帮助。

在控制台的[轨迹](./usage/observability)页面中，你可以展开任意一轮已记录的对话，查看发给模型的原始请求，追溯每段提示词的来源，或是检查一次工具调用的参数、返回值和耗时。回放只读取保存下来的记录，因此不会再次请求模型或执行工具。

## 插件体系 {#plugin-system}

ChatLuna 本身就是由一组 Cordis 插件构成的。平台适配器、模型提供商和对话引擎都以插件的形式加载。你可以在运行时启用、停用或重载单个插件。

如果你熟悉 Cordis，编写 ChatLuna 插件时也可以沿用熟悉的开发方式。Cordis 负责服务注入、事件和插件的生命周期，Schemastery 负责声明和校验配置。使用 TypeScript 时，你可以直接获得服务、事件参数和配置项的类型提示。

插件的生命周期是**可逆的**。例如，当你重载一个提供工具的插件时，Cordis 会先撤销旧插件注册的工具，再加载新版本。通过插件上下文注册的事件监听器、路由和定时器也会一并清理。

ChatLuna 在此基础上开放了 [Agent 循环](/architecture/agent-loop)、[模型运行时](/architecture/models)、[提示词分区](/architecture/prompts)和[工具加载](/guide/extend/tools)等扩展点。内置插件和第三方插件使用的是同一套 API。

## Koishi 兼容性 {#relationship-with-koishi}

ChatLuna v1 作为插件运行在 Koishi 中。到了 v2，ChatLuna 直接基于官方的 Cordis 4 构建，拥有自己的插件树。那它又是如何继续使用 Koishi 生态中的适配器和插件的呢？

```mermaid
flowchart TB
    Chat["IM 对话接入<br/>@chatluna/chat"]
    CL["ChatLuna<br/>Agent Harness"]
    Eco["Koishi / Satori<br/>适配器与插件生态"]
    Compat["Koishi 兼容层<br/>@koishijs/core<br/>（v5 发布后替换）"]
    Cordis["Cordis 4<br/>插件树 · 数据库 · Server"]

    Chat --> CL
    Chat --> Eco
    Eco --> Compat
    CL --> Cordis
    Compat --> Cordis
```

图中左侧是 ChatLuna 提供的智能体运行环境，右侧是 Koishi 和 Satori 提供的即时通信 (IM) 能力。`@chatluna/chat` 将两者连接起来。目前，ChatLuna 通过[兼容层](/architecture/boot#koishi-兼容层)让 `@koishijs/core` 运行在 Cordis 4 上，因此两边的插件可以挂载在同一棵插件树中。

Koishi 正在向 Cordis V4 迁移。待 [Koishi v5](https://forum.koishi.xyz/t/topic/7901) 发布后，ChatLuna 计划直接使用它作为即时通信层，替换图中的兼容层。

## 从哪里开始？ {#getting-started}

如果你准备在个人电脑上使用 ChatLuna，我们推荐安装[桌面客户端](./starter/desktop)。如果你希望机器人全天在线，可以用 [Docker](./starter/docker) 将它部署到服务器上。

<div class="doc-card-grid">
  <a class="doc-card" href="./starter/">
    <p class="doc-card-title">选择安装方式</p>
    <p class="doc-card-desc">了解各种安装方式及其运行环境要求。</p>
  </a>
  <a class="doc-card" href="./quickstart.html">
    <p class="doc-card-title">快速上手</p>
    <p class="doc-card-desc">配置模型，接入聊天平台并发送第一条消息。</p>
  </a>
  <a class="doc-card" href="./ops/scenarios.html">
    <p class="doc-card-title">常用场景</p>
    <p class="doc-card-desc">参考角色、个人助手和多群配置的完整示例。</p>
  </a>
  <a class="doc-card" href="/architecture/">
    <p class="doc-card-title">系统架构</p>
    <p class="doc-card-desc">深入了解 ChatLuna 的核心服务及其设计。</p>
  </a>
</div>
