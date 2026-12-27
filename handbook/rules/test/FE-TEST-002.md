---
id: FE-TEST-002
titleZh: 自动化测试围绕用户可见行为与真实契约断言并严守 Mock 边界
titleEn: Assert user-visible behavior and real contracts with strict test isolation and mock boundaries
summaryEn: 'Write isolated unit, component, and real-browser E2E tests asserting user-visible outcomes and genuine runtime contracts, forbid claiming screenshot-only or mocked checks prove real integration, and never swallow test errors inside route handlers.'
level: 强制
chapter: '18'
domain: TEST
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - test
    - delivery
  languages:
    - typescript
    - javascript
  languageVersion: ES2022+ / TypeScript 6.0 (strict)
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 单元测试、组件测试与真实浏览器 E2E 断言设计与用例隔离
    - Playwright 真实同源主流程验收与可控网络故障注入分层治理
sources:
  - key: playwright-assertions
    basis: 'Playwright 1.66.0 Assertions 官方文档明确倡导使用面向用户可见文本、ARIA 角色、属性与焦点的 web-first 自动重试断言，避免依赖易碎内部实现或固定 sleep。'
    boundary: 'Playwright Assertions 聚焦浏览器层断言机制；测试隔离纪律、真实主流程与 Mock 分界以及交付口径限制由凌霄版工程规则统一界定。'
  - key: playwright-network
    basis: 'Playwright Network 官方文档提供 page.route() 拦截、waitForResponse 与 requestfailed 事件监听能力，可在真实浏览器中观测客户端发包、响应处理与真实取消证据。'
    boundary: '路由拦截适合验证故障注入与异步时序，不得替代无 Mock 的真实同源/后端主流程验证，且拦截回调内不得吞掉测试代码自身异常。'
  - key: vitest-testing-async
    basis: 'Vitest 5.1.2 异步测试指南支持针对 Promise 结算、异常传播与纯逻辑边界编写毫秒级确定性单元测试。'
    boundary: '纯 Node 或仿真 DOM 环境的单元测试无法替代真实浏览器渲染、真实 HTTP 请求、键盘焦点顺序与窄屏布局重排验证。'
  - key: lx-engineering-policy
    basis: '凌霄版强制测试质量红线：自动化测试必须围绕用户可见行为与真实契约断言、保证用例严格隔离、严禁宣称纯 Mock 或纯截图证明真实集成通过，并严禁在网络路由回调中吞掉测试错误伪装成客户端取消。'
    boundary: '本条约束测试断言有效性与测试替身边界的真实性，不限定团队必须使用某单一品牌测试框架。'
verification:
  methods:
    - static
    - unit
    - browser
    - manual
  coverage: partial
  coverageSummary: '选择器查 it/test/describe .only（含 test.describe.only），提交进仓会被拦；Mock 边界、断言质量、测试隔离性查不到，仍靠评审与既有 unit/e2e 证据。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（.only 在测试文件命中）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - unit-test-ts
        - node-js-scripts
        - vue-sfc
      targetPaths:
        - tests/unit/contracts.test.ts
        - scripts/generate.mjs
        - examples/vue-nuxt/app/app.vue
  fixtures:
    - fixtures/lint/compliant/fe-test-002-no-only.test.ts
    - fixtures/lint/violations/fe-test-002-only.test.ts
  tests:
    - tests/unit/route-control.test.ts
    - tests/e2e/rule-explorer.real.spec.ts
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '核对测试断言聚焦用户可见文本、ARIA 角色、焦点落点、真实状态流转或真实数据契约，未紧耦合于私有内部字段或仅靠静态截图判定通过'
    - '核对每个测试用例独立初始化并回收全部副作用（临时目录、全局状态、监听器与拦截器），单跑、乱序或重复执行均稳定通过'
    - '核对真实浏览器 E2E 核心主流程走真实渲染与真实 HTTP 链路，使用 page.route() 或测试替身的故障注入用例已明确标注边界，未将 Mock 绿灯宣称为真实外部服务已联通'
    - '核对 Playwright 路由拦截回调未用宽泛 catch {} 吞掉夹具缺失、JSON 解析错误或载荷构造异常（仅当实际观测到客户端 requestfailed 且包含 ERR_ABORTED 证据时才视为客户端取消）'
exceptions:
  allowed: true
  summary: '自动化流水线中无法直连第三方付费接口或不可控外部沙箱时，允许在边界层使用经契约校验的测试替身，但必须明示替身范围，且严禁在路由拦截中吞掉测试错误或用纯截图冒充行为验证。'
  conditions:
    - '离线 CI 无法直连第三方支付网关、短信/邮件通道或外部收费 API 时，可在网络边界使用遵循真实接口 Schema 的契约替身，并在测试说明与交付报告中显式披露未联调真实外部服务'
    - '视觉回归截图比对可作为额外样式巡检手段与行为测试并行运行，但不得替代点击、表单、键盘与错误恢复的行为断言'
  approvalAndVerification: '需在测试套件文档与交付报告中明确列明真实链路测试与替身注入测试的边界（遵循 FE-AGT-001），并配备负向单测证明路由拦截工具不会吞掉自身异常。'
relatedRules:
  - FE-TEST-001
  - FE-AGT-001
  - FE-GATE-002
keywords:
  zh:
    - 用户可见行为断言
    - 测试隔离
    - Mock边界
    - 真实浏览器E2E
    - 禁止路由吞错
    - Playwright
  en:
    - user-visible assertions
    - test isolation
    - mock boundary
    - real browser e2e
    - route error handling
    - playwright
---

## 正文规定

1. **围绕用户可见行为与真实契约断言**：
   - 组件测试与端到端测试必须优先基于用户可感知的语义角色、标签、可见文本、ARIA 状态、焦点位置与真实接口响应契约编写断言（如 Playwright `getByRole`、`getByLabel`、`toBeFocused`、`waitForResponse`）；
   - 禁止仅通过检查组件私有变量、易碎的样式类名或只拍一张静态截图来宣称交互逻辑正确。
2. **保证测试用例严格隔离与可重复**：
   - 每个测试用例必须自行准备初始状态并在结束时清理自身副作用（临时目录、路由拦截、事件监听、浏览器存储与模拟时钟），严禁依赖测试用例之间的固定执行顺序或共享可变全局状态。
3. **严守单元、组件与真实浏览器 E2E 的 Mock 边界**：
   - **单元测试**：聚焦纯业务逻辑、契约解析器、状态控制器与边界错误处理，可使用最小化且符合真实契约的接口替身；
   - **真实浏览器 E2E 主流程**：必须运行于真实构建产物与真实浏览器环境，核心正常读取/浏览流程走真实同源 HTTP 或真实测试后端，**不得用全量网络 Mock 架空主流程**；
   - **可控网络拦截仅用于故障与时序注入**：使用 Playwright `page.route()` 注入 `500` 错误、断网、慢响应或乱序响应时，必须清晰隔离为专门的故障/时序用例，并明确标注替身边界；**严禁宣称纯 Mock 测试或纯截图测试已证明真实前后端集成联通**。
4. **严禁在网络路由拦截处理器中吞掉测试自身异常**：
   - 在 `page.route()` 等异步路由回调中处理客户端中止时，**严禁使用空 `catch {}` 将一切错误统一当作“客户端已取消”**；
   - 仅当结合浏览器 `requestfailed` 事件与 `request.failure()` 观测到真实的客户端中止证据（如 `net::ERR_ABORTED`）时，才允许将其归类为客户端主动取消；证据事件的到达时机不保证早于 `route.fulfill()` 抛错，判定前须异步等待同一请求的证据到达（带超时），不得在 catch 里同步查一次就下结论；任何文件读取失败（如 `ENOENT`）、测试载荷构造异常或无取消证据的 `route.fulfill()` 报错都必须如实向上传播并导致测试失败。

**按证据强度拆开一次验收。** 拦截请求返回错误可证明表单保留输入和重试可用。去掉拦截，发出真实请求，重新打开对象并核对返回版本，才能证明本次变更被服务端接受且可重新读取。验证持久化还要查约定的权威记录。

## 原因与典型错误后果

- **面向实现细节或纯截图测试**：只测内部状态字段会在重构时大面积脆弱误报，却发现不了按钮未绑定事件、DOM 隐藏遮挡或键盘无法聚焦；静态截图更是对点击、异步乱序与重试恢复完全盲区；
- **越界 Mock 掩盖真实缺陷**：在 E2E 中把所有接口全量 Mock 成手写假对象后，即使真实后端字段改名、静态资源路径 `404` 或 CORS/MIME 类型配置出错，测试依然一片绿灯；
- **路由回调静默吞错制造假通过**：本仓 `tests/unit/route-control.test.ts` 专门回归防护的典型事故便是——若测试辅助函数在 `page.route()` 内 `try { ... } catch { return; }`，当夹具 JSON 文件路径写错抛出 `ENOENT` 或载荷构造代码本身抛出异常时，错误会被吞掉并误判为“请求被客户端取消”，使整组异步故障测试彻底失效。

## 正例

```ts
// 1. 真实浏览器主流程验收（无网络 Mock，基于真实 HTTP 与用户可见行为断言）
import { expect, test } from '@playwright/test';

test('loads real rule detail via same-origin HTTP and updates visible heading', async ({
  page
}) => {
  const indexResp = page.waitForResponse(
    (res) => res.url().endsWith('/index.json') && res.status() === 200
  );
  await page.goto('/');
  await indexResp;

  const detailResp = page.waitForResponse(
    (res) => res.url().endsWith('/rules/FE-HTML-001.json') && res.status() === 200
  );
  // 合规：按角色与可见文本定位，不用 CSS 类名/id（data-* 仅在无语义锚点时作最后手段并注明）；
  // 定位须在页面上唯一，status/heading 多匹配时按可见文本或容器收窄，避免 strict mode 冲突
  await page.getByRole('button', { name: /FE-HTML-001/ }).click();
  await detailResp;

  await expect(page.getByRole('status')).toContainText('已加载 FE-HTML-001');
  await expect(page.getByRole('heading', { name: /FE-HTML-001/ })).toBeVisible();
});
```

```ts
// 2. 路由拦截防吞错：仅在观测到真实客户端 ERR_ABORTED 证据时判定中止，其余错误必须抛出
interface StrictRoute {
  request(): { failure(): { errorText: string } | null };
  fulfill(data: { status: number; body: string }): Promise<void>;
}

export async function fulfillStrictRoute(
  route: StrictRoute,
  buildPayload: () => { status: number; body: string },
  // 必须与本次请求绑定：调用方按 request 对象登记 requestfailed 观测并提供等待证据的函数
  // （如仓内 tracker 的 waitForAbortEvidence(request, 1500)），禁止全局布尔标记串到其他请求
  waitForAbortEvidence: () => Promise<boolean>
): Promise<'fulfilled' | 'aborted-by-client'> {
  // 载荷构造或夹具读取失败直接向外传播，绝不吞掉
  const payload = buildPayload();
  try {
    await route.fulfill(payload);
    return 'fulfilled';
  } catch (error) {
    // 合规：先异步等待同一请求的 requestfailed 证据到达（带超时，如 1500ms）再判定；
    // 同步查一次有竞态——证据未到时会把真实客户端中止误判为测试错误向上抛
    const observedAbort = await waitForAbortEvidence();
    const errText = route.request().failure()?.errorText ?? '';
    // 同一请求的双证据同时成立才归类为客户端中止；任一单独成立都向上抛
    if (observedAbort && errText.includes('ERR_ABORTED')) {
      return 'aborted-by-client';
    }
    throw error;
  }
}
```

## 反例

```ts
// 违规 1：全量 Mock 接口、固定 sleep 且只拍静态截图，却宣称端到端集成已验证
test('fake integration check', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    try {
      const body = buildBrokenFixture(); // 违规 2：此处抛错被下方 catch 静默吞掉！
      await route.fulfill({ status: 200, body });
    } catch {
      // 误将一切测试代码异常当作客户端取消，测试永远假绿
    }
  });

  await page.goto('/');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'proof.png' });
});
```

上述反例同时触犯多项红线：用全量 Mock 与单张静态截图代替真实 HTTP 与用户行为断言、依赖固定时间等待、并在路由拦截回调里用空 `catch` 静默吞掉了测试代码自身异常。

## 例外与不适用条件

- 当自动化测试环境出于安全或计费限制无法直连真实第三方外部服务（如银行支付网关、短信供应商）时，可在边界层接入符合真实接口 Schema 的契约替身，但必须明确声明该范围不属于真实外部联调验证。
- 真实后端要求分级：核心读取/写入主流程至少一条走真实同源 HTTP 或真实测试后端；其余流程可用受控契约替身，但须在用例与报告中明示替身边界，不得把替身结果表述为真实联调结论。
- 路由回调禁止吞掉测试自身异常以及禁止用纯截图替代行为断言**不设例外**。

## 检查方式与覆盖边界

让响应返回成功但回读仍是旧值作为反例。用同一对象和版本断言，故障用例应失败，正常对照通过。报告分别记录真实浏览器、替身数据、实际服务及未验证边界。

- **单元测试（`unit`）**：`tests/unit/route-control.test.ts` 对 `tests/e2e/route-control.ts` 执行负向与正向验证，证明文件缺失（`ENOENT`）、载荷构造抛错及无客户端取消证据的 `route.fulfill` 错误均会被严格传播，仅在观测到真实 `requestfailed` + `net::ERR_ABORTED` 时才归类为客户端取消。
- **真实浏览器测试（`browser`）**：`tests/e2e/rule-explorer.real.spec.ts` 在真实 Chromium 中不依赖网络 Mock 验证全量同源 HTTP 加载、检索筛选、键盘导航、焦点恢复与 `320px` 窄屏无溢出。
- **静态检查切片（`static`，`partial`）**：`it`/`test`/`describe` 的 `.only`（含 `test.describe.only`）由选择器拦截，提交进仓会被拦，正反例夹具在 `fixtures/lint/`。
- **人工评审边界（`manual`）**：Mock 边界、断言质量查不到；新业务用例是否存在隐性状态污染、过度 Mock 或交付报告夸大集成范围，仍需在代码评审中结合测试源码与交付证据核对。
