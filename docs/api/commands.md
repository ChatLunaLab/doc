# 指令注册 {#commands}

:::info 参考
ChatLuna 使用 Koishi 的指令系统。指令声明、选项解析和回调参数的完整说明见以下文档。

- [Koishi 指令](https://koishi.chat/zh-CN/api/core/command.html)
- [Koishi 会话对象](https://koishi.chat/zh-CN/api/core/session.html)
- [编写指令](/guide/develop/commands)
- [内置指令](/manual/usage/command-reference)
:::

注册指令的插件需要声明 `inject = ['koishi']`，并引入 `koishi` 的类型声明。

## ctx.command() {#command}

按声明字符串注册指令，返回可继续配置的 `Command`。第一个单词是指令名。`<name:type>` 表示必填参数，`[name:type]` 表示可选参数。`text` 读取剩余文本，应放在末尾。

```ts twoslash
import type { Context } from 'cordis'
import type {} from 'koishi'
declare const ctx: Context
// ---cut---
ctx.command('hello [target:string]', '打个招呼')
  .alias('问好')
  .option('formal', '-f  使用正式称呼')
  .action(({ options }, target = '世界') => {
    const greeting = options?.formal ? '您好' : '你好'
    return greeting + '，' + target + '！'
  })
```

## command.alias() {#alias}

为同一条指令注册别名。上例中的 `/hello` 和 `/问好` 共用参数声明、选项及处理函数。

## command.option() {#option}

注册命名选项。第一个参数是在 `options` 中读取的键名，声明中的 `-f` 是简写。`/问好 -f 小明` 会将 `options.formal` 设为 `true`。

## command.action() {#action}

注册处理函数。第一个参数包含本次调用的 `session` 和 `options`，后续参数与声明顺序一致。返回的消息片段将作为指令回复。

```ts twoslash
import type { Context } from 'cordis'
import type {} from 'koishi'
declare const ctx: Context
// ---cut---
ctx.command('whoami').action(({ session }) => {
  if (!session) return
  return session.platform + ':' + session.userId
})
```
