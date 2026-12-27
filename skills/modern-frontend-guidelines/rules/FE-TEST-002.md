# FE-TEST-002 · Assert user-visible behavior and real contracts with strict test isolation and mock boundaries

**执行摘要** 自动化测试围绕用户可见行为与真实契约断言并严守 Mock 边界。

> v1.0.0 · 【强制】 · Write isolated unit, component, and real-browser E2E tests asserting user-visible outcomes and genuine runtime contracts, forbid claiming screenshot-only or mocked checks prove real integration, and never swallow test errors inside route handlers.

**适用** 宿主 browser/node/universal；阶段 test/delivery；语言 typescript/javascript (ES2022+ / TypeScript 6.0 (strict))

**场景信号** 单元测试、组件测试与真实浏览器 E2E 断言设计与用例隔离；Playwright 真实同源主流程验收与可控网络故障注入分层治理

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-TEST-002 原条款](../references/10-testing-ai-gates.md#fe-test-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-TEST-002`。

## 执行要求摘录

**按证据强度拆开一次验收。** 拦截请求返回错误可证明表单保留输入和重试可用。去掉拦截，发出真实请求，重新打开对象并核对返回版本，才能证明本次变更被服务端接受且可重新读取。验证持久化还要查约定的权威记录。

## 验证方法

静态检查 + 单元测试 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对测试断言聚焦用户可见文本、ARIA 角色、焦点落点、真实状态流转或真实数据契约，未紧耦合于私有内部字段或仅靠静态截图判定通过
- 核对每个测试用例独立初始化并回收全部副作用（临时目录、全局状态、监听器与拦截器），单跑、乱序或重复执行均稳定通过
- 核对真实浏览器 E2E 核心主流程走真实渲染与真实 HTTP 链路，使用 page.route() 或测试替身的故障注入用例已明确标注边界，未将 Mock 绿灯宣称为真实外部服务已联通

**例外** 自动化流水线中无法直连第三方付费接口或不可控外部沙箱时，允许在边界层使用经契约校验的测试替身，但必须明示替身范围，且严禁在路由拦截中吞掉测试错误或用纯截图冒充行为验证。

**关联规则** [FE-TEST-001](./FE-TEST-001.md)、[FE-AGT-001](./FE-AGT-001.md)、[FE-GATE-002](./FE-GATE-002.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
