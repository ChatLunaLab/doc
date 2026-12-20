# 向量检索 {#vector}

:::info 参考
`ctx.vector` 由 [`@chatluna/vector`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/storage/vector/src/service.ts) 提供。

- [向量检索](/guide/extend/vector)
:::

向量服务按命名空间隔离索引。每个进程使用一个向量后端。未注册后端时，读写操作会抛出错误。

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

返回按相似度排序的 `{ id, score, payload }`。先按 `filter` 筛选，再截取前 `topK` 项。

**类型**

```ts
search(
  ns: string,
  embedding: readonly number[],
  options?: VectorSearchOptions
): Promise<readonly VectorHit[]>
```

**示例**

```ts
await ctx.vector.upsert('topics', [{ id: 'moon', embedding: [1, 0] }])
const hits = await ctx.vector.search('topics', [0.9, 0.1], { topK: 1 })
```

## ctx.vector.remove() {#remove}

`remove()` 按 ID 批量删除。`clear()` 清空指定命名空间中的所有向量。

**类型**

```ts
remove(ns: string, ids: readonly string[]): Promise<void>
clear(ns: string): Promise<void>
```
