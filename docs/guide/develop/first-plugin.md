# 第一个插件

从创建插件骨架开始，编写一个注册指令并正确管理定时资源的最小可用插件。

## 创建骨架

在实例目录执行脚手架命令，生成 `external/hello/` 目录并自动登记到 `chatluna.yml`：

```sh
chatluna new plugin hello
```

生成的目录包含 `package.json`、`tsconfig.json`、`README.md` 与 `src/index.ts`。

## 编写插件代码

编辑 `external/hello/src/index.ts`。插件必须显式声明依赖的服务（例如指令系统来自 `koishi`），并在 `ctx.effect()` 中托管需要释放的外部资源：

```ts
import type { Context } from 'cordis'
import type {} from 'koishi'
import { Schema } from '@chatluna/schema'

export const name = 'hello'

export const inject = ['koishi'] as const

export interface Config {
  greeting: string
}

export const Config: Schema<Config> = Schema.object({
  greeting: Schema.string().default('你好，我是你的第一个插件').description('回复文本')
})

export function apply(ctx: Context, config: Config) {
  ctx.command('chatluna.hello', '打个招呼').action(() => config.greeting)

  ctx.effect(() => {
    const timer = setInterval(() => {
      ctx.logger.debug('heartbeat')
    }, 30_000)
    return () => clearInterval(timer)
  })
}
```

## 运行验证

1. 在实例根目录启动开发模式：

```sh
chatluna dev
```

2. 打开控制台「插件」页面，确认 `hello` 已处于加载状态。
3. 在聊天窗口或 WebUI 对话中发送 `/chatluna.hello`（若未配置全局指令前缀，直接发送 `chatluna.hello`）。
4. 修改 `greeting` 默认值并保存 `src/index.ts`，观察控制台日志中出现热重载提示，再次发送指令确认返回已更新。

## 类形式入口

当插件同时对外提供服务实例时，通常把服务类与插件入口合并或从 `src/service.ts` 导出：

```ts
import { type Context, Service } from 'cordis'

export default class HelloService extends Service {
  static override name = 'hello'
  static inject = ['koishi'] as const

  constructor(ctx: Context) {
    super(ctx, 'hello')
  }

  greet() {
    return 'hello'
  }
}
```

## 注意事项

- `ctx.command` 与 `ctx.on` 返回的注册项会自动绑定到当前 Fiber，插件卸载时自动注销；只有原生 `setInterval`、Socket 或文件句柄等外部资源需要手动包进 `ctx.effect()`。
- 避免在模块顶层声明可变的全局 `let` 变量或直接执行初始化代码，热重载只会销毁并重建 Fiber 内的状态。

## 下一步

- [生命周期](../plugin/lifecycle)
- [服务注入](../plugin/service)
- [发布插件](./publish)
