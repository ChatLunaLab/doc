# 联网搜索 {#search}

:::info 参考
`ctx.chatluna.search` 由 [`@chatluna/search`](https://github.com/ChatLunaLab/v2/blob/381cfde7dc042fe314b448034be1d9638758e4f1/plugins/search/search/src/service.ts) 提供。

- [联网搜索](/manual/usage/search)
:::

联网搜索服务通过插件注册搜索源。查询返回搜索结果，抓取操作读取指定网址的内容。

## ctx.chatluna.search.provider() {#provider}

注册搜索源，按能力列出实现，或检查是否存在可用实现。`provider()` 返回注销函数。

**类型**

```ts twoslash
import type { SearchKind, SearchProvider } from '@chatluna/search'
type Capable<K extends SearchKind> = SearchProvider & Required<Pick<SearchProvider, K>>
interface SearchService {
// ---cut---
provider(provider: SearchProvider): () => void
providers<K extends SearchKind>(kind: K): Capable<K>[]
ready(kind: SearchKind): boolean
// ---cut-after---
}
```

## ctx.chatluna.search.query() {#query}

`count` 指定期望条数，`source` 指定搜索源。基于模型的搜索源通过 `owner` 解析会话使用的模型角色。

**类型**

```ts twoslash
import type { SearchResult } from '@chatluna/search'
interface SearchService {
// ---cut---
query(
  query: string,
  options?: {
    count?: number
    source?: string
    signal?: AbortSignal
    owner?: object | undefined
  }
): Promise<SearchResult>
// ---cut-after---
}
```

**示例**

```ts twoslash
import type { Agent } from '@chatluna/agent'
import type {} from '@chatluna/search'
import type { Context } from 'cordis'
declare const agent: Agent
declare const ctx: Context
// ---cut---
const result = await ctx.chatluna.search.query('Cordis 插件开发', { count: 5, owner: agent })
```

## ctx.chatluna.search.fetch() {#fetch}

读取一个 URL。`offset` 指定读取偏移量，`prompt` 提供内容处理要求。查询和读取都可传入 `AbortSignal`。

**类型**

```ts twoslash
import type { FetchResult } from '@chatluna/search'
interface SearchService {
// ---cut---
fetch(
  url: string,
  options?: {
    prompt?: string
    offset?: number
    signal?: AbortSignal | undefined
  }
): Promise<FetchResult>
// ---cut-after---
}
```
