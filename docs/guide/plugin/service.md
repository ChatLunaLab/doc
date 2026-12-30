# 服务注入 {#service-injection}

**服务** (Service) 是由插件提供、通过上下文访问的对象。一个插件可以声明对其他插件所提供服务的依赖，Cordis 会根据服务的可用状态启动或停用它。

例如，`/hello` 指令和入群通知可以使用同一个问候服务。修改服务的配置后，两个插件就能使用相同的问候语。

## 使用服务 {#using-a-service}

[第一个插件](../develop/first-plugin)通过 `inject` 声明对 `koishi` 服务的依赖，以便在 `apply` 中使用 `ctx.command()`。

```ts{5} twoslash
import type { Context } from 'cordis'
import type {} from 'koishi'

export const name = 'hello'
export const inject = ['koishi']

export function apply(ctx: Context) {
  ctx.command('hello', '打个招呼').action(() => '你好，世界！')
}
```

在控制台的「插件设置」中选中 `chatluna-plugin-hello`，打开「服务」。这里会列出当前实例声明的依赖及其状态。

![hello 插件的必选服务 koishi 已经就绪](/webui/dev-services.png)

你可以把提供服务的插件写在消费者之后。Cordis 会在服务就绪后加载消费者。服务被移除时，依赖它的插件会先清理自己的注册。服务恢复后，这些插件可以再次运行。

### 服务名 {#service-names}

同一个插件可以同时使用多项服务。比如，我们想在启动时把已加载的预设数量写入日志。

```ts{5,8-9} twoslash
import type { Context } from 'cordis'
import type {} from '@cordisjs/logger'
import type {} from '@chatluna/preset'

export const inject = ['std:logger', 'chatluna:presets']

export function apply(ctx: Context) {
  const count = ctx.chatluna.presets.list().length
  ctx.std.logger.info('loaded %d presets', count)
}
```

`inject` 中的 `chatluna:presets` 是预设服务的**完整名称**。冒号前面的 `chatluna` 是命名空间，后面的 `presets` 是其中的一个成员。访问服务时，把这两部分写成 `ctx.chatluna.presets` 即可。同样，Cordis 提供的 `std:logger` 对应 `ctx.std.logger`。

有些服务直接注册在上下文上。例如，使用工具服务时，在 `inject` 中写 `'tools'`，在代码中写 `ctx.tools`。各项服务的名称和类型声明所在的包可以在[服务索引](/api/core-services)中查到。

## 提供服务 {#providing-a-service}

我们希望在其他插件里这样调用问候功能。

```ts twoslash
import type { Context } from 'cordis'
import type {} from 'chatluna/namespace'
interface Greeter { greet(target: string): string }
declare module 'cordis' {
  interface Context {
    'chatluna:greeter': Greeter
  }
}
declare const ctx: Context
// ---cut---
ctx.chatluna.greeter.greet('小明') // '你好，小明！'
```

要让这个例子工作，需要让 TypeScript 知道 `ctx.chatluna.greeter` 的类型，还要在运行时把服务提供给 Cordis。在 `external/hello/src/` 中新建 `service.ts`。

```ts{3,5-9,13} twoslash [src/service.ts]
import { Service, type Context } from 'cordis'

export type {} from 'chatluna/namespace'

declare module 'cordis' {
  interface Context {
    'chatluna:greeter': Greeter
  }
}

export default class Greeter extends Service {
  constructor(ctx: Context) {
    super(ctx, 'chatluna:greeter')
  }

  greet(target: string) {
    return `你好，${target}！`
  }
}
```

`declare module 'cordis'` 使用了 TypeScript 的[模块增强](https://www.typescriptlang.org/docs/handbook/declaration-merging.html#module-augmentation)。它为已有的 `Context` 接口补上了 `chatluna:greeter` 属性。`chatluna/namespace` 将带有 `chatluna:` 前缀的属性映射到 `ctx.chatluna`，因此编辑器可以补全 `ctx.chatluna.greeter.greet()`。

实际注册服务的是构造函数中的 `super(ctx, 'chatluna:greeter')`。这里的名字和 `Context` 中的属性名、消费者在 `inject` 中填写的名字需要一致。

:::tip
创建插件时加上 `--service`，脚手架会生成 `src/service.ts`，在入口调用 `ctx.use()` 加载它，并在 `package.json` 中声明所提供的服务。例如，`chatluna new plugin word-list --service` 生成的服务名是 `chatluna:word_list`。
:::

## 在服务可用时注册指令 {#conditional-injection}

先让服务和指令共用同一个入口。把 `hello` 的入口换成下面的代码，重新编译并启动实例。

```ts{8-12} twoslash [src/index.ts]
// @filename: service.ts
import { Service, type Context } from 'cordis'

export type {} from 'chatluna/namespace'

declare module 'cordis' {
  interface Context {
    'chatluna:greeter': Greeter
  }
}

export default class Greeter extends Service {
  constructor(ctx: Context) {
    super(ctx, 'chatluna:greeter')
  }

  greet(target: string) {
    return `你好，${target}！`
  }
}
// @filename: index.ts
// ---cut---
import type { Context } from 'cordis'
import type {} from 'koishi'
import Greeter from './service.js'

export const name = 'hello'

export function apply(ctx: Context) {
  ctx.use(Greeter)
  ctx.inject(['koishi', 'chatluna:greeter'], (sub) => {
    sub.command('hello [target:string]', '打个招呼')
      .action((_, target = '世界') => sub.chatluna.greeter.greet(target))
  })
}
```

发送 `/hello 小明`，你会收到「你好，小明！」。这里的 `ctx.use(Greeter)` 挂载服务，而 `ctx.inject()` 会在 `koishi` 和 `chatluna:greeter` 都可用时挂载一个[子插件](./lifecycle#child-plugins)。

注意我们用 **`sub.command()`** 注册指令。这样，即使只有问候服务被卸载，指令也能跟着子插件一起移除。如果写成 `ctx.command()`，这条指令就属于外层插件了。

### 整个插件都需要这个服务 {#required-dependencies}

如果另一个插件的全部功能都依赖 `chatluna:greeter`，可以直接在入口导出 `inject`。下面的 `welcome.ts` 和 `service.ts` 放在同一目录，供父插件用 `ctx.use()` 加载。

```ts twoslash [src/welcome.ts]
// @filename: service.ts
import { Service, type Context } from 'cordis'

export type {} from 'chatluna/namespace'

declare module 'cordis' {
  interface Context {
    'chatluna:greeter': Greeter
  }
}

export default class Greeter extends Service {
  constructor(ctx: Context) {
    super(ctx, 'chatluna:greeter')
  }

  greet(target: string) {
    return `你好，${target}！`
  }
}
// @filename: index.ts
// ---cut---
import type { Context } from 'cordis'
import type {} from 'koishi'
import type {} from './service.js'

export const name = 'welcome'
export const inject = ['koishi', 'chatluna:greeter']

export function apply(ctx: Context) {
  ctx.command('welcome').action(() => ctx.chatluna.greeter.greet('新朋友'))
}
```

`import type {}` 只引入类型声明。把服务拆成独立的包后，改为从那个包引入声明，并确保提供服务的插件也加载到了实例中。完整示例见[跨插件依赖](../develop/dependencies)。

### 只在调用时使用服务 {#optional-services}

还有一种情况，即使问候服务暂时不可用，我们仍然希望 `/welcome` 能回复一句固定的欢迎语。这时可以把 `chatluna:greeter` 从必选依赖中移除，在处理指令时通过 `ctx.get()` 获取它。

```ts{1,5-6} twoslash
import type {} from 'koishi'
import type { Context } from 'cordis'
import type {} from 'chatluna/namespace'
interface Greeter { greet(target: string): string }
declare module 'cordis' {
  interface Context {
    'chatluna:greeter': Greeter
  }
}
// ---cut---
export const inject = ['koishi']

export function apply(ctx: Context) {
  ctx.command('welcome').action(() => {
    const greeter = ctx.get('chatluna:greeter')
//        ^?
    return greeter ? greeter.greet('新朋友') : '欢迎加入！'
  })
}
```

在指令回调中调用 `ctx.get()`，每次都能取得当前可用的服务。如果只在 `apply` 中读取一次，之后启用的服务就不会生效。

## 同名服务 {#isolation}

如果同一个实例里有两套独立的问候配置，可以把相应的插件分到两个组里，为每一组设置 `chatluna:greeter` 的[服务隔离域](/manual/usage/plugin-settings#groups)。每组中的消费者仍然写 `ctx.chatluna.greeter`，访问的是自己所在域中的服务。
