# 自定义 Agent 运行时 {#agent-runtime}

[校对引擎](./engines)使用 ChatLuna 内置的 `loop` 运行时。我们提供了校对要求，至于何时请求模型、如何执行工具、什么时候继续下一步，都由 `loop` 处理。

如果你已经有一个能独立处理整轮对话的服务，可以把它接入为 **Agent 运行时**。ChatLuna 仍负责接收消息、管理会话、处理取消请求和投递回复。你的插件只需实现一轮对话的执行过程。

## 返回一条消息 {#first-reply}

我们先写一个只处理标点的运行时。给它发送一段文字，它会把半角逗号和问号换成全角标点。这个例子可以直接在本地运行。

在[开发项目](../develop/setup#实例外挂插件)的根目录中创建插件，安装消息处理函数和运行时的类型声明。

```sh
yarn chatluna new plugin punctuation --dir .
yarn workspace chatluna-plugin-punctuation add @chatluna/message@alpha
yarn workspace chatluna-plugin-punctuation add -D @chatluna/agent@alpha @chatluna/engine@alpha
```

用下面的代码替换 `external/punctuation/src/index.ts`。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/agent'
import type {} from '@chatluna/engine'
import { contentText } from '@chatluna/message'

export const name = 'punctuation'
export const inject = ['agents', 'engines']

export function apply(ctx: Context) {
  ctx.agents.runtime('punctuation', {
    capabilities: {
      model: 'self-managed',
      tools: 'none',
      prompt: 'none',
      context: 'local',
      steer: false,
      fork: 'native',
      compaction: false
    },
    async execute(turn) {
      const text = turn.input.map(message => contentText(message.content)).join('\n')
      const step = turn.step()
      step.text(text.replaceAll(',', '，').replaceAll('?', '？'))
      await step.commit()
      return { reason: 'completed' }
    }
  })

  ctx.engines.register({
    id: 'typeset',
    label: '中文排版',
    runtime: 'punctuation'
  })
}
```

在项目根目录编译插件并启动实例。

```sh
yarn tsc -p external/punctuation --emitDeclarationOnly false
yarn chatluna start --dir .
```

打开[网页聊天](/manual/usage/chat)，新建对话，点击输入框左下角的「对话」，在「引擎」中选择「中文排版」。输入 `你好,明天见?`，你会收到「你好，明天见？」。

![中文排版引擎将用户输入的逗号和问号替换为全角标点](/webui/dev-runtime-punctuation.png)

这里注册了两个名字。`typeset` 是用户可以在[场景规则](/manual/usage/rules)中选择的引擎 ID。`punctuation` 则是它使用的运行时 ID。多个引擎可以使用同一个运行时。

`turn.input` 包含本轮开始时收到的一批消息。在群聊中，[连续发送的消息](/manual/usage/groupchat#merging-messages)可能合并到同一轮，因此这里用 `map()` 逐条读取文本。

## 提交一个步骤 {#commit}

`step.text()` 会立即发出文本增量。可以调用多次，最后用 `commit()` 将本步的回复写入会话日志。例如，把上面的输出部分换成下面几行。

```ts twoslash
import type { AgentRuntimeTurn } from '@chatluna/agent'
declare const turn: AgentRuntimeTurn
declare const text: string
// ---cut---
const step = turn.step()
//    ^?
step.text('排版结果：')
step.text(text.replaceAll(',', '，').replaceAll('?', '？'))
await step.commit()
```

网页上可以分两次收到文字，历史记录里则只有一条助手消息。`commit()` 会先接纳本轮尚未写入的输入，再触发 [`agent/before-commit`](/api/agent-events#agent-before-commit)。如果需要在请求外部服务前就保存输入，可以显式调用 `await turn.admit()`。

对于已经返回 `AsyncIterable<ChatPart>` 的服务，可以把整个流交给 `await turn.reply(stream)`。它会自行创建并提交一个步骤。手动管理步骤时，如果输出途中失败，调用 `step.fail()` 结束本次输出，再将错误抛给运行时的调用方。

## 选择运行时能力 {#capabilities}

上例中，标点替换直接在本地完成。`model: 'self-managed'` 表示由运行时自行决定是否调用模型，ChatLuna 可以在还没有配置提供商时打开这个会话。`prompt: 'none'` 表示不使用预设，`tools: 'none'` 表示这个运行时不需要工具。

如果你接入的服务会自己规划步骤，但需要使用 ChatLuna 的工具，可以将 `tools` 改为 `'hybrid'`，在插件的 `inject` 中加入 `'tools'`，并引入 `@chatluna/tool` 的类型声明。在 `execute()` 中可以这样取得工具列表。

```ts twoslash
import type { AgentRuntimeTurn } from '@chatluna/agent'
import type {} from '@chatluna/tool'
declare const turn: AgentRuntimeTurn
// ---cut---
const tools = turn.ctx.tools.forAgent(turn.agent, turn.signal)
const names = tools.list().map(tool => tool.name)
```

收到服务返回的工具调用时，用 `tools.execute({ name, args, callId })` 执行它。ChatLuna 会带上本轮的发起人和路由，按[工具权限](./tool-permissions)检查请求。要在聊天窗口显示调用进度，使用 [`step.toolUpdate()`](/api/agent-runtime#tool-updates)。

还可以在引擎上进一步限制能力。比如，对只允许在原会话内使用的排版引擎，在 `ctx.engines.register()` 的参数里加上 `capabilities: { fork: 'unsupported' }` 即可。引擎只能收窄运行时声明的能力。各字段的取值见 [RuntimeCapabilities](/api/agent-runtime#capabilities)。

## 处理后续消息 {#steering}

排版工具一次处理一批文字，因此我们将 `steer` 设为了 `false`。即使用户选择了「总是合并」，运行中到达的新呼叫也会排到下一轮。

如果外部服务能在生成过程中接收补充说明，可以将 `steer` 设为 `true`，并在 `execute()` 中通过 `turn.onSteer()` 注册监听器。假设 `connection` 是为本会话打开的连接，它提供了追加输入的 `append()` 方法。

```ts twoslash
import type { AgentRuntimeTurn } from '@chatluna/agent'
import { contentText } from '@chatluna/message'
declare const turn: AgentRuntimeTurn
declare const connection: {
  append(lines: string[], options: { signal: AbortSignal }): Promise<void>
}
// ---cut---
turn.onSteer(async messages => {
  const lines = messages.map(message => contentText(message.content))
  await connection.append(lines, { signal: turn.signal })
})
```

监听器只在这一轮内有效。把 `turn.signal` 也传给发起生成的请求，这样用户点击「停止」时，外部服务就能及时取消工作。

## 保存远端会话 ID {#remote-session}

有些服务会保存整段对话。接入这样的服务时，可以声明 `context: 'remote-stateful'`，并把服务返回的会话 ID 记录在当前日志上。

```ts twoslash
import type { AgentRuntimeTurn } from '@chatluna/agent'
declare const turn: AgentRuntimeTurn
declare const connection: {
  createSession(options: { signal: AbortSignal }): Promise<{ id: string }>
}
// ---cut---
const id = turn.session.getLocal<string>('typeset:remote-id')
if (!id) {
  const remote = await connection.createSession({ signal: turn.signal })
  await turn.session.setLocal('typeset:remote-id', remote.id)
}
```

重新打开这段对话时，插件还可以读到原来的 ID。用户[分叉对话](/manual/usage/chat#fork-a-conversation)后，新日志会共享分叉点之前的消息，却有自己独立的局部数据。

如果希望分叉后从一个新的远端会话开始，声明 `fork: 'reset-remote'` 即可。如果远端也能复制会话，可以实现 [`fork()`](/api/agent-runtime#fork)，在创建分支时就将新的远端 ID 写入子日志。
