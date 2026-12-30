# 提示词组装 {#prompts}

`ctx.chatluna.prompt` 将预设和插件注册的区块渲染成系统指令、前置消息和动态上下文。内置 Agent 运行时在每一步调用 `planStep()`，把渲染结果与会话历史、当前输入和工具声明组合成模型请求。

```mermaid
flowchart TD
  P[预设区块] --> B[按作用域合并区块]
  X[插件区块] --> B
  B --> S[system 系统指令]
  B --> P2[system 前置消息]
  P2 --> H[消息列表]
  B --> C[context 动态片段]
  B --> I[input 输入模板]
  S --> M[构造模型请求]
  C --> H
  I --> H
  H --> M
  T[工具声明] --> M
```

## 提示词分区 {#zones}

一个区块由 `id`、`zone`、`order` 和 `content` 等字段描述。`zone` 决定内容出现的位置，`order` 只调整相应集合中的顺序。

```ts twoslash
import type {} from '@chatluna/prompt'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
ctx.chatluna.prompt.block({
  id: 'translation:language',
  zone: 'system',
  order: 95,
  content: '译文使用简体中文。'
})
```

- `system` 中角色为 `system` 的区块组成系统指令。角色为 `user` 或 `assistant` 的区块形成前置消息 (`prelude`)，可以用来提供示例对话。
- `context` 生成独立的上下文片段。内容可以是读取渲染环境的函数，返回空字符串时省略该片段。
- `input` 用模板包装当前输入。`{prompt}` 标记原消息的位置，渲染器分别生成前缀和后缀，原消息中的图片等内容块仍能保留。

普通的 `system` 和 `context` 区块要显式开启 `template: true` 才会展开模板变量。输入模板始终按模板解析。同一作用域中的输入模板只能有一份，查找时优先采用请求级定义，再查 Agent 和全局定义。

动态区块可以并发求值。渲染系统指令和示例消息时，组装器仍按排好的顺序输出。同名区块优先使用本次渲染提供的定义，再依次查找 Agent 和全局注册。[`sourceOf()`](/api/prompt#source-of) 可以查询指定作用域中的注册来源。

### 用户输入 {#user-input}

注册输入模板时，`splitTemplate()` 在语法树中查找顶层的 `{prompt}`，把模板切成前后两段。渲染器分别处理每条用户消息，在原有内容块的两端插入渲染结果，因此可以保留每条消息自己的发送者和媒体。

`{sender_role}` 读取消息入队时由 `chat/before-input` 记录的账号角色。账号绑定可用时，`accountLevelOf()` 根据主账号和关联身份计算等级。群内提权、会话授权和当轮授权只参与工具权限判断。网页聊天的发送者记为 `Owner`。详见[权限系统](/manual/usage/permission-system)。

## 系统指令的顺序 {#system-segments}

普通系统指令的 `order` 范围为 `-300` 到 `299`。区块先按 `order` 升序排列，同值再按 `id` 排序。渲染器按以下顺序输出系统分组。省略 `group` 时，分组由 `order` 推导。

```ts twoslash
function groupFor(order: number) {
// ---cut---
if (order < 0) return 'safety'
if (order < 90) return 'persona'
if (order < 100) return 'instructions'
return 'tools'
// ---cut-after---
}
```

`translation:language` 的 `order` 为 95，归入 `instructions`。显式指定 `group` 时以该值为准。`sectionNames` 记录每个区块的 ID 和顺序，供[调用追踪](./traces)定位系统指令来源。

`complete: true` 会让一个系统指令区块独占这部分输出。两份同时生效的完整指令会导致组装失败。前置示例和动态上下文有各自的集合。

## 预设挂载 {#presets}

`ctx.chatluna.presets` 维护预设目录。加载器负责读取文件格式，预设类型决定如何解释加载后的数据。[执行引擎](./engine#presets)检查选中的记录，随后在 Agent 上下文挂载对应的预设。因而两个会话可以使用同一个预设文件，各自取得不同的群名、时间和历史消息。

`agent/turn-context` 收集的片段由当前回合的计划复用。`prepareStep` 则会在每一步运行。需要根据上一步的工具结果补充说明时，后者才能读到刚发生的变化。

## 预设中的附件 {#media}

`<preset-img />` 和 Markdown 图片会生成图片附件，`<img>` 保留在示例文本中。代码区内的标签不参与附件解析。

Markdown 对话预设和伪装预设共用[媒体解析器](/api/presets#parse-media)。相对路径按预设文件的位置解析，转换成 `preset-file://` 引用。预设服务通过 [`ai/resolve-file`](/api/runtime-events#ai-resolve-file) 提供字节，读取前检查解析后的真实路径是否仍在预设目录内。

```mermaid
flowchart TD
  M[预设中的图片或音频] --> R{区块角色}
  R -->|system| A[保留说明和引用]
  A --> S[系统指令]
  R -->|system| B[按引用去重]
  B --> U[合并为一条 user 前置消息]
  R -->|user 或 assistant| E[在原位置插入文件块]
  U --> P[前置消息列表]
  E --> P
```

系统指令只包含文本。例如，`![海报](./poster.png)` 会在原位置留下 `[image: 海报 (ref: preset-file://poster.png)]`。对应的文件块放在示例对话之前。示例消息则可以直接包含文字和文件，渲染模板时只处理其中的文本块。

## 前缀复用 {#prefix}

模型提供商通常按请求前缀复用计算结果。在系统指令开头插入当前时间，后面整段未改动的文字也可能无法命中缓存。因此 `system` 会拒绝可变变量。时间、群聊发言者等值可以放进 `context`。

Agent 还会保存上一次渲染所使用的变量值。`assemblePrompt()` 在提示词版本一致时，先检查模型、提供商和预设等相关值，再尝试使用已固定的值重新渲染。只有系统文本和前置消息仍然相同，才复用原来的前缀。动态上下文仍按本次环境生成。

:::tip immutableWindow
`immutableWindow` 默认是 30 分钟。声明为稳定的变量在该窗口内发生变化时，提示词服务会记录警告。提供商究竟能保留多久的前缀缓存，取决于上游实现，可以通过[实际用量](./compaction#cache-ttl)估算。
:::

源码见[提示词服务](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/prompt/core/src/index.ts)、[预设目录](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/preset/core/src/catalog.ts)和[步骤规划](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/agent/core/src/loop/planner.ts)。
