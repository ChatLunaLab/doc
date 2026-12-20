# 故障处理 {#reliability}

ChatLuna 可以在三个位置处理模型故障。地址解析阶段可以替换缺失的提供商，请求阶段可以重试同一模型，路由组还可以改用其他成员。三种机制分别由 `ai-fallback`、`ai-retry` 和 `@chatluna/ai-group` 提供。

## 提供商不可用 {#unavailable}

解析一个完整地址时，如果找不到注册的提供商，运行时可以通过 `ai/unavailable` 请求替代地址。`ai-fallback` 处理对话模态，优先检查配置的备用模型，其次检查请求所属会话的路由模型。解析过程中只接受一次这样的替换。

这里还没有发出 HTTP 请求。如果提供商已经注册，但服务返回限流错误，就要由请求阶段的策略处理。

## 重试窗口 {#retry}

`ai-retry` 在对话请求产生内容之前暂存前导分片。此时遇到可重试错误，可以丢弃这些分片并重新请求。收到 `block-start`、`text`、`reasoning`、`tool-input` 或 `block-end` 后，就会交出暂存的分片并关闭这个重试窗口。

```text
start → meta → 限流          可以在策略允许时重试
start → block-start → 断开   已开始输出，向上层报告失败
```

收到部分工具参数后直接重放整个请求，可能生成另一份调用 ID 和参数。关闭重试窗口能避免把两次生成拼成一次工具调用。

默认配置允许初次请求后重试 2 次。等待时间以 1 秒为基值指数增长，默认加入随机抖动。运行时会考虑上游的 `Retry-After` 并受单次等待上限约束，默认上限为 30 秒。等待会超出请求截止时间时直接返回失败。取消和上下文溢出都不会进入这个重试循环。上下文过长需要先[缩减请求](./compaction)。

## 路由组 {#groups}

```mermaid
flowchart TD
  G[group:writer] --> M[按模态筛选已注册成员]
  M --> H{存在非冷却成员}
  H -->|是| A[排除冷却成员]
  H -->|否| B[使用全部已注册成员]
  A --> P[按策略选择成员]
  B --> P
  P --> D{已产生内容}
  D -->|是| L[固定当前成员]
  D -->|否且错误允许切换| N{还有候选成员}
  N -->|是| P
  N -->|否| F[返回失败]
```

`group:writer` 先按模态确定可以承接调用的成员，再从可用成员中选择首选项。一个组可以同时包含对话和绘图模型。组对外报告的能力取相应模态成员的交集，窗口大小等数值取较小值。

- `order` 按成员顺序尝试。`manual` 优先选择 `pick` 指定的成员，其余按序候补。
- `rotate` 轮流改变起始成员，`weight` 按权重随机选择。
- `balanced` 优先选择在途请求较少的成员，`fastest` 根据最近的首个可见输出延迟选择，并给尚无记录的成员一次测量机会。

`sticky: 'auto'` 在后四种动态策略中尽量沿用同一 `owner` 上次成功的成员。`session` 让所有策略都使用这种偏好，`off` 关闭它。这样连续步骤有机会复用同一提供商的前缀缓存。

## 成员冷却 {#cooldown}

某个成员连续失败达到阈值时会进入冷却。默认阈值为 3 次，首次冷却 60 秒，再次触发时按倍数延长，最多 600 秒。成功后重置失败状态。如果所有已注册成员都在冷却中，路由组仍会按顺序尝试它们。

流式对话只在成员尚未交出实际内容、失败码又允许切换时尝试其他成员。开始交出内容后，这次响应就固定在当前成员上。查看[用量与轨迹](./traces)时，可以通过 `group` 和 `group.member` 区分请求的组与实际执行的模型。

参见[重试拦截器](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/ai/ai-retry/src/interceptor.ts)、[地址回退](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/plugins/ai/ai-fallback/src/index.ts)、[路由组实现](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/ai/group/src/provider.ts)和[健康状态](https://github.com/ChatLunaLab/v2/blob/d77052e93bed7e26e673125b2baf3589b37ac35e/packages/ai/group/src/health.ts)。
