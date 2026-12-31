# 跨插件依赖 {#plugin-dependencies}

在[服务注入](../plugin/service#conditional-injection)一节中，问候服务和使用它的指令都在同一个插件里。把问候服务单独发布后，其他插件也能通过 `ctx.chatluna.greeter` 使用它。

下面我们来创建两个插件。`greeter` 提供问候服务，`welcome` 使用这个服务注册一条 `/welcome` 指令。

```sh
yarn chatluna new plugin greeter --dir .
yarn chatluna new plugin welcome --dir .
```

如果你试过前面的例子，请先将 `hello` 恢复为[只注册指令的版本](./first-plugin#adding-configuration)，以免同一个实例注册两次 `chatluna:greeter` 服务。

## 导出服务 {#exporting-a-service}

把问候服务移到 `greeter` 的入口文件中。Cordis 可以直接加载一个导出服务类的插件。

```ts twoslash [external/greeter/src/index.ts]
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
    return '你好，' + target + '！'
  }
}
```

在 `external/greeter/package.json` 中，把 `version` 改为 `0.1.0`，并在已有的 `cordis` 字段中声明这个插件提供的服务。

```json{9} [external/greeter/package.json]
{
  "version": "0.1.0",
  "peerDependencies": {
    "chatluna": "^2.0.0-alpha.4",
    "cordis": "^4.0.0-rc.16"
  },
  "cordis": {
    "description": { "zh": "提供问候服务。" },
    "service": { "implements": ["chatluna:greeter"] }
  }
}
```

这里的 `chatluna:greeter` 和传给 `super()` 的服务名相同。插件市场通过这份声明查找提供问候服务的插件。

## 从另一个包引入类型 {#importing-types}

接下来，在 `welcome` 中使用问候服务。

```ts{3,6} twoslash [external/welcome/src/index.ts]
// @filename: node_modules/chatluna-plugin-greeter/index.ts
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
    return '你好，' + target + '！'
  }
}
// @filename: index.ts
// ---cut---
import type { Context } from 'cordis'
import type {} from 'koishi'
import type {} from 'chatluna-plugin-greeter'

export const name = 'welcome'
export const inject = ['koishi', 'chatluna:greeter']

export function apply(ctx: Context) {
  ctx.command('welcome', '欢迎新成员')
    .action(() => ctx.chatluna.greeter.greet('新朋友'))
}
```

第三行的 `import type {}` 会让 TypeScript 读到 `greeter` 对 `Context` 的扩展。编译后这一行会被移除。运行时，Cordis 会等到 `inject` 中的两个服务都可用后再调用 `apply`。

### 声明包依赖 {#package-dependencies}

在 `external/welcome/package.json` 中，保留脚手架生成的 `chatluna` 和 `cordis` 版本范围，再加上对 `chatluna-plugin-greeter` 的依赖。

```json{5,9,14} [external/welcome/package.json]
{
  "peerDependencies": {
    "chatluna": "^2.0.0-alpha.4",
    "cordis": "^4.0.0-rc.16",
    "chatluna-plugin-greeter": "^0.1.0"
  },
  "devDependencies": {
    "cordis": "^4.0.0-rc.16",
    "chatluna-plugin-greeter": "workspace:*",
    "koishi": "npm:@koishijs/core@4.18.11",
    "typescript": "*"
  },
  "cordis": {
    "service": { "required": ["koishi", "chatluna:greeter"] }
  }
}
```

`chatluna-plugin-greeter` 在这里出现了两次。开发时，Yarn 会根据 `devDependencies` 中的 `workspace:*` 链接本地的 `external/greeter/`，这样我们就能在发布前使用它的类型声明。发布后，`peerDependencies` 告诉使用者，这个版本的 `welcome` 可以和哪些版本的 `greeter` 一起使用。

注意最后的 `service.required`。这里填写的是运行时的**服务名**。两个插件作为同一个[插件包](./bundles#service-dependencies)的成员安装时，市场会用它来查找提供服务的成员。

## 试用指令 {#trying-the-command}

先编译 `greeter`，这样编译 `welcome` 时就能找到 `lib/index.d.ts` 了。

```sh
yarn install
yarn tsc -p external/greeter --emitDeclarationOnly false
yarn tsc -p external/welcome --emitDeclarationOnly false
yarn chatluna start --dir .
```

发送 `/welcome`，你会收到「你好，新朋友！」。在控制台中停用 `greeter` 后，`welcome` 会等待服务重新就绪。再次启用 `greeter`，这条指令就又可以使用了。
