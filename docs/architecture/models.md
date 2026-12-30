# 模型绑定 {#models}

`@chatluna/ai` 定义模型、请求、内容块和结束原因等类型。`@chatluna/ai-runtime` 提供 `ctx.ai` 服务，负责解析地址、创建模型实例、执行拦截器和校验响应。具体协议由提供商实现。

## 模型地址 {#addresses}

```mermaid
flowchart TD
  A[模型地址] --> B{地址形式}
  B -->|角色| C[调用角色解析器]
  B -->|完整地址| D[按首个冒号拆分]
  B -->|裸名称| E{已注册别名}
  C --> A
  E -->|是| A
  E -->|否| F{仅有一个提供商}
  F -->|是| G[选择模型工厂]
  F -->|否| X[解析失败]
  D -->|已注册| G
  G --> H[单次绑定 Bound]
```

`ctx.ai.chat(address)` 创建可复用的模型对象。`bind()` 解析角色或别名，确定提供商和模型 ID，再调用对应模态的工厂。地址解析器维护已访问地址的集合，重复访问同一地址时立即终止解析。

```ts twoslash
import type {} from '@chatluna/ai-runtime'
import type { Context } from 'cordis'
declare const ctx: Context
// ---cut---
const model = ctx.ai.chat('@small')
const bound = await model.bind()
console.log(bound.resolved.provider, bound.resolved.id)

const local = await ctx.ai.chat('ollama:qwen3:8b').bind()
console.log(local.resolved.id) // qwen3:8b
```

`ModelAddresses.resolve()` 根据地址的形式反复解析，直到取得提供商和模型 ID。

- **角色**以 `@` 开头。`@small` 可以指向另一个角色，也可以直接指向模型。解析器记录访问过的地址，发现环时抛出协议错误。角色链中最外层显式指定的推理强度和超时分别优先。
- **完整地址**按第一个冒号拆分。`ollama:qwen3:8b` 中的 `ollama` 是提供商 ID，后面的 `qwen3:8b` 整体交给提供商。
- **裸名称**先查注册的别名。如果没有对应别名，只有在恰好注册了一个提供商时才可以省略提供商 ID。

解析得到的提供商尚未注册时，运行时通过 `ai/unavailable` 请求一个替代地址。一次解析最多使用一次这样的回退。替代地址会继续经过相同的循环检查。

`group:writer` 也遵循完整地址的规则。`group` 本身是一个提供商，具体由哪个成员执行请求，要等到[路由组调度](./reliability#groups)时才能确定。

## 绑定生命周期 {#binding}

`bind()` 取得模型实现和能力信息，并关联本次调用的 `owner`、超时和取消信号等选项。返回的 `Bound` 只能使用一次。`call()` 在进入实际调用前就会设置 `used`，再次调用会抛出 `ProtocolError`。

当用户更换角色对应的模型时，后续绑定会重新解析角色。已经取得的绑定仍代表取得它时选定的模型。完整的发送和读取代码见[调用模型](/guide/extend/models)。

## 密钥选择 {#keys}

同一个提供商可以配置多个密钥。解析 `@small#key=work` 时，`ModelAddresses.resolve()` 先取出选择条件，再解析 `@small`。如果角色指向的模型地址也指定了密钥，则保留外层的 `work`。具体的密钥由提供商在调用时选择。

`AIService` 通过 `AsyncLocalStorage` 在本次调用中传递选择条件和追踪信息。使用密钥池的提供商通过 [`provider/key-target`](/api/runtime-events#provider-key-target) 读取选择条件。未指定时，按模型可用的密钥列表依次尝试。指定时，`strict` 只尝试目标密钥，`prefer` 还允许使用列表中其余可用的密钥。

调用成功后，提供商可通过 [`provider/key-used`](/api/runtime-events#provider-key-used) 报告实际使用的密钥。经过路由组调用时，运行时会把这一信息同时记到外层和成员调用的 [Span](./traces#requests) 上。

## 模型模态 {#modalities}

同一个提供商可以为不同模态提供不同的模型工厂。`chat` 返回[异步内容流](./streaming)，`embed` 和 `rerank` 分别生成向量和重排结果，`draw`、`speak`、`listen` 处理图像生成、语音合成和识别，`decide` 返回判断结果。调用者先指定模态，运行时再查找相应工厂。

提供商可通过 `caps()` 声明能力。比如 `tools: false` 表示明确不支持工具调用，省略这个字段则表示能力未知。这个差别会影响[工具筛选](./tools)和请求转换。

## 组合提供商 {#composite}

模型地址确定了提供商和模型 ID。对于配置了多种协议的组合提供商，还需要确定这次请求使用哪个端点。解析时可以用到用户指定的协议、[端点返回的模型列表](/api/providers#composite-discovered)以及模型目录中的能力信息。

[提供商注册表](/api/providers#catalog)通过自己的 `CompositeDiscovery` 保存模型发现记录。测试草稿时，如果地址和密钥都相同，则可以复用已有的发现记录。测试结束后会清理临时记录。

每个组合提供商按模型 ID [缓存最近的 512 个解析结果](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/provider/composite/src/provider.ts)。收到 [`model-catalog/updated`](/api/runtime-events#model-catalog-updated) 或卸载插件时会清空缓存。如果端点的发现记录有更新，提供商会在下次解析时检查[版本号](/api/providers#composite-discovery-version)，丢弃旧结果。

## 拦截器 {#interceptors}

`ctx.ai.use()` 注册的拦截器按 `order` 和注册顺序执行。具有相同名称的局部注册可以覆盖全局注册。

1. `before` 读取冻结的调用快照，可以返回修改项，或直接给出结果。
2. `around` 包装后续执行，通过 `next()` 取得结果。重试和完整响应缓存都在这一层实现。
3. `after` 接收调用与结果快照。各个观察回调独立结算，其中一个失败会记入日志，其他回调仍有机会完成。

对话请求实际进入提供商之前，运行时还会等待 [`ai/before-dispatch`](/api/runtime-events#ai-before-dispatch) 的监听器执行完毕。此时 `params` 已包含 `before` 阶段的修改。拦截器直接返回缓存结果时，不会触发这个事件。

### 请求缓存 {#cache}

`cache` 控制本地的完整响应缓存。`promptCache` 则允许提供商复用已经处理过的提示词前缀。举例来说，Agent 在第二步请求中加入了工具的结果，模型需要重新生成回答，但支持提示词缓存的提供商仍可以复用两次请求中相同的前缀。

内置的 `loop` 运行时[默认使用](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/agent/core/src/loop/utils.ts) `cache: false` 和 `promptCache: true`。显式传入 `cache: false` 时，如果希望继续使用提供商的提示词缓存，需要同时指定 `promptCache: true`。

提供商负责一次具体请求的协议转换。多个提供商之间如何切换、哪些错误允许再次请求，见[故障处理](./reliability)。

相关源码见[AIService](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/ai/runtime/src/service.ts)、[拦截器链](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/ai/runtime/src/interceptor.ts)、[密钥选择](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/ai/runtime/src/key-scope.ts)和[模型接口](https://github.com/ChatLunaLab/v2/blob/81d620cf49192334b2d603958dd35dc324a2e826/packages/ai/core/src/model.ts)。
