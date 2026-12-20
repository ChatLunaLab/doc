# 客户端插槽 {#slots}

:::info 参考
`ctx.slots` 由 `@chatluna/ui-client/client` 提供。关于控制台页面的扩展方式，请参阅以下章节。

- [扩展插槽](/guide/extend/slots)
- [自定义会话表单](/guide/extend/routing-webui)
:::

以下方法在客户端入口中调用，`ctx` 是浏览器端的插件上下文。

## ctx.slots.route() {#route}

注册独立页面。`path` 指定访问路径，`group` 指定侧边栏分组，`order` 决定组内顺序。`page` 在打开页面时异步加载组件。

```ts
ctx.slots.route({
  path: '/observatory',
  title: () => t('title'),
  group: 'capabilities',
  order: 40,
  page: async () => (await import('./page')).ObservatoryPage
})
```

## ctx.slots.widget() {#widget}

注册仪表盘小组件。`sizes` 列出支持的尺寸。`optional: true` 允许用户在仪表盘编辑器中自行添加，`link` 指定点击标题时打开的页面。

```ts
ctx.slots.widget({
  id: 'observatory.status',
  title: () => t('title'),
  sizes: ['sm', 'md'],
  optional: true,
  link: '/observatory',
  page: async () => (await import('./widget')).StatusWidget
})
```

## ctx.slots.register() {#register}

向指定插槽注册组件。第一个参数决定后续元数据和组件参数的类型。完整映射由 `SlotMap` 声明。

```ts
import { lazySlot } from '@chatluna/ui-client/client'

ctx.slots.register(
  'plugin.config',
  { id: 'observatory.status', plugin: 'chatluna-plugin-observatory', order: -1 },
  lazySlot(async () => (await import('./widget')).StatusWidget)
)
```

- `plugin.config` 在插件配置表单中添加组件。
- `plugin.tab` 在插件详情页添加标签页，组件通过 `entryId` 区分不同实例。
- `routing.tab` 按 ID 匹配命名空间或标签页。匹配已有命名空间时替换默认表单，使用新 ID 和 `label` 可以增加标签页。
