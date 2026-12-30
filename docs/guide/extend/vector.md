# 向量检索 {#vector-search}

知道词语的准确写法时，直接按[主键查询](./storage#queries)就能取到释义。如果读者只记得「月亮看起来最圆的时候」，我们希望它能找到「望」。这时可以比较提问和各条释义在向量空间中的距离。

## 写入和查询 {#search}

先启用 `@chatluna/vector` 和一个向量后端，例如 `@chatluna/vector-luna`。下面用两组手写的二维向量来观察检索结果。

```ts twoslash [src/example.ts]
import type { Context } from 'cordis'
import type {} from '@chatluna/vector'

export async function nearest(ctx: Context) {
  const ns = 'club-dictionary-demo'
  await ctx.chatluna.vector.upsert(ns, [
    { id: 'new', embedding: [1, 0], payload: '朔' },
    { id: 'full', embedding: [0, 1], payload: '望' }
  ])
  return ctx.chatluna.vector.search(ns, [0.1, 0.9], { topK: 1 })
}
```

在声明了 `inject = ['chatluna:vector']` 的插件中调用 `nearest(ctx)`。查询向量更接近 `[0, 1]`，所以第一条结果的 `id` 是 `full`，`payload` 是「望」。`score` 的含义由后端决定。例如，使用 `vector-luna` 的默认距离度量时，这条结果的分数约为 `0.0061`，距离越小，两个向量越接近。

实际使用时，用同一个嵌入模型分别处理词条和问题，再将得到的向量传给 `upsert()` 和 `search()`。向量服务接收的是已经计算好的数字。换用另一种嵌入模型后，即使维度相同，原来的向量也可能无法与新向量比较。可以在新的命名空间里重新建立索引。

## 过滤结果 {#filters}

给 `search()` 传入 `filter`，可以排除某些候选项。

```ts twoslash
import type {} from '@chatluna/vector'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const hits = await ctx.chatluna.vector.search('club-dictionary-demo', [0.1, 0.9], {
  topK: 1,
  filter: payload => payload !== '望'
})
```

现在返回的是「朔」。注意，`topK` 限制的是**过滤后**的结果数量。如果先取最相似的一条再过滤，这个例子就会得到空数组。

## 全文检索 {#fulltext}

读者如果记得释义里有「满月」这个词，就可以直接搜索原文。我们给每个词条加上 `text`，再用 `upsertHybrid()` 同时写入文本和向量。

```ts twoslash
import type {} from '@chatluna/vector'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const ns = 'club-dictionary'
await ctx.chatluna.vector.upsertHybrid(ns, [
  { id: 'new', embedding: [1, 0], text: '朔，又称新月。', payload: { topic: '月相', word: '朔' } },
  { id: 'full', embedding: [0, 1], text: '望，又称满月。', payload: { topic: '月相', word: '望' } }
])
```

`searchFulltext()` 接受一段查询文本。刚才我们还把 `payload` 改成了对象，这样就可以直接按字段筛选了。

```ts twoslash
import type {} from '@chatluna/vector'
import type { Context } from 'cordis'
const ns = 'club-dictionary-demo'
declare const ctx: Context
// ---cut---
const matches = await ctx.chatluna.vector.searchFulltext(ns, '满月', {
//    ^?
  filter: { topic: '月相' }
})
console.log(matches[0]?.id) // 'full'
```

这里有两处查询条件。`'满月'` 用来匹配词条的 `text`，而 `topic` 用来限定词条的范围。对于这样的[结构化过滤条件](/api/vector#filter)，`vector-luna` 可以在索引中直接筛选候选项。

如果只需要全文检索，省略 `embedding`，改用 `upsertFulltext()` 写入即可。

## 混合检索 {#hybrid}

有了这两份索引，我们也可以在一次查询中同时使用关键词和向量。

```ts twoslash
import type {} from '@chatluna/vector'
import type { Context } from 'cordis'
const ns = 'club-dictionary-demo'
declare const ctx: Context
// ---cut---
const results = await ctx.chatluna.vector.hybridSearch(ns, {
  query: '满月',
  embedding: [0.1, 0.9],
  filter: { topic: '月相' },
  fusion: 'rrf',
  topK: 1
})
console.log(results[0]?.id) // 'full'
```

向量检索按距离排序，全文检索按文本相关性排序。`fusion: 'rrf'` 根据词条在两份结果中的名次计算综合得分。这样，两个分数即使含义不同，也能用来排出一个顺序。

这里使用的是手写的示例向量。在插件中，可以把同一段查询文本交给 [`ctx.chatluna.embed()`](/api/chatluna#embed)，将返回的第一个向量作为 `embedding` 传入。

## 更新索引 {#updating}

再次写入同一个 `ns` 和 `id` 会更新原来的向量。删除某个词条时，调用 `ctx.chatluna.vector.remove(ns, [id])` 移除对应的索引。`clear(ns)` 则会清空这个命名空间中的全部记录。

## 提供自己的后端 {#backends}

后端实现 `VectorStore` 接口，声明名称 `name`，并提供 `upsert`、`search`、`remove`、`clear` 和 `dispose`。全文和混合检索是可选能力。下面的函数把已经创建好的后端交给当前插件管理。

```ts twoslash
import type { Context } from 'cordis'
import type { VectorStore } from '@chatluna/vector'

function register(ctx: Context, store: VectorStore) {
  ctx.chatluna.vector.register(store)
  return async () => {
    ctx.chatluna.vector.unregister(store)
    await store.dispose()
  }
}
```

把这个函数的返回值作为 `apply` 的返回值，Cordis 就会在[卸载插件](../plugin/lifecycle#cleanup)时执行清理。一个向量服务只能同时注册一个后端。`chatluna:vector` 服务已经就绪、后端仍在加载时，可以通过 `ctx.chatluna.vector.backend` 查看当前注册情况。要查看每个命名空间内的条目数和索引状态，请参阅 [`ctx.chatluna.vector.stats()`](/api/vector#stats)。
