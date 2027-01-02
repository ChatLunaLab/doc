# 持久化存储 {#storage}

默认实例通过 `@cordisjs/database` 提供 `ctx.model` 和 `ctx.database`，使用 SQLite 驱动打开 `./data/chatluna.db`。各个服务声明自己的表。会话正文、按内容复用的大对象和可下载的临时文件分别由不同的接口管理。

## 会话数据模型 {#sessions}

查询「当前对话」和「过去有哪些对话」主要访问会话索引。载入一段历史时，才需要读取具体的日志条目。

```mermaid
flowchart TD
  K[chatluna_conversations] -->|headSessionId| H[chatluna_session_header]
  I[chatluna_sessions] -->|id| H
  H --> E[chatluna_session_entry]
  H --> Q[chatluna_session_queue]
  E --> B[外置内容]
```

`chatluna_conversations` 保存逻辑会话当前的指向。`chatluna_sessions` 提供按会话查找、标题、归档状态等目录信息。会话服务批量刷新变动的索引行，默认延迟为 1 秒。批量写入时会略过单独管理的归档时间和标题来源，避免旧缓存覆盖新修改。

`@chatluna/session-persistence-database` 实现 `SessionStore`。其中 `chatluna_session_header` 存储日志头和分支关系，`chatluna_session_entry` 按会话和序号保存条目，`chatluna_session_queue` 保存尚未处理完的输入正文。

## 事务边界 {#transaction}

`put()` 接受会话 ID、调用者预期的日志长度、要追加的条目和可选的入队正文。数据库事务检查写入位置，插入条目，写入新增的待处理输入，并清除本次已结算的输入。写入位置冲突时，交给[会话层](./session#append)补读并重试。

分支会引用父日志的前缀。删除父会话时，数据库实现先为直接子分支补齐仍然需要的条目，更新子日志头，再移除父日志和排队输入。否则子分支即使仍在列表里，也无法重新读出分支点之前的历史。

数据库存储可以把会话窗口中较早的分页保留为压缩数据，访问这些消息时再展开。代理空闲时，`Session.dropCache()` 可以释放已展开的数组。后续读取会重新展开相应的分页。

## 大对象存储 {#blobs}

系统提示词和工具声明可能在很多次请求中反复出现。`BlobStore` 根据内容生成引用，把可复用的内容存到数据目录下的 `blobs/`。日志只需要保存相应引用。序列化载荷的外置阈值 `spillThresholdBytes` 默认为 64 KiB。

读回时，存储层检查引用与内容是否一致。缺失文件或内容不符会产生 `CorruptSessionError`。备份使用此存储实现的实例时，数据库和引用到的文件需要一起保留。

## 临时文件 {#files}

[`ctx.chatluna.storage.create()`](/api/files#create) 处理可以通过 URL 访问的附件。`chatluna_files` 保存 ID、文件名、内容摘要和过期时间。相同内容的并发创建按摘要排队，复用已有文件时取两次请求中较晚的过期时间。

网页聊天按表单顺序接收文本和附件。`stageStream()` 将附件分块写入 `.staging/` 目录，同时计算摘要并保留文件头。提交消息时，[`transform.media.ingest()`](/api/transform#media-ingest) 将暂存文件交给存储服务。若需要转码，存储服务会读取完整内容。在请求结束时，上传处理函数会清除尚未提交的暂存文件。

读取时，[`file/resolve`](/api/runtime-events#file-resolve) 返回文件的来源和大小。模型需要完整内容时，`fileBytes()` 才读取字节。浏览器只请求一段音频时，HTTP 服务可以直接从文件中读取[指定范围](/api/http-plugins#files)。

文件过期后，存储服务就会停止提供读取。清理任务默认每 10 分钟运行一次，每批查询 50 条过期记录，并发删除本地文件。删除记录时还会触发 [`file/invalidate`](/api/runtime-events#file-invalidate) 以清除下游缓存。需要长期回放的日志内容使用上面的会话存储接口。HTTP 下载的认证和事件流见[HTTP 服务](./server)。

源码见[会话索引](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/conversations/core/src/database.ts)、[数据库存储](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/session/persistence-database/src/store.ts)、[BlobStore](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/session/persistence-database/src/blobs.ts)和[临时文件服务](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/storage/files/src/service.ts)。
