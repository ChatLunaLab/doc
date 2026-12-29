# 配置变更 {#configuration}

`@chatluna/runtime-config` 管理插件树和配置文件的同步。控制台写入和外部文件变更共用一条串行队列，写入器负责快照、回滚和审计。

## 文件版本检查 {#file-stamps}

树编辑接口会用 `fileStamp` 标识读取时的文件版本。在提交带有旧标记的表单时，服务端会拒绝这次保存。重新读取文件后才能根据最新配置继续编辑。

`fileStamp` 校验整个文件，[`revision`](/guide/extend/routing#updating-a-rule) 校验单条场景规则。串行队列保证执行顺序，版本检查则阻止旧表单覆盖队列中已完成的更新。

## 修改插件树 {#changes}

```mermaid
sequenceDiagram
  participant Q as 变更队列
  participant W as ConfigWriter
  participant T as 插件树
  Q->>W: 提交变更计划
  W->>W: 保存写入前快照
  W->>T: 逐项应用变更
  alt 全部成功
    W->>T: 等待 flush 完成
    W->>W: 记录结果并计划恢复点
  else 应用失败
    W->>W: 还原配置文件
    W->>T: 逆序恢复条目
    W-->>Q: 返回失败原因
  end
```

`ctx.chatluna_config.change()` 将单个修改交给 `changeMany()`。批量变更时，服务先保存涉及的每个条目的旧选项，再按提交顺序调用 `applyChange()`。例如，更新提供商及其引用方时，两个条目可以在同一次 `ConfigWriter.write()` 中提交。

某个条目加载失败时，先前的条目可能已经使用新配置运行。写入器尝试还原文件，并通过 `loaderRevert` 逆序恢复加载器状态。新增条目会被移除，已有条目恢复原选项。

[`reset()` 和 `erase()`](/api/config#reset) 也使用同一条队列。前者保留条目并将其配置清空，后者移除条目。写入器在真正开始执行这个操作时读取旧值，这样即使前一个操作刚刚改过同一条目，回滚时也能还原到本次操作前的状态。

加载器异步写入文件。写入器等待 `flush()` 完成后才释放队列，确保下一次操作能读取最新文件版本。启用数据库时，审计记录包含修改者、原因、结果和快照引用。审计失败会写入日志。

## 直接编辑文件 {#hot-reload}

当 `hotReload` 开启且 `chatluna_watcher` 服务可用时，外部修改也会进入同一条队列。`tree.refresh()` 重新读取清单并协调发生变化的条目。只改了一个插件的配置，通常只需要更新相应的条目。

反过来，控制台保存也会触发文件系统通知。如果对这次通知再做一次热重载，刚刚生效的修改就可能重复执行。写入器会在操作开始前标记自己的写入，成功或回滚后再更新文件指纹。可以在[热重载测试](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/tests/unit/runtime-config-hot-reload.test.ts)中看到外部修改、无效 YAML、过期表单和重复通知这几种情形。

## 凭据解析 {#credentials}

[引导清单](./boot#manifests)中的 `runtime-credentials` 在 Cordis 处理 `internal/config` 时解析受管凭据，让插件取得运行时需要的值。向清单提交变更时，它还会处理 `EntryTree.commit`，因为从控制台直接更新条目也可能走这条路径。

因此，在插件的 `apply` 中看到的配置和磁盘上的 YAML 可能不同。对于受管的密钥字段，表单可以从序列化构型的 `meta.extra.secretSaved` 得知已有值。迁移实例时，还需要考虑数据目录中的凭据存储，单独复制清单里的引用无法还原凭据。

## 配置快照 {#snapshots}

`config-snapshots` 中的写入前快照用于还原刚才的改动。[监管器](./supervisor#startup-failures)恢复实例时还会检查 `meta.json` 的 `good` 标记。最近一份备份可能恰好包含导致启动失败的设置。

加载器完成启动后，配置服务会记录一份可用快照。运行期间成功修改主清单后，写入器默认等待 5 秒再标记可用版本。连续保存会重新计时，内容与上一次可用快照相同则跳过写入。

相关实现见[配置服务](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/runtime/config/src/service.ts)、[写入器](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/runtime/config/src/writer.ts)和[凭据服务](https://github.com/ChatLunaLab/v2/blob/143642cf1a8a229162a866e777b2917b13162384/packages/runtime/credentials/src/index.ts)。
