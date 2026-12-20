# 联网搜索 {#search}

:::info 参考
`ctx.search` 由 [`@chatluna/search`](https://github.com/ChatLunaLab/v2/blob/72c8e6c4c18ce7ad251546dc85ac05ae7f5351ad/plugins/search/search/src/service.ts) 提供。

- [联网搜索](/manual/usage/search)
:::

联网搜索服务通过插件注册搜索源。查询返回搜索结果，抓取操作读取指定网址的内容。

## ctx.search.provider() {#provider}

注册搜索源，按能力列出实现，或检查是否存在可用实现。`provider()` 返回注销函数。

**类型**

```ts
provider(provider: SearchProvider): () => void
providers<K extends SearchKind>(kind: K): Capable<K>[]
ready(kind: SearchKind): boolean
```

## ctx.search.query() {#query}

`count` 指定期望条数，`source` 指定搜索源。基于模型的搜索源通过 `owner` 解析会话使用的模型角色。

**类型**

```ts
query(
  query: string,
  options?: {
    count?: number
    source?: string
    signal?: AbortSignal
    owner?: object | undefined
  }
): Promise<SearchResult>
```

**示例**

```ts
const result = await ctx.search.query('Cordis 插件开发', { count: 5, owner: agent })
```

## ctx.search.fetch() {#fetch}

读取一个 URL。`offset` 指定读取偏移量，`prompt` 提供内容处理要求。查询和读取都可传入 `AbortSignal`。

**类型**

```ts
fetch(
  url: string,
  options?: {
    prompt?: string
    offset?: number
    signal?: AbortSignal | undefined
  }
): Promise<FetchResult>
```
