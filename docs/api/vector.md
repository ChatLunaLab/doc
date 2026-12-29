# 向量检索 {#vector}

:::info 参考
`ctx.vector` 由 [`@chatluna/vector`](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/storage/vector/src/service.ts) 提供。

- [向量检索](/guide/extend/vector)
- [检索类型定义](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/storage/vector/src/types.ts)
- [Luna 向量后端](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/plugins/storage/vector-luna/src/store.ts)
:::

向量服务按命名空间隔离索引。每个进程使用一个向量后端。`ctx.vector.backend` 返回当前的 `VectorStore`。未注册后端时该属性为 `undefined`，读写操作会抛出错误。

`@chatluna/vector-luna` 支持以下所有接口。其他后端可只实现向量的写入、检索和删除。调用后端未实现的可选接口时，服务会抛出错误。`count()` 和 `stats()` 可以相互替代。

## ctx.vector.register() {#register}

注册后端。已有其他后端时注册失败。卸载时向 `unregister()` 传入注册时的同一个对象。

**类型**

```ts
register(store: VectorStore): void
unregister(store: VectorStore): void
```

**示例**

```ts
ctx.effect(() => {
  ctx.vector.register(store)
  return () => ctx.vector.unregister(store)
})
```

## ctx.vector.upsert() {#upsert}

在命名空间中按 ID 新增或更新向量。每一项包含 `id`、`embedding` 和可选的 JSON 数据 `payload`。

**类型**

```ts
upsert(ns: string, items: readonly VectorItem[]): Promise<void>
```

## ctx.vector.search() {#search}

返回按相似度排序的 `{ id, score, payload }`。`vector-luna` 使用余弦距离，`score` 越小表示越接近。

**类型**

```ts
search(
  ns: string,
  embedding: readonly number[],
  options?: VectorSearchOptions
): Promise<readonly VectorHit[]>

interface VectorSearchOptions {
  topK?: number
  offset?: number
  exact?: boolean
  filter?: VectorFilter | VectorFilterFn
}
```

先按 `filter` 筛选，跳过前 `offset` 个匹配项，最多返回 `topK` 个结果。`exact: true` 请求精确检索。

**示例**

```ts
await ctx.vector.upsert('topics', [{ id: 'moon', embedding: [1, 0] }])
const hits = await ctx.vector.search('topics', [0.9, 0.1], { topK: 1 })
```

### 过滤条件 {#filter}

`filter` 可以是接收 `payload` 的判断函数，也可以是描述字段条件的对象。对象中的多个字段须同时满足，嵌套字段可以用 `.` 分隔。

```ts
const filter = {
  'meta.topic': '月相',
  year: { $gte: 2025 },
  tags: { $contains: '观测' }
}
```

- `$eq`、`$ne` 判断相等或不等，`$in`、`$nin` 检查值是否在给定列表中。
- `$gt`、`$gte`、`$lt`、`$lte` 比较数字或字符串，`$exists` 检查字段是否存在。
- `$contains`、`$containsAny`、`$containsAll` 检查数组是否包含某个值、任一给定值或全部给定值。
- `$and`、`$or` 接受条件数组。`$not` 可用于整个条件或单个字段。

后端可直接处理结构化条件，也可从 `@chatluna/vector` 导入 `compileVectorFilter(filter)`，将其编译为判断函数。

## ctx.vector.upsertFulltext() {#fulltext}

按 ID 写入全文索引。`searchFulltext()` 用查询文本检索已写入的条目。

**类型**

```ts
upsertFulltext(ns: string, items: readonly FulltextItem[]): Promise<void>
searchFulltext(
  ns: string,
  query: string,
  options?: FulltextSearchOptions
): Promise<readonly FulltextHit[]>

interface FulltextItem {
  id: string
  fields?: Record<string, string>
  text?: string
  tokens?: Record<string, readonly string[]>
  payload?: JsonValue
}
```

简单文档可以直接写入 `text`。若希望标题中的匹配有更高的权重，分别写入 `fields.title` 和 `fields.body`，查询时用 `boost` 为字段指定权重。`vector-luna` 使用 BM25F 计算文本相关性，分数越高越相关。

```ts
await ctx.vector.upsertFulltext('notes', [
  { id: 'a', fields: { title: '满月', body: '月相观测记录' } }
])
const hits = await ctx.vector.searchFulltext('notes', '满月', {
  boost: { title: 3, body: 1 },
  includePayload: false
})
```

`queryTokens` 可传入已分词的查询。`loose` 启用宽松匹配。`filter`、`topK` 和 `offset` 的含义同 [`search()`](#search)。

## ctx.vector.upsertHybrid() {#hybrid}

同时写入向量和全文索引。`hybridSearch()` 合并两种检索的结果。

**类型**

```ts
upsertHybrid(ns: string, items: readonly HybridItem[]): Promise<void>
hybridSearch(ns: string, options?: HybridSearchOptions): Promise<readonly HybridHit[]>

interface HybridItem extends FulltextItem {
  embedding: readonly number[]
}

interface HybridHit {
  id: string
  score: number
  vectorScore?: number
  textScore?: number
  payload?: JsonValue
}
```

`query` 和 `embedding` 分别提供查询文本和查询向量。`textTopK` 和 `vectorTopK` 限定各自的候选数量，`topK` 限定合并后的结果数量。`fusion` 可取按名次融合的 `'rrf'` 或按分数加权的 `'linear'`。返回的 `score` 是综合得分，`vectorScore` 和 `textScore` 仅在相应索引命中时存在。

**示例**　[混合检索](/guide/extend/vector#hybrid)

## ctx.vector.stats() {#stats}

读取命名空间的索引状态。`count()` 只返回条目数，`namespaces()` 列出命名空间。

```ts
count(ns: string): Promise<number>
stats(ns: string, options?: { live?: boolean }): Promise<VectorNamespaceStats>
namespaces(): Promise<readonly string[]>
```

`vector-luna` 可以在索引尚未载入时读取磁盘上的统计信息。传入 `live: true` 会加载索引，返回当前的内存用量等数据。`dimension` 是向量维度，`fulltext` 包含全文索引的文档数、分段数等信息。仅实现了 `count()` 的后端会得到 `{ count }`。

## ctx.vector.flush() {#flush}

在 `vector-luna` 中，`flush()` 将内存中的全文索引写入分段。`compact()` 合并分段并清理已删除的文档。

```ts
flush(ns: string): Promise<boolean>
compact(ns: string): Promise<boolean>
```

## ctx.vector.remove() {#remove}

`remove()` 按 ID 批量删除。`clear()` 清空指定命名空间。`vector-luna` 会同时更新向量和全文索引。

**类型**

```ts
remove(ns: string, ids: readonly string[]): Promise<void>
clear(ns: string): Promise<void>
```
