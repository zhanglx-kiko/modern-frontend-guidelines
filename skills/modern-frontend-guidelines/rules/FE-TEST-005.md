# FE-TEST-005 · Control the clock independently of network completion

**执行摘要** 分开控制页面时钟和请求完成顺序。

> v1.0.1 · 【参考】 · Install a page clock before timers are created and drive response order separately from debounce deadlines.

**适用** 宿主 node/browser；阶段 test；语言 any

**场景信号** 搜索防抖、会话倒计时、到期刷新和请求竞态

## 正文规定

与 `FE-TEST-001` 的分工：001 用可控 Promise 编排请求完成顺序，本条用可控时钟验证防抖/截止等时间契约本身。时间本身是需求时，在应用创建计时器前安装可控时钟。注意 `page.clock.install()` 只是接管时钟、时间仍自然流动，并不暂停；要冻结时间须在打开页面后另调 `page.clock.pauseAt(...)`，否则真实耗时会混进防抖窗口，边界断言偶发失败。检查截止前、恰到截止和重新计时。测试框架的轮询断言适合等待可观察结果，不适合证明某个时刻之前从未发生过动作。

要验证乱序，先确认两个请求都已实际发出再释放响应。覆盖取消被忽略的迟到成功与失败。恢复时钟、路由和共享状态，避免影响后续用例。

## 验证方法

人工评审 · 仅人工评审

- 检查时钟覆盖的宿主、测试隔离及证明确实发生的事件。

**例外** 没有计时契约的查询用可控响应和自动重试断言即可。

**关联规则** [FE-TEST-001](./FE-TEST-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-TEST-005 原条款](../references/10-testing-ai-gates.md#fe-test-005)，读到下一条规则前停止。
