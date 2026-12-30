# 编写指令 {#writing-commands}

在[第一个插件](./first-plugin)中，我们用 `ctx.command()` 注册了 `hello`。如果希望用户输入 `/问好` 也能得到同样的回答，可以为它添加一个**别名**。

```ts{2} twoslash
import type { Context } from 'cordis'
import type {} from 'koishi'
declare const config: { greeting: string }
declare const ctx: Context
// ---cut---
ctx.command('hello [target:string]', '打个招呼')
  .alias('问好')
  .action((_, target = '世界') => `${config.greeting}，${target}！`)
```

`/hello 小明` 和 `/问好 小明` 现在会调用同一个函数。别名也沿用原来指令的权限。如果这个名字只对你自己的实例有意义，也可以直接在控制台中[添加别名](/manual/usage/commands#aliases)。

## 参数 {#arguments}

我们在指令名后面写了 `[target:string]`。其中，`target` 是参数名，`string` 指定了参数的类型，方括号表示这个参数可选。换成尖括号 `<target:string>`，帮助中就会把它列为必填参数。

如果名字里有空格，可以用引号将它括起来，例如 `/hello "Ada Lovelace"`。如果你希望把指令后面的整段话都当作一个参数，可以使用 `text`。

```ts twoslash
import type { Context } from 'cordis'
import type {} from 'koishi'
declare const ctx: Context
// ---cut---
ctx.command('wordcount <content:text>', '统计字数')
  .action((_, content) => {
    if (!content) return '请在指令后输入一段文字。'
    return `共 ${Array.from(content).length} 个字符。`
  })
```

发送 `/wordcount hello world` 会得到「共 11 个字符。」中间的空格也计算在内。`text` 会读到输入的末尾，因此应当把它放在参数列表的最后。

## 选项 {#options}

指令选项只对本次调用生效。例如，可以让 `/hello` 在带有 `-f` 选项时使用「您好」。

将 `hello` 插件的 `apply` 替换为以下内容，通过 `option()` 注册这个选项。

```ts{4-6} twoslash
import type { Context } from 'cordis'
import type {} from 'koishi'
interface Config { greeting: string }
// ---cut---
export function apply(ctx: Context, config: Config) {
  ctx.command('hello [target:string]', '打个招呼')
    .alias('问好')
    .option('formal', '-f  使用正式称呼')
    .action(({ options }, target = '世界') => {
      const greeting = options?.formal ? '您好' : config.greeting
      return `${greeting}，${target}！`
    })
}
```

`formal` 是读写选项时使用的名字，`-f` 是它的简写。下面两种写法都会使 `options.formal` 的值为 `true`。

```text
/hello --formal 小明
/问好 -f 小明
```

两条指令都会回复「您好，小明！」。再次发送 `/hello 小明`，又会读到 `config.greeting` 中的问候语。

打开「插件设置」，选中 `chatluna-plugin-hello`，切换到「指令」。你可以在这里看到这个插件注册的参数、别名和选项。

![hello 指令接受一个可选的 target 参数，别名为问好，支持 -f 和 --formal](/webui/dev-commands.png)

## 访问消息上下文 {#session}

上面从 `action` 的第一个参数中取出了 `options`。同一个对象上的 `session` 还包含本次调用所对应的消息。例如，我们可以让 `/whoami` 告诉用户自己在当前平台上的账号 ID。

```ts twoslash
import type { Context } from 'cordis'
import type {} from 'koishi'
declare const ctx: Context
// ---cut---
ctx.command('whoami', '查看当前账号').action(({ session }) => {
  if (!session) return
  return `${session.platform}:${session.userId}`
})
```

把这段代码放在 `apply` 内部，和 `hello` 的注册代码并列。这里的 `session` 来自当前这条消息，每次调用都可能不同。两位群友先后发出指令时，就会各自得到自己的账号 ID。

## 指令匹配 {#commands-and-chat}

在网页聊天中发送以 `/` 开头的纯文本时，ChatLuna 会先检查当前的[响应模式](/manual/usage/rules#response-modes)是否允许指令，再查找对应的指令名或别名。匹配成功后，回复来自指令的处理函数。

这也解释了为什么以 `/` 开头的文件路径仍然可以发给模型。比如 `/usr/local/bin` 没有匹配到指令时，ChatLuna 会继续按普通消息处理。

要让模型自己决定何时调用一个函数，可以把它注册为[工具](../extend/tools)。
