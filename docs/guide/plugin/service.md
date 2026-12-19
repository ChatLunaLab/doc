# 服务注入

通过 Cordis `Service` 向其他插件暴露共享能力，并使用 `inject` 安全声明服务依赖。

## 声明服务类型

跨包共享的服务名统一采用 `snake_case`（例如 `chatluna_providers`、`chatluna_storage`）。在包入口或服务文件中通过模块增强扩展 `cordis` 的 `Context` 接口，即可获得全局类型提示：

```ts
import { Context, Service } from 'cordis'

declare module 'cordis' {
  interface Context {
    greeter: GreeterService
  }
}

export default class GreeterService extends Service {
  static override name = 'greeter-service'
  static inject = ['database'] as const

  constructor(ctx: Context) {
    super(ctx, 'greeter')
  }

  hello(target: string) {
    return `hello, ${target}`
  }
}
```

`super(ctx, 'greeter')` 会把当前实例注册为 `ctx.greeter`。服务自身依赖的其他服务写在静态属性 `static inject` 中。

## 声明必选依赖

消费其他服务时，将服务名写入插件导出的 `inject` 数组。框架保证所有依赖服务就绪后才会执行 `apply`，此时可直接访问 `ctx.greeter`：

```ts
import type { Context } from 'cordis'

export const name = 'greeter-consumer'
export const inject = ['greeter'] as const

export function apply(ctx: Context) {
  ctx.logger.info(ctx.greeter.hello('world'))
}
```

## 可选探测模式

只有在服务确实属于可降级的可选增强（例如可选遥测、可选记忆或无数据库降级模式）时，才使用 `ctx.get('service_name')` 并显式判空：

```ts
import type { Context } from 'cordis'

export function apply(ctx: Context) {
  const telemetry = ctx.get('telemetry')
  if (telemetry) {
    // 仅在可选服务存在时执行增强逻辑
  }
}
```

如果某段子功能强依赖另一个服务但主插件不强制要求该服务，请使用 `ctx.inject(['service'], (subCtx) => ...)` 挂载条件子树，而不是在 `apply` 里轮询等待或使用 `ctx.get('service')!` 强制断言。

## 解耦跨包扩展

当底层基础包需要调用上层插件提供的实现时，不要在底层包构造鸭子类型接口或引入循环依赖，而是在底层 `Service` 上暴露由 `ctx.effect` 托管的注册钩子（例如 `ctx.schemas.engineRegistry(...)` 或 `ctx.routing.engineCheck(...)`），由上层插件启动时主动注册。

## 注意事项

- 禁止使用 `ctx.get('service')!` 非空断言、`ctx.reflect.get('service')` 或 `Reflect.get(ctx, 'service')` 绕过 `inject` 契约。
- 超过约 500 行的复杂服务应按职责拆分为普通内部类并由主 `Service` 组合，保持对外接口扁平。

## 下一步

- [生命周期](./lifecycle)
- [核心服务](/api/core-services)
- [扩展服务](/api/extension-services)
