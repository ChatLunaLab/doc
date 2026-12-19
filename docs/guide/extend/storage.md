# 数据存储

根据数据类型选择对应的存储服务：结构化记录使用数据库，二进制附件使用文件存储，密钥使用凭据系统，相似度检索使用向量服务。

## 数据库

在 `inject` 中声明 `model` 与 `database`，通过 `ctx.model.extend()` 注册表结构，并在 `@cordisjs/plugin-database` 上扩展 `Tables` 类型以获得完整类型检查：

```ts
import type { Context } from 'cordis'
import type {} from '@cordisjs/plugin-database'

export interface NoteRow {
  id: string
  channelId: string
  content: string
  createdAt: number
}

declare module '@cordisjs/plugin-database' {
  interface Tables {
    my_plugin_notes: NoteRow
  }
}

export const name = 'my-notes-storage'
export const inject = ['model', 'database'] as const

export function apply(ctx: Context) {
  ctx.model.extend(
    'my_plugin_notes',
    {
      id: 'string',
      channelId: 'string',
      content: 'text',
      createdAt: 'integer'
    },
    {
      primary: 'id',
      indexes: [['channelId'], ['createdAt']]
    }
  )
}
```

数据表在服务就绪后即可通过 `ctx.database.create`、`get`、`set` 与 `remove` 进行读写：

```ts
await ctx.database.create('my_plugin_notes', {
  id: crypto.randomUUID(),
  channelId: 'ch-1',
  content: 'hello',
  createdAt: Date.now()
})
const rows = await ctx.database.get('my_plugin_notes', { channelId: 'ch-1' })
```

- 表名必须带插件前缀，避免与核心表或第三方插件冲突。
- 时间戳统一存毫秒整数（`integer`），需要按列过滤或排序的条件字段务必建索引。

## 文件存储

二进制图片、音频或导出文件不要塞进数据库，也不要在数据目录随意写裸文件，统一交给 `@chatluna/storage-files`：

```ts
import type { Context } from 'cordis'
import type {} from '@chatluna/storage-files'

export const inject = ['chatluna_storage'] as const

export async function saveReport(ctx: Context, csvText: string) {
  const file = await ctx.chatluna_storage.createTempFile(Buffer.from(csvText), 'report.csv', {
    mimeType: 'text/csv',
    expireHours: 24
  })
  return file.url
}
```

`createTempFile()` 按内容 SHA 哈希自动去重，并由定时清理任务按过期时间回收。

## 向量检索

需要注册自定义向量数据库后端时，依赖 `vector` 服务并在生命周期内注册 `VectorStore`：

```ts
ctx.vector.register(myVectorStore)
```

一个进程内仅允许挂载一个向量后端，重复注册会直接抛出错误；未注册后端时调用 `ctx.vector.upsert()` 或 `search()` 也会立即报错。

## 注意事项

- API Key 与令牌在插件 `Config` 中通过 `.role('secret')` 声明，由 `@chatluna/runtime-credentials` 托管，不要另建明文表存储。
- 需要持久化按用户或会话维度的零散状态，如果已使用内置 `@chatluna/sessions` 或数据库，尽量避免在插件本地维护无上限的 JSON 缓存文件。

## 下一步

- [观测存储架构](/architecture/storage)
- [配置文件](../develop/config)
- [核心服务](/api/core-services)
