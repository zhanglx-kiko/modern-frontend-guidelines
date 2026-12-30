# FE-API-002 · Guard non-idempotent write operations against duplicate submission, enforce explicit timeouts, and forbid blind retries

**执行摘要** 非幂等写操作必须防护重复提交、显式设置超时边界并严禁盲重试。

> v1.0.1 · 【强制】 · Lock before awaiting writes, bound headers and body reads, verify status and receipt together, and treat cancellation after dispatch as an uncertain outcome. Never blindly retry.

**适用** 宿主 browser/node/worker/universal；阶段 ssr/client-runtime/test；语言 typescript/javascript (ES2022+ / TypeScript 6.0)

**场景信号** 创建订单、扣款支付、提交审批、发券等非幂等写接口；慢网响应头/响应体超时中断、调用方主动取消与可重试读请求/真幂等写请求分级策略

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-API-002 原条款](../references/06-api-async.md#fe-api-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-API-002`。

## 执行要求摘录

**区分按钮解锁和业务可重发。** 订单超时后允许回到可操作界面，但结果不明时先提供按业务流水查询的入口。若查询仍在处理，保留原意图与核对入口。只有服务端明确支持同一意图幂等重放时才按契约复用原键和原载荷。用户改了商品或数量后要重新确认。

## 验证方法

静态检查 + 单元测试 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查所有非幂等写操作是否在首个 await 之前设置同步逻辑层在途锁（inFlight），且在 finally 中可靠释放，不只依赖延迟生效的按钮 disabled 样式
- 核查网络请求封装是否明确界定了响应头超时与整次请求/响应体读取超时范围，并在响应体读取结束的 finally 中释放定时器与外部 AbortSignal 监听器
- 核查无服务端幂等契约保障的 POST 遇到 503、其他 5xx、连接断开、超时或不符合接口契约的 204/畸形 2xx 时，是否归类为“结果未确认”并引导先核查状态，绝不误报为“确定已拒绝”或诱导盲重试

**例外** 与后端契约化实现真幂等键校验的写接口允许在受控策略下复用同键重试；流式下载、SSE 与大文件分片上传改用分片/首字节/空闲超时替代固定短总超时。

**关联规则** [FE-API-001](./FE-API-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-UX-002](./FE-UX-002.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
