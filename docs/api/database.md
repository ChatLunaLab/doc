# 数据库服务 {#database}

:::info 参考
ChatLuna 使用 `@cordisjs/database` 提供的数据库服务。数据模型、查询表达式和常用读写方法可参考 Koishi 的数据库文档。

- [Koishi 数据模型](https://koishi.chat/zh-CN/api/database/model.html)
- [Koishi 数据库操作](https://koishi.chat/zh-CN/api/database/database.html)
- [Koishi 查询表达式](https://koishi.chat/zh-CN/api/database/query.html)
- [数据存储](/guide/extend/storage)
:::

`ctx.model` 管理表结构，`ctx.database` 通过当前数据库驱动执行读写操作。使用这两个服务时声明 `inject = ['model', 'database']`。

## ctx.model.extend() {#extend}

声明表名、字段和主键。通过模块增强声明 `Tables` 后，查询条件和返回值可以根据表名推导。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@cordisjs/database'

declare module '@cordisjs/database' {
  interface Tables {
    dictionary: { word: string, meaning: string }
  }
}

export const inject = ['model', 'database']

export function apply(ctx: Context) {
  ctx.model.extend('dictionary', {
    word: 'string',
    meaning: 'text'
  }, { primary: 'word' })
}
```

## ctx.database.get() {#get}

按条件查询记录，返回数组。即使条件使用主键，也要处理空数组。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@cordisjs/database'

declare module '@cordisjs/database' {
  interface Tables {
    dictionary: { word: string, meaning: string }
  }
}
declare const ctx: Context
// ---cut---
const [entry] = await ctx.database.get('dictionary', { word: '朔' })
console.log(entry?.meaning)
```

## ctx.database.upsert() {#upsert}

批量写入记录。默认按主键匹配已有行，命中时更新字段，未命中时插入。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@cordisjs/database'

declare module '@cordisjs/database' {
  interface Tables {
    dictionary: { word: string, meaning: string }
  }
}
declare const ctx: Context
// ---cut---
await ctx.database.upsert('dictionary', [
  { word: '朔', meaning: '月球和太阳的地心视黄经相同的时刻。' }
])
```

## ctx.database.remove() {#remove}

删除满足条件的记录。空条件会匹配整张表。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@cordisjs/database'

declare module '@cordisjs/database' {
  interface Tables {
    dictionary: { word: string, meaning: string }
  }
}
declare const ctx: Context
// ---cut---
await ctx.database.remove('dictionary', { word: '朔' })
```
