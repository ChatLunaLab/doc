# 长期记忆 {#memory}

`ctx.chatluna.memory` 将可以跨回合使用的信息保存为独立的记忆条目。会话日志按发生顺序记录事件，长期记忆按作用域和主题组织。切换会话或压缩日志后，仍可检索当前作用域内的条目。

## 作用域 {#scopes}

`MemoryScope` 包含预设 ID，以及可选的平台、群、用户或会话标识。`scopeKindOf()` 根据这些字段识别共享、预设、群、用户和会话五种范围。

```ts twoslash
import type { MemoryScope } from '@chatluna/memory'
// ---cut---
const scopes: MemoryScope[] = [
  { presetId: '*' },                                      // 共享
  { presetId: 'assistant', platform: 'qq', userId: '42' }, // 用户
  { presetId: 'assistant', conversationId: 'group-a' }     // 会话
]
```

共享预设在逻辑上用 `*` 表示，保存为目录时转换为 `any`，以兼容不接受星号的文件系统。用户和群目录包含平台标识，避免把不同平台上同名的 ID 当作同一主体。

## 存储后端 {#backends}

```mermaid
flowchart TD
  S[解析作用域] --> P[选择后端列表]
  P --> C[新增条目]
  P --> U[更新条目]
  P --> Q[按作用域搜索]
  C --> F[写入首个后端]
  U --> O[定位条目所属后端]
  Q --> M[并行查询各后端]
  M --> R[合并排序并截取结果]
```

`MemoryBackendPool` 优先读取预设指定的后端列表，否则使用路由配置。过滤掉未注册的后端后，若列表为空，则使用 `md`。服务以预设 ID 和后端 ID 为键，首次访问时调用[后端工厂](/api/memory#backend)创建实例。

新条目写入首个选中的后端，更新已有条目时则要找到持有这条记录的后端。服务按预设串行执行修改，避免同一预设中的并发更新互相覆盖。

`search()` 可以并行查询选中的后端，再按相关性分数合并结果。`searchAll()` 先将多个作用域去重，在各作用域中执行检索，最后统一排序、截取，默认返回最多 10 条。内置 Markdown 后端使用文本排序和短语匹配。检索方式由后端实现决定。

### Markdown 后端 {#markdown}

Markdown 后端按作用域和主题组织文件，并在内存中维护条目 ID 到主题文件的索引。第一次按 ID 查找时，需要读入相关主题。索引建立后，归档或删除已知条目就可以直接定位文件。多个作用域一起扫描时，共用[并发数为 16 的文件读取队列](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/markdown/files.ts)。

批量导入先按主题合并修改，再把更新后的文档和索引写回缓存。某个主题的内容变化时，其他主题的缓存仍然可以使用。文件暂时无法读取时，后端会保留错误，待下次读取时重试。

## 记忆索引的增量注入 {#injection}

`memory:index` 在 `prepareStep` 中调用 `ctx.chatluna.memory.lines(agent)`，通过 `announceChanges()` 对比当前压缩窗口内已经展示过的索引项。

- 第一次注入时，可以列出当前索引和受篇幅限制而省略的条目数。
- 后续步骤只补充新出现的键。只移除了条目时，无需再生成一条通知。
- 同一键的文字改写会在下一份新索引中体现。需要立即读取完整内容时，模型可以使用记忆查询工具。

新增内容以 `ChatMessage.notice` 交给 Agent。把这部分信息放进历史中的通知，可以避免每次索引变化都改写[系统提示词](./prompts#prefix)。

## 自动维护 {#jobs}

自动提取、主动回忆和整理各有独立的触发条件。基础路由配置默认关闭自动提取和主动回忆。启用后，提取根据新增消息间隔检查是否需要写入，回忆按配置搜索相关条目。整理可以在空闲、达到条目阈值或指定时间运行。主后端声明自行调度某类任务时，内置调度会跳过相应的自动工作。

源码见[作用域](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/scope.ts)、[记忆服务](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/service.ts)、[索引注入](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/plugins/inject.ts)与[路由配置](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/plugins/memory/memory/src/routing.ts)。
