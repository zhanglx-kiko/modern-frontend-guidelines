# FE-TEST-001 · Use controllable Promises to construct deterministic asynchronous ordering tests

**执行摘要** 使用可控 Promise 构造稳定的异步时序测试。

> v1.0.0 · 【参考】 · Reference pattern using a minimal deferred Promise helper wired into a controllable loader to drive production controllers deterministically in unit tests, while recognizing trade-offs with fake timers and Playwright network interception.

**适用** 宿主 node/browser/universal；阶段 test；语言 typescript/javascript (ES2022+ / TypeScript 6.0 (strict))

**场景信号** 并发请求乱序、过期失败、加载态保护与 A-B-A 切换的单元测试；消除依赖固定 sleep 等待的脆弱异步测试

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-TEST-001 原条款](../references/10-testing-ai-gates.md#fe-test-001)，不要仅凭本卡摘录作出结论。

## 验证方法

单元测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 确认异步竞态测试将可控 Promise 真正接入了数据加载器并驱动生产控制器，而非声明未连接的孤立变量
- 确认测试记录并断言了真实的请求发出顺序与响应完成顺序，并在旧请求完全结算后再断言最终状态
- 确认在浏览器层通过 Playwright 路由拦截验证时，不把测试代码自身异常吞掉伪装为客户端取消

**例外** 本条本身属于【参考】级可选方案；团队可按测试层级选用假时钟、网络路由拦截或真实后端可控闸门，只要能确定性证明目标时序确实发生。

**关联规则** [FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-API-001](./FE-API-001.md)、[FE-AGT-001](./FE-AGT-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-TEST-001 原条款](../references/10-testing-ai-gates.md#fe-test-001)，读到下一条规则前停止。
