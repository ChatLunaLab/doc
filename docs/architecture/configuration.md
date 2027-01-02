# 配置变更 {#configuration}

`@chatluna/runtime-config` 通过 Cordis 的 `Include` 读写插件清单。一个 `Include` 对应一个文件。文件中的每个插件条目都有一份声明，Cordis 根据声明创建或更新插件实例。

[配置服务](/api/config)中的 `ConfigWriter` 串行处理控制台保存、文件重载和快照写入。一次编辑可以涉及多个文件。提交或回滚完成后，队列才会开始下一次编辑。

## 文件版本检查 {#file-stamps}

打开插件设置时，控制台调用 [`fileStamp(id)`](/api/config#file-stamp) 取得条目所在文件的版本。保存时，控制台将这个值作为 `revision` 一并提交。写入器先等待该文件之前的写入完成，再核对磁盘上的内容。

例如，两名管理员同时打开了 `chatluna.yml` 中两个不同插件的设置。第一个人保存后，文件版本已经改变。第二个人需要重新读取设置再保存。若两个条目分别属于不同的子清单，则修改其中一个文件不会影响另一个文件的版本。

文件版本与[场景规则的 `revision`](/guide/extend/routing#updating-a-rule)作用范围不同。后者只校验一条规则。

## 修改插件树 {#changes}

`change()` 把单项变更交给 `changeMany()`。创建分组后再向分组中添加插件的操作，则可以用 [`edit()`](/api/config#edit) 组合起来。两者都通过 `ConfigTransaction` 记录本次修改涉及的文件和条目。

```mermaid
sequenceDiagram
  participant W as ConfigWriter
  participant T as ConfigTransaction
  participant I as Include
  participant F as 配置文件
  W->>T: apply(tx)
  T->>W: 首次修改文件时保存原文
  T->>I: 按顺序修改声明
  W->>T: settle()
  T->>I: 等待插件状态稳定
  alt 目标条目正常
    I->>F: flush(true)
    W-->>W: 记录结果
  else 加载或写入失败
    W->>F: 尝试恢复原文
    W->>I: 重新加载原来的声明
  end
```

在提交阶段，事务逐个等待相关的 `Include.settle()`。等待依赖的插件可以稍后启动。若目标条目加载失败，事务会报告条目 ID 和失败原因。局部编辑只检查涉及的条目，替换整份清单才会检查文件里的全部声明。

`Include.flush(true)` 会把写入错误报告给事务。发生错误时，写入器按文件被修改的相反顺序尝试恢复原文，并重新加载声明。恢复过程中出现的错误会和最初的失败原因一起报告。审计记录和变更通知在提交结果确定后单独处理。

## 对话中的配置调用 {#conversation-settings}

在对话中[修改模型](/manual/usage/customize#session-model)时，`chatluna` 工具可以通过 `call` 和 `input` 调用单个函数，也可以用 `code` 依次调用多个函数。每个函数都有自己的参数构型和权限要求。

- `settings.inspect` 查询当前生效值和来源。`settings.preview` 可以预览修改后的值。
- `session.setModel` 为当前会话指定临时模型，`session.clearModel` 清除这项选择。`models.use` 修改场景规则，后续新开的会话也能使用它。针对同一个群的修改通过 [`routing.edit()`](/api/routing#edit) 依次读取并更新规则。
- `config.history` 列出最近的修改。`config.diff` 读取指定记录中的差异，`config.verify` 则重新读取当前状态。

脚本中途停止时，[执行结果](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/tool/config/src/runner.ts)的 `calls` 会列出已经发生的调用。要撤销其中的修改，可以将记录的 `changeId` 作为 `id` 传给 [`config.undo`](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/tool/config/src/history.ts)。撤销目标在请求审批前确定。如果同一项配置后来又发生了变化，恢复时会报告冲突。

## 直接编辑文件 {#hot-reload}

`hotReload` 默认开启。配置服务通过 `ctx.std.fs.watch()` 监听主清单。收到文件变更通知后，写入器会比较磁盘内容和已经生效的文本，跳过由自身写入引起的重复通知。

读取外部修改前，写入器用 `Include.checkpoint()` 保存上次加载成功的声明。若新文件无法解析，或重载时某个条目失败，写入器会尝试恢复内存中的声明。**磁盘上保留你刚才的修改**，修正并再次保存即可。

如果保存表单时发现文件在外部被改过，写入器会先重载外部修改，再拒绝这次过期的保存。

## 凭据解析 {#credentials}

[预加载模块](./boot#manifests)中的 `@chatluna/runtime-credentials` 提供 `spec:transform` 服务。读取声明时，`read` 将 `$credential` 引用解析为插件使用的值。写回时，`write` 根据原声明保留相应的引用。

一次保存可能同时新增多个密钥并移除旧引用。`CredentialStore.mutate()` 将这些操作合并到一份副本中，串行执行写入。新文件原子写入成功后才替换内存记录。写入失败时，原文件和内存记录仍然一致。

对于受管的密钥字段，控制台可以从序列化构型的 `meta.extra.secretSaved` 判断是否已有值。迁移实例时，清单中的引用需要和数据目录里的凭据存储一起恢复。

## 配置快照 {#snapshots}

`config-snapshots` 保存修改前的清单。默认保留 10 份常规快照，轮换时会保留最近一份在 `meta.json` 中标记为 `good` 的快照。[监管器](./supervisor#startup-failures)用它恢复启动失败的实例。迁移前的备份单独保存。

加载器完成启动后，配置服务会记录一份可用快照。`std:timer` 可用时，成功修改主清单会安排在 5 秒后更新恢复点。连续保存会重新计时，内容和上一次可用快照相同时跳过写入。

相关实现见[配置服务](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/runtime/config/src/service.ts)、[写入器](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/runtime/config/src/writer.ts)、[配置事务](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/runtime/config/src/transaction.ts)和[凭据服务](https://github.com/ChatLunaLab/v2/blob/33992840d22e5c23242c18d53c95eb68ab60d81d/packages/runtime/credentials/src/index.ts)。
