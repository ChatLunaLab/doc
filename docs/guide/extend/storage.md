# 数据存储 {#data-storage}

[查词工具](./tools)里的两条释义保存在一个 `Map` 中。只要重新加载插件，词典就会回到最初的样子。现在我们要让社团成员自己补充词条，把修改过的内容保存到数据库中。

## 定义一张表 {#defining-a-table}

一个词有草稿和已发布两个版本。例如，编辑修改了草稿中的「朔」，读者仍然应该查到已经发布的释义。我们用 `edition` 和 `word` 一起确定一条记录。

```ts twoslash [src/index.ts]
import type { Context } from 'cordis'
import type {} from '@cordisjs/database'

interface Entry {
  edition: string
  word: string
  meaning: string
  updatedAt: number
}

declare module '@cordisjs/database' {
  interface Tables {
    club_dictionary: Entry
  }
}

export const inject = ['model', 'database']

export function apply(ctx: Context) {
  ctx.model.extend('club_dictionary', {
    edition: 'string',
    word: 'string',
    meaning: 'text',
    updatedAt: 'integer'
  }, {
    primary: ['edition', 'word'],
    indexes: [['updatedAt']]
  })
}
```

和[服务注入](../plugin/service)里的 `Context` 一样，`Tables` 通过模块增强获得表名和行类型。`ctx.model.extend()` 则在运行时声明字段、主键和索引。这里的 `model` 是数据库的模型服务。

## 写入词条 {#upsert}

把下面的函数放在 `apply` 中，就可以在[修改词条的工具](./tool-permissions#permission-target)里调用它。工具也在这个插件中注册时，记得把 `tools` 加入 `inject`。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@cordisjs/database'

interface Entry {
  edition: string
  word: string
  meaning: string
  updatedAt: number
}

declare module '@cordisjs/database' {
  interface Tables {
    club_dictionary: Entry
  }
}
declare const ctx: Context
// ---cut---
async function saveEntry(edition: string, word: string, meaning: string) {
  await ctx.database.upsert('club_dictionary', [
    { edition, word, meaning, updatedAt: Date.now() }
  ])
}
```

第一次调用 `saveEntry('draft', '朔', '新月')` 时，数据库会创建一行记录。再用相同的版本和词语调用一次，就会更新已有记录。把 `draft` 换成 `published` 则会写入另一行。这也是上面使用复合主键的原因。

`upsert()` 适合这种允许覆盖的写入。如果同名词条的出现应该被视为错误，使用 `create()` 更合适。

## 查询 {#queries}

普通读者只能查到已经发布的词条。因此，查词工具可以把版本固定下来。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@cordisjs/database'

interface Entry {
  edition: string
  word: string
  meaning: string
  updatedAt: number
}

declare module '@cordisjs/database' {
  interface Tables {
    club_dictionary: Entry
  }
}
declare const ctx: Context
// ---cut---
async function lookup(word: string) {
  const [entry] = await ctx.database.get('club_dictionary', {
    edition: 'published', word
  })
  return { word, meaning: entry?.meaning ?? null }
}
```

`get()` 返回数组。即使主键保证最多只有一条匹配记录，也可能查不到。这里沿用了词典原来的返回格式，模型仍然能通过 `meaning` 判断有没有收录。

如果想在控制台中列出最近修改的十条草稿，可以使用查询构造器。

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@cordisjs/database'

interface Entry {
  edition: string
  word: string
  meaning: string
  updatedAt: number
}

declare module '@cordisjs/database' {
  interface Tables {
    club_dictionary: Entry
  }
}
declare const ctx: Context
// ---cut---
const recent = await ctx.database
//    ^?
  .select('club_dictionary', { edition: 'draft' })
  .orderBy('updatedAt', 'desc')
  .limit(10)
  .execute()
```

在「数据 → [数据管理](/manual/usage/database)」中搜索 `club_dictionary`，就能看到两种版本各自保存的记录。

## 删除 {#removing}

```ts twoslash
import type { Context } from 'cordis'
import type {} from '@cordisjs/database'

interface Entry {
  edition: string
  word: string
  meaning: string
  updatedAt: number
}

declare module '@cordisjs/database' {
  interface Tables {
    club_dictionary: Entry
  }
}
declare const ctx: Context
// ---cut---
await ctx.database.remove('club_dictionary', { edition: 'draft', word: '朔' })
```

这里仍然要写上版本。只按 `word` 删除会同时移除已发布的释义。如果词典还要按群独立保存，请把群的标识也纳入主键和每一次查询条件。
