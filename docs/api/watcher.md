# 文件监听服务 {#watcher}

:::info 参考
`@chatluna/runtime-watcher` 为插件提供本地文件监听。监听器的生命周期由 Cordis 管理。

- [文件监听服务实现](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/runtime/runtime-watcher/src/service.ts)
- [插件的生命周期](/guide/plugin/lifecycle#cleanup)
- [开发时的自动重载](/guide/develop/debugging#reloading)
:::

## ctx.chatluna.watcher.watch() {#watch}

监听一个文件或目录。文件发生变化时调用 `listener`，返回的函数可以提前取消监听。

**类型**

```ts twoslash
import type { Disposable } from 'cordis'
interface WatcherService {
// ---cut---
watch(
  path: string,
  options: WatchOptions | undefined,
  listener: (change: WatchChange) => void
): Disposable

// ---cut-start---
}
// ---cut-end---
interface WatchOptions {
  recursive?: boolean
  debounce?: number
  filter?: (path: string) => boolean
  poll?: boolean
}

interface WatchChange {
  readonly path: string
  readonly kind: 'add' | 'change' | 'unlink'
  readonly revision?: string
}
```

**示例**

假设[查词工具](/guide/extend/tools)将词典保存在实例[数据目录](/guide/develop/config#file-paths)的 `dictionary/` 下，每个分类对应一个 JSON 文件。下面的插件会在这些文件发生变化时记录文件名和操作类型。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@chatluna/runtime-watcher'
import type {} from '@cordisjs/fs'
import type {} from '@cordisjs/logger'
import { resolveDataPath } from '@chatluna/utils'

export const inject = ['chatluna:watcher', 'std:fs', 'std:logger']

export async function apply(ctx: Context) {
  const dir = resolveDataPath(ctx, undefined, 'dictionary')
  await ctx.std.fs.mkdir(dir, { recursive: true })
  ctx.chatluna.watcher.watch(
    dir,
    { filter: path => path.endsWith('.json') },
    ({ path, kind }) => ctx.std.logger.info('%s %s', kind, path)
  )
}
```

**详细信息**

- `recursive` 默认是 `false`，只监听当前目录下的文件。设为 `true` 后会递归监听子目录。
- `debounce` 默认为 `200` 毫秒。同一路径短时间内多次发生变化时，服务会等最后一次通知到达后再检查文件。
- `filter` 接收文件路径，返回 `false` 时跳过该文件。默认忽略以点开头的文件名，以及以 `.tmp`、`.swp`、`.swx` 或 `~` 结尾的文件名。自定义函数会替换默认过滤器。
- `poll` 默认为 `false`。网络挂载或容器挂载的目录无法收到文件系统通知时，可以启用轮询。

`change.path` 是绝对路径。`add`、`change` 和 `unlink` 分别表示新增、修改和删除。`revision` 用于识别文件版本，删除时会省略。大文件的版本可能根据文件大小和修改时间生成。

相同根路径、递归和轮询设置的注册会共用一个底层监听器。停用插件时，它注册的回调会自动移除。最后一个回调移除后，服务会关闭底层监听器。

## ctx.chatluna.watcher.ready() {#ready}

等待当前已挂载的监听器完成初始扫描，记录已有文件的版本。初始扫描找到的文件不会逐个触发 `add`。

```ts twoslash
interface WatcherService {
// ---cut---
ready(): Promise<void>
// ---cut-after---
}
```

## ctx.chatluna.watcher.ignore() {#ignore}

忽略一次由插件自身写入引起的通知。标记在 10 秒后失效。

```ts twoslash
interface WatcherService {
// ---cut---
ignore(path: string, content?: Uint8Array | string): void
// ---cut-after---
}
```

插件保存词典时，可以在写入前调用 `ignore(path, content)`，其中 `content` 是即将写入的完整内容。这样，即使用户紧接着又在编辑器里修改了文件，只要最终内容不同，监听器仍然会收到通知。省略 `content` 时只按路径匹配。

## fileRevisionOf() {#file-revision-of}

可以从 [`@chatluna/runtime-watcher`](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/plugins/runtime/runtime-watcher/src/service.ts#L51) 导入这个函数。它按流读取文件，返回内容的 SHA-256 十六进制摘要。读取失败时返回 `undefined`。

```ts twoslash
declare namespace Watcher {
// ---cut---
function fileRevisionOf(file: string): Promise<string | undefined>
// ---cut-after---
}
```
