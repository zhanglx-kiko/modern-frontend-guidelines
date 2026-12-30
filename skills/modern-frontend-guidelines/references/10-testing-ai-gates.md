<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 18-20 自动化测试、AI 智能体协同与质量门禁

> 本切片由《现代前端开发手册（凌霄版）v1.0.1》唯一事实源自动生成，可完全离线使用。本文件共收录 **16** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-TEST-001` | 【参考】 | 18 | 使用可控 Promise 构造稳定的异步时序测试 | 单元测试 + 人工评审 |
| `FE-TEST-002` | 【强制】 | 18 | 自动化测试围绕用户可见行为与真实契约断言并严守 Mock 边界 | 静态检查 + 单元测试 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`） |
| `FE-TEST-003` | 【推荐】 | 18 | 按可能出错的位置选择测试层次 | 人工评审 |
| `FE-TEST-004` | 【强制】 | 18 | 用独立读回验证写入和重复副作用 | 人工评审 |
| `FE-TEST-005` | 【参考】 | 18 | 分开控制页面时钟和请求完成顺序 | 人工评审 |
| `FE-TEST-006` | 【推荐】 | 18 | 视觉回归基线当代码一样治理：同环境生成、逐张审、禁止在 CI 里自动更新 | 人工评审 |
| `FE-AGT-001` | 【强制】 | 19 | AI 交付必须区分已验证结果和未验证行为 | 人工评审 |
| `FE-AGT-002` | 【强制】 | 19 | AI 编写或修改前端代码前必须核对目标工程技术栈与既有设计体系 | 人工评审 |
| `FE-AGT-003` | 【强制】 | 19 | AI 生成前端界面必须补全真实交互、完整五态、键盘可用性与去装饰化文案 | 静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`） |
| `FE-AGT-004` | 【强制】 | 19 | 逐个追踪真实动作、数据来源和完成凭据 | 人工评审 |
| `FE-AGT-005` | 【强制】 | 19 | 先查复用和影响范围，再接受生成的改动 | 人工评审 |
| `FE-AGT-006` | 【强制】 | 19 | 让独立审核、授权修复与复验各有依据 | 人工评审 |
| `FE-AGT-007` | 【强制】 | 19 | 未投用项目经逐项确认后只维护当前基线，不保留旧版兼容 | 人工评审 |
| `FE-GATE-001` | 【强制】 | 20 | 自动化检查器映射必须由唯一事实源驱动并如实标注覆盖程度 | 单元测试 + 人工评审 |
| `FE-GATE-002` | 【强制】 | 20 | 质量门禁必须通过正反例夹具、有效配置探针与真实非零退出码防伪 | 单元测试 + 人工评审 |
| `FE-GATE-003` | 【强制】 | 20 | 把检查结果绑定到候选、范围和执行条件 | 人工评审 |

## 第 18 章 单元测试、组件测试与端到端测试

<a id="fe-test-001"></a>

### FE-TEST-001【参考】使用可控 Promise 构造稳定的异步时序测试

- **English**: Use controllable Promises to construct deterministic asynchronous ordering tests
- **Summary**: Reference pattern using a minimal deferred Promise helper wired into a controllable loader to drive production controllers deterministically in unit tests, while recognizing trade-offs with fake timers and Playwright network interception.
- **适用作用域**：宿主：node / browser / universal；阶段：test；语言：typescript / javascript（ES2022+ / TypeScript 6.0 (strict)）；场景：并发请求乱序、过期失败、加载态保护与 A-B-A 切换的单元测试；消除依赖固定 sleep 等待的脆弱异步测试
- **验证与门禁**：单元测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-ASYNC-001`、`FE-API-001`、`FE-AGT-001`

#### 正文规定

1. 验证异步竞态、过期结果保护、加载态交错与错误重试等对完成顺序敏感的行为时，推荐采用**可控 Promise（Deferred）**等确定性同步手段，显式编排每个请求的发出、挂起、完成或失败顺序，**避免使用不稳定的固定 `setTimeout` 猜测执行顺序**。
2. 构造可控异步测试时应遵循三项基本做法：
   - **真正连通可控加载器与生产控制器**：将每次调用创建的 `deferred.promise` 作为加载器返回值注入真实的生产状态控制器（如 `RuleExplorerController`），调用真实生产方法（如 `controller.selectRule(...)`），不得在测试中重写一份演示版控制器；
   - **显式观察顺序与中间态**：断言 A、B 的请求发出顺序；释放 B 并等待 B 结算后断言中间态；再释放迟到的 A 并等待 A 完全结算后，断言完成顺序与最终状态仍归属 B；
   - **按层级权衡实现方式**：纯状态/数据层优先用可控 Promise 验证无法取消或取消过晚的迟到响应；定时器/防抖逻辑优先用假时钟；真实浏览器交互与真实 HTTP 链路结合 Playwright `page.route()` 与 `waitForResponse` / `requestfailed` 验证。
3. 本条为**【参考】**级实践指南：可控 Promise 是一种经本仓验证清晰、零抖动的具体实现，**不得将其强制规定为所有项目的唯一异步测试手段**；确定性时序证明的强制力来自 `FE-ASYNC-001` 的验收要求，本条只提供实现方法，不单独施加强制。

#### 原因与典型错误后果

如果竞态测试依赖“让请求 A `setTimeout(100)`、请求 B `setTimeout(20)`，然后测试里 `sleep(200)`”，在 CI 高负载、冷启动或不同操作系统调度下极易发生：

- 偶发时序反转导致测试无故闪烁（flaky）；
- 实际测试里 A 在 B 发出前就已经返回，根本没有构造出乱序场景，测试却“绿灯通过”制造虚假安全感；
- 测试只断言“旧请求被调用了 `abort()`”就提前结束，没有验证取消过晚或底层不可取消时迟到数据是否真的被状态层拦住。

#### 正例

以下节选自本仓实际运行通过的 `tests/unit/deferred.ts` 与 `tests/unit/async-controller.test.ts`（调用生产控制器 `examples/rule-explorer/src/controller.ts` 的 `selectRule` 方法）：7 项时序验证中此处只展示乱序 1 项，其余见仓内测试文件；夹具由 `loadRealIndex` / `loadRealDetail` 从 `generated/explorer/` 读取真实 JSON，此处以调用形式标明来源，片段不可脱离仓内夹具独立运行。

```ts
import { RuleExplorerController } from '../../examples/rule-explorer/src/controller.js';
import type {
  RuleDataLoader,
  RuleDetailDocument,
  RuleIndexDocument
} from '../../examples/rule-explorer/src/types.js';
import { createDeferred, type Deferred } from './deferred.js';

interface RecordedRequest {
  readonly ruleId: string;
  readonly deferred: Deferred<RuleDetailDocument>;
  readonly signal?: AbortSignal;
}

// 1. 构造可控加载器：每次 loadRuleDetail 返回对应 deferred.promise（故意不因 abort 立即拒绝，模拟取消过晚）
function createControllableLoader(indexDoc: RuleIndexDocument) {
  const requests: RecordedRequest[] = [];
  const loader: RuleDataLoader = {
    async loadIndex(): Promise<RuleIndexDocument> {
      return indexDoc;
    },
    loadRuleDetail(ruleId: string, signal?: AbortSignal): Promise<RuleDetailDocument> {
      const deferred = createDeferred<RuleDetailDocument>();
      requests.push({ ruleId, deferred, signal });
      return deferred.promise;
    }
  };
  return { loader, requests };
}

// 2. 在测试中确定性编排：A 先发 -> B 后发 -> B 先成功 -> A 迟到成功 -> 断言发出顺序、完成顺序与最终状态
const indexDoc = loadRealIndex();
const detailA = loadRealDetail('FE-HTML-001');
const detailB = loadRealDetail('FE-CSS-001');
const { loader, requests } = createControllableLoader(indexDoc);
const controller = new RuleExplorerController(loader);
await controller.initialize();

const events: string[] = [];
const runA = controller.selectRule('FE-HTML-001').finally(() => events.push('A-settled'));
const runB = controller.selectRule('FE-CSS-001').finally(() => events.push('B-settled'));

// 确认发出顺序及 AbortController 优化已触发
expect(requests.map((r) => r.ruleId)).toEqual(['FE-HTML-001', 'FE-CSS-001']);
expect(requests[0]?.signal?.aborted).toBe(true);

// 先放行 B 并等待 B 结算
requests[1]?.deferred.resolve(detailB);
await runB;
expect(controller.getState().detail?.id).toBe('FE-CSS-001');

// 再放行迟到的 A 并等待 A 完全结算，断言 B 不被覆盖
requests[0]?.deferred.resolve(detailA);
await runA;
expect(events).toEqual(['B-settled', 'A-settled']);
expect(controller.getState().selectedRuleId).toBe('FE-CSS-001');
expect(controller.getState().detail?.id).toBe('FE-CSS-001');
expect(controller.getState().detailError).toBeNull();
expect(controller.getState().detailLoading).toBe(false);
```

#### 反例

```ts
// 反例：仅依赖固定时间等待猜测乱序，且未证明 A 晚于 B 结算，更未等待 A 真正完成
test('fragile race test', async () => {
  void controller.selectRule('FE-HTML-001'); // 内部假设 80ms 返回
  void controller.selectRule('FE-CSS-001'); // 内部假设 20ms 返回
  await new Promise((r) => setTimeout(r, 50)); // 此时 A 可能还没返回！
  expect(controller.getState().detail?.id).toBe('FE-CSS-001');
});
```

#### 例外与检查边界

- 涉及计时器、轮询、指数退避或防抖（debounce/throttle）逻辑时，假时钟比手工 Deferred 更贴合待测行为。
- 涉及真实浏览器渲染、真实 Fetch 管线、HTTP 状态码与 `AbortController` 协作时，应配合 Playwright `page.route()` 拦截器在真实浏览器中完成端到端验证。
- 若团队已有基于消息屏障、可控队列或 MSW 的确定性时序方案且能同样证明事件顺序与最终状态，无需强行替换为 `createDeferred`。

- **单元测试（`unit`）**：`tests/unit/deferred.ts` 提供零依赖 TypeScript 严格实现，`tests/unit/async-controller.test.ts` 使用该辅助函数对生产 `RuleExplorerController` 完成全部 7 项确定性时序验证。
- **人工评审边界（`manual`）**：评审者需核对测试是否真正等待旧请求完全结算、是否直接驱动生产实现，以及是否如实区分单元测试数据层证明与浏览器端到端证明。

#### 依据与边界

- TOOL · Vitest Guide — Testing Asynchronous Code（2026-12-27）。Vitest 异步测试指南（Testing Asynchronous Code）只支撑直接 await Promise 并断言异步结果这一基础做法；可控 Promise（Deferred）编排顺序是凌霄版工程实践，不由该指南背书。 Vitest 不强制单一异步控制手法；本条提供的 createDeferred 辅助函数是具体可选实现参考，并非唯一正确方式。
- TOOL · Playwright Documentation — Network（2026-12-27）。Playwright Network 文档支持通过 page.route() 拦截并手动控制真实浏览器网络响应放行时机，并配合 requestfailed 与 waitForResponse 观察客户端真实请求结果。 网络拦截适合真实浏览器端到端链路，而在纯逻辑/状态层验证无法取消或取消过晚的迟到响应时，可控数据加载器更直接且无抖动。
- TOOL · Playwright Documentation — Assertions（2026-12-27）。Playwright Assertions 文档倡导基于用户可见状态、角色与焦点的 web-first 自动重试断言，替代固定时间等待。 自动重试断言可降低 UI 渲染抖动，但仍须在控制层先证明预期的请求与响应先后顺序真实发生。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。本条定级为【参考】，是想给出一套可复用的确定性时序测试写法，支撑 FE-ASYNC-001 的严格验收，而不强迫所有业务项目只采用这一种测试工具。 允许项目根据测试层级选择可控 Promise、假时钟或 Playwright 路由拦截，但禁止仅靠不可控的固定 setTimeout 猜测竞态顺序。

#### 人工评审要点

- 确认异步竞态测试将可控 Promise 真正接入了数据加载器并驱动生产控制器，而非声明未连接的孤立变量
- 确认测试记录并断言了真实的请求发出顺序与响应完成顺序，并在旧请求完全结算后再断言最终状态
- 确认在浏览器层通过 Playwright 路由拦截验证时，不把测试代码自身异常吞掉伪装为客户端取消

---

<a id="fe-test-002"></a>

### FE-TEST-002【强制】自动化测试围绕用户可见行为与真实契约断言并严守 Mock 边界

- **English**: Assert user-visible behavior and real contracts with strict test isolation and mock boundaries
- **Summary**: Write isolated unit, component, and real-browser E2E tests asserting user-visible outcomes and genuine runtime contracts, forbid claiming screenshot-only or mocked checks prove real integration, and never swallow test errors inside route handlers.
- **适用作用域**：宿主：browser / node / universal；阶段：test / delivery；语言：typescript / javascript（ES2022+ / TypeScript 6.0 (strict)）；场景：单元测试、组件测试与真实浏览器 E2E 断言设计与用例隔离；Playwright 真实同源主流程验收与可控网络故障注入分层治理
- **验证与门禁**：静态检查 + 单元测试 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-TEST-001`、`FE-AGT-001`、`FE-GATE-002`

#### 正文规定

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

#### 原因与典型错误后果

- **面向实现细节或纯截图测试**：只测内部状态字段会在重构时大面积脆弱误报，却发现不了按钮未绑定事件、DOM 隐藏遮挡或键盘无法聚焦；静态截图更是对点击、异步乱序与重试恢复完全盲区；
- **越界 Mock 掩盖真实缺陷**：在 E2E 中把所有接口全量 Mock 成手写假对象后，即使真实后端字段改名、静态资源路径 `404` 或 CORS/MIME 类型配置出错，测试依然一片绿灯；
- **路由回调静默吞错制造假通过**：本仓 `tests/unit/route-control.test.ts` 专门回归防护的典型事故便是——若测试辅助函数在 `page.route()` 内 `try { ... } catch { return; }`，当夹具 JSON 文件路径写错抛出 `ENOENT` 或载荷构造代码本身抛出异常时，错误会被吞掉并误判为“请求被客户端取消”，使整组异步故障测试彻底失效。

#### 正例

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

#### 反例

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

#### 例外与检查边界

- 当自动化测试环境出于安全或计费限制无法直连真实第三方外部服务（如银行支付网关、短信供应商）时，可在边界层接入符合真实接口 Schema 的契约替身，但必须明确声明该范围不属于真实外部联调验证。
- 真实后端要求分级：核心读取/写入主流程至少一条走真实同源 HTTP 或真实测试后端；其余流程可用受控契约替身，但须在用例与报告中明示替身边界，不得把替身结果表述为真实联调结论。
- 路由回调禁止吞掉测试自身异常以及禁止用纯截图替代行为断言**不设例外**。

让响应返回成功但回读仍是旧值作为反例。用同一对象和版本断言，故障用例应失败，正常对照通过。报告分别记录真实浏览器、替身数据、实际服务及未验证边界。

- **单元测试（`unit`）**：`tests/unit/route-control.test.ts` 对 `tests/e2e/route-control.ts` 执行负向与正向验证，证明文件缺失（`ENOENT`）、载荷构造抛错及无客户端取消证据的 `route.fulfill` 错误均会被严格传播，仅在观测到真实 `requestfailed` + `net::ERR_ABORTED` 时才归类为客户端取消。
- **真实浏览器测试（`browser`）**：`tests/e2e/rule-explorer.real.spec.ts` 在真实 Chromium 中不依赖网络 Mock 验证全量同源 HTTP 加载、检索筛选、键盘导航、焦点恢复与 `320px` 窄屏无溢出。
- **静态检查切片（`static`，`partial`）**：`it`/`test`/`describe` 的 `.only`（含 `test.describe.only`）由选择器拦截，提交进仓会被拦，正反例夹具在 `fixtures/lint/`。
- **人工评审边界（`manual`）**：Mock 边界、断言质量查不到；新业务用例是否存在隐性状态污染、过度 Mock 或交付报告夸大集成范围，仍需在代码评审中结合测试源码与交付证据核对。

#### 依据与边界

- TOOL · Playwright Documentation — Assertions（2026-12-27）。Playwright 1.66.0 Assertions 官方文档明确倡导使用面向用户可见文本、ARIA 角色、属性与焦点的 web-first 自动重试断言，避免依赖易碎内部实现或固定 sleep。 Playwright Assertions 聚焦浏览器层断言机制；测试隔离纪律、真实主流程与 Mock 分界以及交付口径限制由凌霄版工程规则统一界定。
- TOOL · Playwright Documentation — Network（2026-12-27）。Playwright Network 官方文档提供 page.route() 拦截、waitForResponse 与 requestfailed 事件监听能力，可在真实浏览器中观测客户端发包、响应处理与真实取消证据。 路由拦截适合验证故障注入与异步时序，不得替代无 Mock 的真实同源/后端主流程验证，且拦截回调内不得吞掉测试代码自身异常。
- TOOL · Vitest Guide — Testing Asynchronous Code（2026-12-27）。Vitest 5.1.2 异步测试指南支持针对 Promise 结算、异常传播与纯逻辑边界编写毫秒级确定性单元测试。 纯 Node 或仿真 DOM 环境的单元测试无法替代真实浏览器渲染、真实 HTTP 请求、键盘焦点顺序与窄屏布局重排验证。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版强制测试质量红线：自动化测试必须围绕用户可见行为与真实契约断言、保证用例严格隔离、严禁宣称纯 Mock 或纯截图证明真实集成通过，并严禁在网络路由回调中吞掉测试错误伪装成客户端取消。 本条约束测试断言有效性与测试替身边界的真实性，不限定团队必须使用某单一品牌测试框架。

#### 人工评审要点

- 核对测试断言聚焦用户可见文本、ARIA 角色、焦点落点、真实状态流转或真实数据契约，未紧耦合于私有内部字段或仅靠静态截图判定通过
- 核对每个测试用例独立初始化并回收全部副作用（临时目录、全局状态、监听器与拦截器），单跑、乱序或重复执行均稳定通过
- 核对真实浏览器 E2E 核心主流程走真实渲染与真实 HTTP 链路，使用 page.route() 或测试替身的故障注入用例已明确标注边界，未将 Mock 绿灯宣称为真实外部服务已联通
- 核对 Playwright 路由拦截回调未用宽泛 catch {} 吞掉夹具缺失、JSON 解析错误或载荷构造异常（仅当实际观测到客户端 requestfailed 且包含 ERR_ABORTED 证据时才视为客户端取消）

---

<a id="fe-test-003"></a>

### FE-TEST-003【推荐】按可能出错的位置选择测试层次

- **English**: Choose a test boundary that can expose the failure
- **Summary**: Pair pure data cases with component, integration and browser checks for behaviors the lower layer cannot observe.
- **适用作用域**：宿主：node / browser；阶段：test；语言：any；场景：筛选分页、表单提示、弹窗键盘与跨页批量操作
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-TEST-002`、`FE-A11Y-001`、`FE-UX-005`

#### 正文规定

把失败写成用户可见的后果，再选择能使它发生的最低成本环境。用单测验证参数和集合，用组件验证事件、输入和错误关联，用集成测试验证真实适配器与契约，用浏览器验证布局、导航与焦点。只给关键跨层动作补贯通用例。

定位优先用角色、名称和标签。断言操作前的可区分状态，再验证变化和不应变化的邻项。窄屏除了检查文档宽度，还要操作末列、下一步和关闭入口。

#### 原因与典型错误后果

只断言数组长度不变，无法发现排序后选中了同名的另一人。模拟 DOM 的焦点切换也无法证明真实 Tab 顺序与遮挡。

#### 正例

```text
样本：两个同名客户 C7、C9，仅选 C9
单测 → 排序与翻页后提交集合仍为 [C9]
组件 → 表头混合选择状态随勾选改变
集成 → 请求携带 C9，逐项拒绝可见
浏览器 → 320px 用键盘进入确认框，反向循环、取消，还焦原行
```

#### 反例

```text
单测、组件和浏览器各断言“已选 1 项”
所有响应都由同一静态数组提供，未读请求体，也没有检查对象
```

#### 例外与检查边界

纯计算改动可以只用单测证明。涉及实际布局、焦点或网络集成时，缺少运行环境要明示未验证部分。

在隔离副本把身份改成行号，或让取消时丢失焦点。对应层必须因选错对象或焦点错误失败，恢复后重跑正常对照。

本仓样板不覆盖下游的分层设计与辅助技术体验，需核对项目用例及运行记录。

#### 依据与边界

- TOOL · Playwright Documentation — Assertions（2026-12-27）。浏览器断言可等待元素的可见性、焦点或属性达到预期。 真实读屏效果和业务状态仍需其他证据。
- OFFICIAL · W3C WAI — Evaluating Web Accessibility Overview（2026-12-27）。自动检查不足以确认完整可访问性。 测试分层是工程选择。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。为每种风险选择能观察其后果的测试，不按层数重复同一条成功断言。 纯计算改动可以只用单测证明。

#### 人工评审要点

- 逐个核实每条断言能观察到哪种错误
- 补查真实设备上未覆盖的行为
- 补查辅助技术（读屏等）的验证空白并明示未验证部分

---

<a id="fe-test-004"></a>

### FE-TEST-004【强制】用独立读回验证写入和重复副作用

- **English**: Check writes through independent observations
- **Summary**: Correlate the submitted operation with a fresh read, its version and downstream effects, including lost receipts.
- **适用作用域**：宿主：node / browser；阶段：test；语言：any；场景：新增、删除、审批、异步导出和操作回执丢失
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-API-002`、`FE-API-006`、`FE-TEST-002`、`FE-AGT-004`

#### 正文规定

先在授权隔离环境建立可区分的前置状态和无关对象。按需求独立写出预期，记录主体、资源、操作标识和旧版本。通过真实入口提交，再从可信读接口、新会话或获准的业务记录核对状态及关联影响。不得把提交参数原样当作期望回执，也不要只查同一份前端缓存。

分别覆盖明确拒绝、重复触发和已生效但回执丢失。操作标识（幂等键）由谁生成、重试时是否复用同一标识，须按接口契约在用例中写明并断言：同一提交意图重试复用原标识、新意图换新标识（协同 `FE-API-002`）。异步任务要区分受理、执行和终态，在约定窗口内等待可观察条件。未取得终态时只报告已观察阶段。测试结束仅按授权处理自己的数据。

#### 原因与典型错误后果

按钮只禁用了一次，服务端却可能收到重试。订单状态看似正确，仍有重复通知或重复扣减的风险。

#### 正例

```text
隔离样本：A 待审 v4，B 待审 v8。约定批准递增一版且只发一份通知
重复点击批准 A → 确认服务已完成，测试代理中断回执
重新进入 → A 已批准 v5，B 仍待审 v8
按操作标识查审计与通知 → 一次批准、一份通知
```

#### 反例

```text
拦截批准并返回成功 → 等待绿色提示 → 断言请求发出
结论：服务端仅批准一次，通知已经送达
```

#### 例外与检查边界

纯前端样板可以验证按钮、请求次数与恢复状态。没有服务端或业务授权时限于报告已观察的局部结果。

让真实测试服务返回已受理但最终拒绝的样本，另做一次正常批准。若两者都被测试判定批准，检查是否只读了提交响应或乐观缓存。

本仓没有业务审批与通知服务，需由接入方提供隔离环境的终态证据。

#### 依据与边界

- TOOL · Playwright · API testing（2026-12-27）。APIRequestContext 可用于核对浏览器操作后的服务端状态。 能读接口不代表有权在任意环境写入或读取底层数据。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。写入验收要求独立预期，分别核对对象、版本和业务副作用。 纯前端样板可以验证按钮、请求次数与恢复状态。

#### 人工评审要点

- 核对数据基线与授权环境对应
- 核对独立读回结果与写入终态对应
- 核对副作用计数（如重复提交次数）与预期对应

---

<a id="fe-test-005"></a>

### FE-TEST-005【参考】分开控制页面时钟和请求完成顺序

- **English**: Control the clock independently of network completion
- **Summary**: Install a page clock before timers are created and drive response order separately from debounce deadlines.
- **适用作用域**：宿主：node / browser；阶段：test；语言：any；场景：搜索防抖、会话倒计时、到期刷新和请求竞态
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-TEST-001`、`FE-ASYNC-001`

#### 正文规定

与 `FE-TEST-001` 的分工：001 用可控 Promise 编排请求完成顺序，本条用可控时钟验证防抖/截止等时间契约本身。时间本身是需求时，在应用创建计时器前安装可控时钟。注意 `page.clock.install()` 只是接管时钟、时间仍自然流动，并不暂停；要冻结时间须在打开页面后另调 `page.clock.pauseAt(...)`，否则真实耗时会混进防抖窗口，边界断言偶发失败。检查截止前、恰到截止和重新计时。测试框架的轮询断言适合等待可观察结果，不适合证明某个时刻之前从未发生过动作。

要验证乱序，先确认两个请求都已实际发出再释放响应。覆盖取消被忽略的迟到成功与失败。恢复时钟、路由和共享状态，避免影响后续用例。

#### 原因与典型错误后果

只填两次然后等待最终结果，可能第一次请求从未发出。这样的测试在删除代次保护后仍能通过。

#### 正例

```ts
// 测试设计片段（不可直接运行）：search 为搜索框定位器，sent 为请求层同步调度探针的记录数组，
// 网络回执另行控制。时钟必须在打开页面、应用创建计时器之前安装；
// install 后时间仍自然流动、不暂停，须 goto 后 pauseAt 到固定时刻再 fill，
// 否则 fill 与 runFor 之间的真实耗时会越过 300ms 防抖截止，空集断言偶发失败：
//   await page.clock.install({ time: new Date('2026-12-27T10:00:00+08:00') });
//   await page.goto('/search');
//   await page.clock.pauseAt(new Date('2026-12-27T10:02:00+08:00'));
// fill 触发 input 事件后防抖计时才开始；暂停后 fill 本身不推进时钟，299ms 断言才成立，
// 且每次 fill 后从该次输入重新计时（第二次 fill 会重置静默期）。
const search = page.getByLabel('搜索');
const sent: string[] = []; // 由探针在请求实际发出时同步 push 查询词
await search.fill('甲');
await page.clock.runFor(299);
expect(sent).toEqual([]);
await search.fill('乙');
await page.clock.runFor(299);
expect(sent).toEqual([]);
await page.clock.runFor(1);
expect(sent).toEqual(['乙']);
```

#### 反例

```ts
await search.fill('甲');
await search.fill('乙');
await page.waitForTimeout(1000);
expect(await results.count()).toBeGreaterThan(0);
```

#### 例外与检查边界

没有计时契约的查询用可控响应和自动重试断言即可。服务器过期判断需独立控制服务时间或使用专用测试数据。

将防抖改为立即执行或不清理旧定时器，检查第一个或第二个空集断言失败。对竞态另记录先发后至的完成顺序。

此处是测试设计片段，未在仓内接入带防抖契约的业务页面，片段不可直接运行，接入时须补齐时钟安装、探针注入与页面前置状态。

#### 依据与边界

- TOOL · Playwright · Clock（2026-12-27）。页面时钟须在使用受控计时 API 前安装。 它不改变服务器、测试进程和真实网络的时间。
- TOOL · Vitest Guide — Testing Asynchronous Code（2026-12-27）。测试要返回或等待异步工作。 运行器无法自动证明目标分支确实触发。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。分别证明触发时间、实际发出与回执归属。 没有计时契约的查询用可控响应和自动重试断言即可。

#### 人工评审要点

- 检查时钟覆盖的宿主、测试隔离及证明确实发生的事件。

---

<a id="fe-test-006"></a>

### FE-TEST-006【推荐】视觉回归基线当代码一样治理：同环境生成、逐张审、禁止在 CI 里自动更新

- **English**: Govern visual regression baselines like code
- **Summary**: Generate screenshot baselines in the same environment that compares them, review every baseline change, and never auto-update snapshots in CI to make a run green.
- **适用作用域**：宿主：node / browser；阶段：test / delivery；语言：any；场景：设计系统组件库、营销页、关键表单页的样式回归巡检；改了全局样式或升级 UI 库后，想知道哪些页面长相变了
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-TEST-002`、`FE-TEST-003`、`FE-TEST-005`、`FE-GATE-003`

#### 正文规定

视觉回归最容易烂尾的方式，是基线越攒越多、失败越来越频繁，最后大家形成肌肉记忆：红了就跑一遍 `--update-snapshots`，绿了就合并。这样的基线什么都拦不住，还白占评审时间。本条管的不是怎么截图，而是基线怎么治理才值得留。先说清定位：截图比对是样式巡检，补的是「长相变了没人发现」这个洞，它替代不了点击、表单、键盘这些行为断言（见 FE-TEST-002），页面能截图不等于页面能用。

1. **选值得建基线的面，别全站截图。** 优先给稳定且改坏了代价高的面建基线：设计系统组件的各状态、关键表单页、营销落地页、不同断点与主题下的布局。每个基线都要能回答「它红了说明什么坏了」；答不上来的整页截图只会制造噪声。截图前先用行为断言确认页面到了预期状态（标题可见、数据加载完），否则截到的是加载骨架屏，基线从出生就是错的。
2. **生成基线的环境就是比对的环境。** 字体渲染、抗锯齿在不同操作系统上不一样，Playwright 的基线文件名带平台后缀正是这个原因。基线在哪个环境生成，就在哪个环境比对——通常是 CI 的容器镜像。本地 macOS 上生成的图不要提交去覆盖 CI 的 Linux 基线；要在本地更新，就用与 CI 相同的容器跑。升级浏览器或 Playwright 版本后基线可能整批漂移，这类更新要单独成批、说明原因，不要混在功能改动里顺手刷掉。
3. **先把页面变确定，再谈阈值。** 动态内容按顺序处理：数据用固定夹具或拦截请求给死，时间用时钟固定（见 FE-TEST-005），语言、时区、视口写死在用例配置里，动画显式关掉（`animations: 'disabled'` 写明，不靠工具默认值），字体等加载完成再截。实在固定不了的区域（第三方头像、广告位等；相对时间先固定时钟，固定不了再遮）用 `mask` 最小范围遮罩，被遮住的内容另用行为断言覆盖，别一遮一大片把自家界面也遮没了。阈值是最后一道：`threshold` 管单像素色差容忍，`maxDiffPixels`/`maxDiffPixelRatio` 管不同像素的量，两者不是一回事。放宽阈值须逐例写明理由；把比例放到百分之几来「治抖动」，等于宣布小面积错位、文字重叠这类真问题也不用报了。
4. **基线更新是代码变更，要逐张审。** 界面有意改版时，只对受影响的用例跑 `--update-snapshots`（限定文件或用例名），更新出的图随 PR 一起评审，评审者要真的看 diff 图，而不是看文件名点头。**禁止在 CI 里自动更新基线把失败变绿**——那等于让被测对象自己批准自己。新增用例首次生成基线也要走评审：第一张图若截错了状态，后面所有比对都在跟错误对齐。基线文件进版本库，与用例同仓同审。
5. **抖动要治根，隔离要带期限。** 偶发失败先查原因：数据没固定、动画没关、字体晚到、环境不一致，多数抖动都出在这里。查不清的可以临时隔离，但要写明负责人和恢复期限，到期没恢复就删用例或降级为手动巡检，不许长期挂着「已知抖动」让所有人习惯性忽略红色。用重试把视觉用例跑绿同理：重试能掩盖真回归，视觉比对的失败应保留 diff 图供人判断。

#### 原因与典型错误后果

最典型的烂尾路径：基线在各自电脑上生成，CI 上天天因字体差异报红，团队把阈值一再放宽，最后真把按钮挤出屏幕的改动也顺利通过。另一种是 CI 里加了自动更新基线的步骤，流水线永远绿，视觉回归变成生成截图的仪式。还有基线从不评审：某次更新把空白页截成了基线，之后页面真白了反而「与基线一致」。

#### 正例

```ts
import { test, expect } from '@playwright/test';

// 视口、语言、时区在 playwright.config 的桌面 project 中写死，本例不重复设置
test('订单确认页在桌面视口下的长相', async ({ page }) => {
  // 时间与数据先固定，页面才有确定的长相可比
  await page.clock.setFixedTime(new Date('2026-12-27T10:00:00+08:00'));
  await page.route('**/api/orders/42', (route) =>
    route.fulfill({ json: { id: 42, total: '128.00', status: '待支付' } })
  );
  await page.goto('/orders/42/confirm');

  // 先确认页面到了预期状态再截图：标题可见不够，还要断言数据已加载完，
  // 否则带标题的骨架屏也能成为基线；空白页同样不该有机会成为基线
  await expect(page.getByRole('heading', { name: '确认订单' })).toBeVisible();
  await expect(page.getByText('128.00')).toBeVisible();
  await expect(page.getByText('待支付')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveScreenshot('order-confirm-desktop.png', {
    animations: 'disabled',
    // 第三方头像固定不了才遮罩，只遮这一小块；该区域无语义锚点，故用 testId 定位并在此注明
    mask: [page.getByTestId('user-avatar')],
    // 理由：金额区抗锯齿在 CI 容器内仍有零星像素抖动，0.1% 只容忍这类噪声，
    // 小面积错位/文字重叠的差异远大于此，仍会被报出来
    maxDiffPixelRatio: 0.001
  });
});
```

更新基线时限定范围并逐张看图：

```bash
# 只更新受影响的用例，更新出的图随 PR 评审，不在 CI 里跑这条命令
npx playwright test tests/visual/order-confirm.spec.ts --update-snapshots
```

#### 反例

```yaml
# CI 里自动更新基线：失败被当场改成新基线，流水线永远绿
- run: npx playwright test --update-snapshots
- run: npx playwright test
```

```ts
// 真实数据、真实时间、不关动画，再用大阈值压住抖动：
// 小面积错位和文字重叠从此都不会被报出来
await page.goto('/dashboard');
await expect(page).toHaveScreenshot({ maxDiffPixelRatio: 0.05, threshold: 0.9 });
```

#### 例外与检查边界

画布绘图、地图、视频帧、WebGL 这类像素天生不稳定的区域，可以遮罩或不建基线，改用状态与行为断言证明它工作正常。第三方嵌入（广告、客服窗）固定不了时遮罩其区域，但范围要最小。还在快速改版的探索期页面不必急着建基线，天天变的长相建了也只是天天更新；等它稳定下来再补，并记下补建时点。

故意改一处全局样式（如按钮内边距），对应基线用例应失败且 diff 图能指出位置；改回去应恢复绿。翻最近一次基线更新的 PR：范围是否只含受影响用例、每张 diff 是否有人看过、阈值放宽有没有写理由。在与 CI 不同的操作系统上跑同一用例，确认团队不会拿本地生成的基线覆盖 CI 的。

本仓未建视觉回归基线，生成环境一致性、评审习惯与阈值口径须在目标项目以真实 CI 运行验收；本条以 Playwright 为例，其他截图工具的等价机制按同一治理口径套用。

#### 依据与边界

- TOOL · Playwright Documentation — Visual comparisons（2026-12-27）。Playwright Test 用 expect(page).toHaveScreenshot() 做视觉比对，首次运行生成参考截图、后续运行与参考比对；浏览器渲染随宿主 OS、版本、设置、硬件、电源与无头模式变化，官方要求在生成基线的同一环境中运行比对；基线文件名带浏览器与平台后缀，不同浏览器与平台需要各自的基线；--update-snapshots 用于更新参考截图，threshold 定义单像素色差容忍、maxDiffPixels/maxDiffPixelRatio 定义可接受的不同像素数/比例，animations='disabled' 停用动画，mask 遮罩指定元素区域。 Playwright 文档说明工具机制，不规定选哪些页面建基线、阈值取多少、谁审批基线变更；截图比对只能发现像素差异，不能证明交互与业务行为正确。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。基线变更须随代码评审逐张看图，更新范围限定在受影响用例；禁止在 CI 中自动更新基线把失败变绿；动态内容优先固定数据与时钟、其次最小范围遮罩，阈值放宽须逐例说明理由；抖动用例隔离须带期限与负责人。 画布、WebGL、第三方嵌入等天生不稳定的区域可遮罩或改用行为断言；探索期页面不必建基线，稳定后再纳入。

#### 人工评审要点

- 故意改一处全局样式，确认对应基线用例失败且 diff 图能看出改动位置
- 检查最近一次基线更新的评审记录：更新范围是否只含受影响用例、每张图是否有人看过
- 在与 CI 不同的操作系统上跑同一用例，确认团队清楚基线按平台区分、不会拿本地生成的图覆盖 CI 基线

---

## 第 19 章 AI 智能体协同编码专项

<a id="fe-agt-001"></a>

### FE-AGT-001【强制】AI 交付必须区分已验证结果和未验证行为

- **English**: AI deliverables must clearly separate verified outcomes from unverified behaviors
- **Summary**: Require AI coding agents to choose and report applicable verification according to actual change impact, disclose failed, unexecuted and not-applicable items, and never use screenshots or mocks as proof of unverified runtime or external behavior. Fix acceptance criteria up front, prove failures and final effects against independent expectations, then recheck affected paths and close by evidence at each stage.
- **适用作用域**：宿主：universal；阶段：delivery / test；语言：any；场景：AI Coding Agent 代码变更交付、缺陷修复与自检报告；独立技术审核交接与回归验收
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-TEST-001`、`FE-A11Y-002`、`FE-AGT-006`、`FE-GATE-003`、`FE-TEST-004`

#### 正文规定

按受影响路径选择验证等级。T0 只改非行为文字或文档，核对差异、格式和相关链接。T1 只影响内部计算或类型，做相关单测和静态、类型检查。T2 改变可见状态、样式、语义、交互或请求，补相关测试和真实浏览器操作。T3 涉及权限、安全、文件、并发、支付、非幂等或持久写入，在适用检查上补隔离依赖或独立回读。多项命中取最高等级，项目已有门禁继续生效。

AI Coding Agent 在交付前端改动时，**必须如实区分已验证结果与未验证行为**。

1. **按影响报告验证**：先按本次变更选择最低充分验证等级，再报告所有适用检查（如格式、静态、类型、单元、构建、真实浏览器或隔离依赖）的实际命令与结果。不得把每项都写成每轮必跑，也不得以较低等级绕过实际影响。未执行、失败和不适用项须按其重要性披露，不得用“构建成功”或“测试数量通过”笼统替代必需的交互验收。
2. **禁止用静态截图证明交互正确**：一张页面正常渲染的截图只能说明初始静态画面未明显破损，**不能证明**按钮点击、表单防误提交、异步乱序保护、重试恢复或焦点流转逻辑正确。
3. **禁止用 Mock 结果冒充真实外部服务已联通**：使用网络拦截、内存替身或静态本地数据时，必须明确写明测试替身边界，不得宣称真实后端接口、认证网关或外部第三方服务已完成联调。
4. **明确披露失败项、未执行项与不适用项**：对本轮出现的失败和影响验收结论的缺证项（如约定的真机、读屏器或远端 CI 未执行），必须明确归类为“未通过”“未验证”或“不适用”，并注明具体原因。与本次结论无关的检查无需逐项列空表。
5. **交互验收给出可复验操作与可观察结果**：宣称某交互已验证时，必须写明执行的命令、触发的操作步骤以及断言的可观察页面结果或状态，使独立审核负责人可直接复跑核对。

**审核与验收流程的唯一出处是 `FE-AGT-006`**（独立审核、根因编号、关闭条件与复审规则），本条只负责验证分级与交付披露，不再重复审核流程；证据绑定细节见 `FE-GATE-003`，写入终态核对见 `FE-TEST-004`。分级交叉情形按实际影响取最高：例如只改样式但同时改变请求参数或可见状态语义，按 T2 而非 T1；只改内部计算且不改变任何可见输出与请求，按 T1。

例如，用户先筛选甲，再筛选乙。让乙的响应先到，保存实际返回顺序。页面必须保留乙的结果。检查请求参数、可见行、选中项和后续导出。若只用拦截模拟乱序，结论限于前端的响应处理。

#### 原因与典型错误后果

AI 编码工具在缺乏严格证据约束时，常见“乐观总结”幻觉：只跑了 `vite build` 就声称“页面交互与响应式完全正常”，只检查了 `aria-live` 属性就宣称“无障碍读屏器体验完美”，看到 Mock 测试全绿就汇报“后端接口联调通过”，甚至把模板中的示意数字直接复制到真实交付报告里。这类失真报告会直接误导审核者与上线决策，把严重缺陷漏入主干甚至生产环境。

#### 正例

以下为一份**参数化交付报告模板**（所有 `<...>` 均为必须替换为当轮真实命令输出的占位符，严禁照抄占位符或历史数字作为真实报告）。只保留本次适用的验证项，说明未执行或不适用项的理由：

```markdown
### 交付验证摘要（合规模板 — 须替换为本轮实测值）

- **验证等级与选择依据**：`<T0–T3 及与本次实际影响的对应关系>`
- **本次适用的验证项**：`<只列本轮实际需要的命令、退出码和结果，例如格式、静态、类型、单测、构建、浏览器或隔离依赖>`
- **失败项（如有）**：`<无；或如实列出未解决失败及复现命令>`
- **未验证项（如实披露）**：`<列出可能影响结论的未执行项及原因>`
- **不适用项（如实标注）**：`<说明不适用的检查及理由>`
```

已填实的合格报告示例（数字为示意，实际报告须换成本轮实测值）：

```markdown
### 交付验证摘要

- **验证等级与选择依据**：T2——改动筛选栏可见状态与请求参数，未涉及写入与权限。
- **本次适用的验证项**：`npm run verify:rules` 退出码 0（128 条）；相关单测 14 项通过；真实浏览器中筛选甲→乙乱序放行，页面保留乙的结果，旧错误提示已清除。
- **失败项**：无。
- **未验证项**：真实读屏器未执行（无设备），仅核对了 role 与焦点顺序，不宣称读屏体验已验证。
- **不适用项**：服务端终态回读不适用——本轮无写入。
```

#### 反例

以下为典型违规交付报告示例（禁止出现）：

```markdown
### 交付报告（违规示例 — 严禁模仿）

- 已完成全部开发并通过 `npm run build`，所有搜索、筛选、乱序防覆盖、错误重试与键盘无障碍功能均已完美工作！
- 已兼容 Chrome 111+、Edge 111+、Firefox 114+ 与 Safari 16.4+ 全部浏览器。
- 附上首页截图一张，证明所有表单与状态提示交互无误。
- 已接入完整 API 与 CI 质量门禁，全面通过 WCAG 2.2 认证。
```

上述反例同时犯了多项严重错误：用构建和单张静态截图冒充交互验收、遗漏独立格式与静态检查结果、把编译目标夸大为多浏览器实测兼容、把 DOM 属性检查夸大为完整 WCAG 认证、把本地离线配置文件夸大为远端 CI 已实跑通过。

#### 例外与检查边界

- 本条针对 AI 交付真实性**不设豁免**。
- 当任务属于纯文档修订且未改动前端源码时，可将浏览器测试等标为“不适用”或“未执行（本轮仅文档修订）”，前提是如实说明原因且不得将其标为“已通过”。

- **仅人工审核（`manual-only`）**：本条无法依靠 ESLint、Stylelint 或 TypeScript 编译器自动验证。独立技术审核负责人通过对照交付报告、实际命令复跑结果、测试源码断言与工作区文件差异，核查每条结论是否真实可追溯。

#### 依据与边界

- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。本条属于《现代前端开发手册（凌霄版）》自主制定的 AI 工程治理强制条款，不冒充 W3C、WHATWG、ECMA 或任何框架官方标准。 约束 AI 协同交付口径与验证证据披露；不替代团队自身代码评审与线上发布审批制度。

#### 人工评审要点

- 核对原问题编号、候选、独立预期、可观察终态、受影响回归和本阶段关闭证据
- 核对适用验证范围是否按变更影响确定，列出对应实际命令与结果，且未把所有检查写成每轮必跑
- 核对是否明确区分“已通过”“未通过”“未验证”“不适用”，没有把未运行项、跳过的用例、模板占位数字或计划中能力写成通过
- 核对宣称交互已验证时是否给出具体操作步骤与可观察断言，而非只附一张静态截图
- 核对是否把 Mock/拦截结果误写为真实外部后端已联通，或把构建目标误写为多浏览器实机兼容

---

<a id="fe-agt-002"></a>

### FE-AGT-002【强制】AI 编写或修改前端代码前必须核对目标工程技术栈与既有设计体系

- **English**: AI agents must verify target repository stack, versions, and design system before coding
- **Summary**: Require AI coding agents to inspect the target repository package manager, lockfile, framework versions, component library, and design tokens before writing or editing frontend code, forbidding stack guessing or introducing parallel systems.
- **适用作用域**：宿主：universal；阶段：authoring / delivery；语言：any；场景：AI Coding Agent 接手既有前端项目实施需求开发、缺陷修复与界面改版；通过项目 AGENTS.md 与 Agent Skill 引导改动前环境核对（Step-0）
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-AGT-005`、`FE-API-004`、`FE-AGT-001`、`FE-AGT-003`、`FE-CMP-002`、`FE-ENG-001`、`FE-AGT-007`

#### 正文规定

AI Coding Agent 在编写、重构或修复任何前端业务代码之前，**必须先完成改动前环境核对（Step-0）**，以目标仓库真实文件、实际运行版本及有效业务契约为依据，禁止凭猜测或默认偏好直接动笔：

1. **核对包管理器、锁文件与运行环境**：
   - 先读取目标根目录及子工程的 `package.json`、实际锁文件（`package-lock.json` / `pnpm-lock.yaml` / `yarn.lock` / `bun.lock`）以及 `engines` / `.nvmrc` / `packageManager`；
   - 严格沿用项目既定包管理器与脚本命令，**未经项目所有者明确批准不得新增第三方依赖、升级主版本或替换锁文件**。
2. **核对框架主版本、编译配置与渲染边界**：
   - 读取 `tsconfig*.json`、构建配置、Lint 配置与真实入口源码，明确项目所处框架及版本（例如原生 TypeScript、React、Vue、Angular、Svelte、Next.js App Router、Nuxt、SvelteKit；具体版本一律以目标仓库锁定文件为准，此处不列版本号以免过期误导）、渲染模式（CSR / SSR / SSG）及浏览器基线；
   - 信息缺失时按保守兼容方式处理，禁止擅自假设目标环境为最高版本，亦不得在旧版或异构项目中套用不兼容的 API。
3. **盘点并复用既有组件库、请求封装与设计变量**：
   - 改动 UI 或新增功能前，先检索仓库既有基础组件、表单控件、状态/API 封装与 CSS 自定义属性（design tokens）；
   - **必须优先复用既有组件与设计变量，严禁私自引入第二套组件库、额外 CSS 原子化框架或在业务样式中硬编码一套脱离主题变量的平行色板与间距体系**；
   - 不应在未核对现有组件的前提下复制一份仅改了类名或颜色的平行封装（如并存 `SearchInput`、`NewSearchInput`、`CustomSearchBox`）；平行封装会让已修复好的焦点管理、键盘支持与 `320px` 重排在新建组件中全部退化。确需新建时在评审中说明差异（既有组件缺失所需无障碍语义或定制交互、且强行加分支会破坏原组件清晰度时，允许新建专用组件并说明未复用原因）。
4. **对照后端契约**。从页面调用追到适配器、生成类型和当前接口定义，核对权限、单位、空值、枚举与写入回执。遇到冲突列出双方路径和待裁决字段，不能偷偷补默认值让页面看起来正常。
5. **守住工作区与指令文件边界**：
   - 优先阅读目标仓库的 `AGENTS.md` 与已配置的 Agent Skill 约束；改动前检查现有工作区差异，不覆盖或清理他人未提交代码。

**用一个真实任务决定复用范围。** 接到“给详情页加删除确认”时，先找列表页已有弹窗，核对标题关联、危险动作、等待中防重、失败保留和关闭还焦。只差按钮文字时传入文案。需要不同权限或批量部分成功时，把业务分支放在调用方。未投用项目只维护当前基线的触发式约定见 `FE-AGT-007`，与 Step-0 分开，不得凭猜测启用。

#### 原因与典型错误后果

AI 智能体若跳过环境核对而凭“常见模板”直接生成代码，极易制造难以收拾的工程污染：

- 在原生 CSS 变量驱动的工程里擅自引入 Tailwind 类名或大段内联样式，形成互相打架的两套主题体系，暗黑模式与响应式断点全面失效；
- 在使用 `pnpm-lock.yaml` 的仓库里直接执行 `npm install`，引入冲突的 `package-lock.json` 并污染工作区；
- 在 React 项目里引入与主版本冲突的旧版状态库，或在原生 TypeScript 演示工程中偷偷装入额外 UI 框架，造成包体积激增、风格割裂与高昂评审返工成本。

#### 正例

```markdown
### AI 改动前环境核对记录（Step-0）

- **包管理器与锁文件**：根目录存在 `package-lock.json` 与 `engines.node: "^24.15.0"` -> 仅使用 `npm`，不新增依赖。
- **技术栈与渲染模式**：读取 `package.json` 与 `examples/rule-explorer/src/main.ts`，确认为无框架 TypeScript 6.0 strict + Vite 8 客户端应用。
- **既有设计变量与控件**：读取 `examples/rule-explorer/src/styles.css`，复用既有 `--bg-surface`、`--border-hairline`、`--accent-primary`、`--text-primary` 与 `.btn-secondary` 样式；间距沿用该文件中的 `gap: 0.5rem`、`padding: 0.45rem 0.875rem` 等直接声明，不新建平行变量体系。
```

```css
/* 正例：直接复用项目既有语义化设计变量，保持视觉、焦点轮廓与主题一致 */
.rule-reset-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.45rem 0.875rem;
  /* 不带硬编码回退值：token 缺失应暴露为问题，而不是被回退色掩盖 */
  background-color: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-primary);
}
```

#### 反例

```ts
// 违规：未核对目标工程为原生 TS + 既有 CSS 变量体系，擅自引入新依赖、硬编码平行色板并绕开项目既有封装
import axios from 'axios'; // 原仓库未使用 axios，却私自新增依赖
import 'bootstrap/dist/css/bootstrap.min.css'; // 引入与原设计体系冲突的第二套样式库

export async function loadRules(): Promise<unknown> {
  const res = await axios.get('/index.json');
  return res.data;
}

export function renderCard(title: string): string {
  // 硬编码平行色值与字体，无视原主题 CSS 变量与既有按钮组件
  return `<div style="background:#1e293b;color:#f8fafc;padding:19px;border-radius:14px">${title}</div>`;
}
```

上述反例在未核对仓库现状的情况下引入了重复网络库与平行 CSS 框架，并用硬编码内联色值彻底破坏了原工程的设计一致性与依赖纪律。

#### 例外与检查边界

- 全新空白仓库（尚无 `package.json`、组件或设计变量）允许在向项目所有者确认选型后创建初始技术栈与设计变量基线。
- 经过项目所有者正式授权的技术栈升级或设计系统迁移任务，可在授权边界内引入目标新体系并按计划清退旧体系，但仍须在动手前核验现状并写清迁移范围。
- 未投用项目只维护当前基线是触发式约定，不是默认例外，见 `FE-AGT-007`；未逐项确认前不启用。

- **仅人工审核（`manual-only`）**：是否盲猜技术栈、是否复用既有组件与设计变量属于跨文件工程语义判断，需在代码评审中核对 `package.json`、锁文件变化、样式源码与 AI 交付说明中的环境核对记录。

#### 依据与边界

- OFFICIAL · Agent Skills Open Specification（2026-12-27）。Agent Skills 开放规范只支撑 SKILL.md 元数据与 references/ 渐进披露的文件组织方式；Step-0 环境核对的强制要求是凌霄版工程治理决策（见下一来源），不由该规范背书。 Agent Skills 规范定义技能目录与渐进披露结构，不规定具体前端框架或样式方案；编码前强制核查包管理器、框架版本、既有组件与设计变量并禁止引入平行体系属于凌霄版治理要求。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版 AI 协同强制条款（Step-0 环境核对）：在动笔编写或修改前端代码前核实目标工程真实配置与设计系统，是防止错套技术栈、破坏锁文件与拼凑平行样式体系的首要防线。 本条规范 AI 协同开发的准备与复用纪律，不限制项目所有者经正式技术评审后主动发起的框架升级或设计体系迁移。

#### 人工评审要点

- 核对变更未擅自更换目标仓库既有包管理器或生成第二份冲突锁文件，也未未经批准新增冗余第三方 UI 库或样式依赖
- 核对新增与修改代码匹配目标仓库实际锁定的框架主版本、TypeScript 严格配置与渲染模式（CSR / SSR / SSG），未混入其他框架惯用法或未支持的语法
- 核对界面改动优先复用了既有基础组件、请求封装与 CSS 设计变量（design tokens），未在局部硬编码平行色板、间距或另起第二套样式体系
- 核对改动严格限定在任务范围内，未顺手覆盖、回滚或格式化无关模块与他人的未提交工作区内容

---

<a id="fe-agt-003"></a>

### FE-AGT-003【强制】AI 生成前端界面必须补全真实交互、完整五态、键盘可用性与去装饰化文案

- **English**: AI-generated UI must deliver real interactions, all five UI states, keyboard accessibility, and functional copy
- **Summary**: Require AI-generated frontend interfaces to wire genuine event handlers and state transitions, implement loading/normal/empty/error/recovery states, ensure keyboard accessibility and focus continuity, strip decorative filler copy, and forbid dead buttons or fake saves.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime / delivery；语言：html / css / javascript / typescript；场景：AI Coding Agent 生成或改造表单、列表、检索面板、配置页与弹窗界面；拦截“表面完整但点击无效”的空壳 UI、虚假保存提示与堆砌式装饰文案
- **验证与门禁**：静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-AGT-004`、`FE-AGT-005`、`FE-AGT-001`、`FE-AGT-002`、`FE-UX-001`、`FE-UX-002`、`FE-A11Y-001`

#### 正文规定

AI Coding Agent 生成、补全或改版前端用户界面时，必须交付**真实可运行、状态齐全、键盘可达且文案克制**的完整实现：

1. **禁止无动作按钮与虚假保存**：
   - 界面上呈现的每一个按钮、表单提交、筛选器、重置与关闭控件都必须通向可核实的结果。先检查原生默认行为、委托处理器和框架动作，不能仅据元素没有显式事件属性下结论；**禁止交付未绑事件、空函数 `() => {}`、仅打印 `console.log` 或永远停留在 `TODO` 的无动作按钮**；
   - 保存、提交、删除等写操作必须在真实异步请求或持久化返回成功结果后，才允许标记最终成功。乐观界面须区分待确认、已拒绝和结果未知；**严禁在未发起真实请求或忽略失败响应的情况下弹出“保存成功”提示**。若某项功能当前没有后端或数据源支撑，不得渲染假装可用的按钮。
2. **完整覆盖界面五态**：
   - 对涉及数据拉取、筛选或异步提交的流程，必须逐项核对五态，完整实现业务可达的状态及转换，说明不适用项：
     - **加载中（Loading）**：清晰告知正在加载，防止重复误提交或无反馈冻结；
     - **正常态（Ready）**：准确呈现目标数据与主操作；
     - **空态（Empty）**：区分“当前条件无匹配结果”与“业务尚无数据”，提供清空筛选或新建等明确指引；
     - **失败态（Error）**：明确告知失败原因摘要，不伪装成空列表，并尽量保留必要输入/筛选上下文；
     - **恢复态（Recovery）**：提供无需刷新整页的重试或条件重置按钮，并在恢复成功后彻底清除旧错误提示。
3. **内置基础键盘可访问性与合理焦点**：
   - 核心交互优先使用原生 `<button type="submit|button|reset">`、`<a href>` 与显式关联 `<label>` 的表单控件，确保支持自然 `Tab` 导航、`Enter`/`Space` 激活、无键盘陷阱与可见 `:focus-visible` 焦点轮廓；
   - 按紧急程度选用 `role="status"`、`role="alert"` 或等效语义暴露异步加载、保存结果与错误提示，且状态更新不得无故抢占用户正在输入或浏览的焦点。
4. **坚持去装饰化功能文案**：
   - UI 文案只服务于明确任务、字段含义、操作后果、状态变化与错误恢复；
   - 删除堆砌的营销口号、重复性副标题、无意义徽章与“祝贺/极致体验”类废话；不得靠不断追加冗长说明文字去掩盖糟糕的布局或模糊的按钮命名。

5. **区分真实结果与演示数据**。接口未接通时，明确标示样本来源、覆盖分支和缺失能力。请求失败后禁止回填固定排名、库存或交易记录冒充实时结果。演示开关不得悄悄改变正式环境的失败路径。只在任务有对应状态时展示，例如单次保存不需要虚构“空列表”，恢复可以是从错误返回加载再进入正常或空态的动作。
6. **审核意见给出操作和后果**。例如“320 像素下确认键被遮住，键盘无法到达”可以复现。单纯偏好另一种卡片样式应列为建议。检查既有组件、主题和移动端约束，保留必要的单位、费用、风险及撤销条件。

#### 原因与典型错误后果

AI 界面生成最常见的质量陷阱是“第一眼好看，上手即崩”：

- 界面摆满“导出 CSV”“保存偏好”“高级筛选”等按钮，点下去却毫无反应，或点击“保存”后用 `setTimeout` 假装成功，刷新页面后数据全部丢失；
- 仅实现数据正常返回时的“理想路径”，一旦接口返回空数组或 `500`，页面要么白屏报错，要么永久卡在骨架屏且没有重试入口；
- 用 `<div onClick>` 冒充按钮并关闭焦点边框，导致键盘与辅助技术用户完全无法操作；同时在表单周围塞满大段空洞的装饰文案，稀释关键错误信息与操作后果提示。

#### 正例

用一次只读任务搜索演示五态。调用 `mountSearch` 时传入已校验响应、设置超时并在失败时拒绝的查询函数，返回标题字符串数组。超时是注入函数的调用方契约：组件本身不另设超时，查询永不结算时在途锁会一直占用、界面停在加载态，所以接入方必须保证超时拒绝，不能把无超时的请求直接传进来。组件在原位置重用输入框和状态区，页面卸载时调用返回的清理函数。写入回执与防重另见 `FE-API-002`。

```html
<form id="tasks">
  <label for="term">任务名称</label>
  <input id="term" type="search" />
  <button type="submit" id="submit">查询</button>
  <button type="button" id="reset" hidden>清空筛选</button>
  <button type="button" id="retry" hidden>重试查询</button>
</form>
<p role="status" id="notice"></p>
<ul id="matches"></ul>
```

```js
function mountSearch(search) {
  const form = document.querySelector('#tasks');
  const input = document.querySelector('#term');
  const reset = document.querySelector('#reset');
  const retry = document.querySelector('#retry');
  const notice = document.querySelector('#notice');
  const submit = document.querySelector('#submit');
  const list = document.querySelector('#matches');
  const lifetime = new AbortController();
  const options = { signal: lifetime.signal };
  let generation = 0;
  let active;

  let inFlightQuery = null;
  async function run() {
    const query = input.value.trim();
    // 在途锁（同意图防重）：同一查询在途时重复提交/双击直接忽略，只发一次；
    // 查询词已变化则新意图取代旧请求（abort + 代次守卫），不被锁挡住。
    // 代次守卫只防迟到写回，不防重复发送，故两者都要。
    if (inFlightQuery === query) return;
    inFlightQuery = query;
    submit.setAttribute('aria-busy', 'true');
    const mine = ++generation;
    active?.abort();
    active = new AbortController();
    if (reset === document.activeElement || retry === document.activeElement) input.focus();
    retry.hidden = true;
    list.replaceChildren();
    notice.textContent = '正在查询…';
    try {
      const titles = await search(query, active.signal);
      if (mine !== generation) return;
      for (const title of titles) {
        const item = document.createElement('li');
        item.textContent = title;
        list.append(item);
      }
      reset.hidden = !query;
      notice.textContent = titles.length
        ? `找到 ${titles.length} 项`
        : query
          ? '没有匹配的任务'
          : '暂无任务';
    } catch {
      if (mine !== generation) return;
      // 可恢复的查询失败用 role="status" 礼貌播报并保留重试入口；
      // 阻断性失败（如提交被拒且无恢复路径）才用 role="alert"，按紧急程度区分
      notice.textContent = '查询失败，已保留输入，请重试';
      retry.hidden = false;
      reset.hidden = !query; // 失败态保留清空筛选的恢复路径，不藏 reset
    } finally {
      if (mine === generation) {
        inFlightQuery = null;
        submit.removeAttribute('aria-busy');
      }
    }
  }

  form.addEventListener(
    'submit',
    (event) => {
      event.preventDefault();
      void run();
    },
    options
  );
  retry.addEventListener('click', () => void run(), options);
  reset.addEventListener(
    'click',
    () => {
      input.value = '';
      void run();
    },
    options
  );
  void run();
  return () => {
    generation++;
    active?.abort();
    lifetime.abort();
  };
}
```

检查时让早期请求忽略取消并迟到，再制造一次失败。按键重试后应回到可继续输入的位置，加载完成时若已主动移焦则不再抢回。演示注入的查询只能证明视图行为。真实数据契约另验。

#### 反例

```html
<!-- 违规 1：堆砌无信息量的装饰性口号；违规 2：用 div 代替按钮且不可键盘聚焦 -->
<section class="hero-card">
  <span class="badge">AI 智能赋能 · 极速丝滑工作台</span>
  <p>在这里开启前所未有的高效协作之旅，轻松掌控每一份灵感与数据！</p>

  <!-- 违规 3：虚假保存，未发起任何请求且忽略失败直接提示成功 -->
  <div class="fake-btn" onclick="alert('保存成功！')">保存更改</div>

  <!-- 违规 4：无动作死按钮，点击毫无实际业务行为 -->
  <button onclick="console.log('TODO: export')">导出报表</button>
</section>
```

上述反例充斥装饰性宣传废话，缺少加载态、空态、错误态与重试恢复机制，用不可键盘访问的 `<div>` 伪造“保存成功”，并留下了仅打印日志的死按钮。

#### 例外与检查边界

- 纯静态信息展示页面（不涉及异步请求、筛选或表单提交）不强制构造无实际意义的加载态、空态与重试按钮，但仍须遵守语义化 HTML、键盘可用性与文案克制要求。
- 若需求方明确要求先输出不可交互的低保真静态布局草图，必须在交付说明及界面显著位置声明“静态草图，尚未接入真实交互与持久化”，且不得把静态草图作为已完成功能交付。

- **浏览器与人工分工**。`tests/e2e/handbook-examples.spec.ts` 直接执行查询正例，模拟迟到、拒绝与恢复。其他操作仍需审核：交互是否真的走得通、保存结果是否忠于真实异步状态、五态是否齐全及文案是否克制，无法由单条静态语法检查器判定。静态切片只查死按钮一小块：应用源码中 JSX 事件处理函数为空、或只打 `console`，由选择器拦截，测试块关闭这两个选择器，正反例夹具在 `fixtures/lint/`；五态、假保存、文案仍靠浏览器走查与评审。
- 建议结合真实浏览器手工走查与 Playwright E2E 断言（覆盖正常流、空结果、失败注入、点击/键盘恢复与保存结果验证）共同验收。

#### 依据与边界

- STANDARD · W3C Web Content Accessibility Guidelines (WCAG) 2.2（2026-12-29）。W3C WCAG 2.2 成功准则 2.1.1（Keyboard）、2.1.2（No Keyboard Trap）、2.4.7（Focus Visible）与 4.1.3（Status Messages）要求界面交互功能支持键盘操作、无键盘陷阱、具备可见焦点并能向辅助技术暴露状态消息。 WCAG 2.2 界定核心无障碍标准要求；针对 AI 生成界面的五态齐全、禁止无动作死按钮与虚假保存、以及去装饰化功能文案规范属于凌霄版自主工程强制条款。
- OFFICIAL · W3C WAI-ARIA Authoring Practices Guide (APG) — Button Pattern（2026-12-27）。W3C WAI-ARIA APG Button 模式明确按钮需支持 Enter 与 Space 键盘激活，并在上下文变化或动态控件移除后合理归置焦点，避免焦点跌落至页面空白处。 APG 是官方交互模式参考指南而非规范标准本身，聚焦按钮按键与焦点管理，不涵盖业务状态机五态建模与文案精简准则。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版 AI 界面交付质量红线：要求 AI 输出的界面全部控件真实可用、数据视图覆盖加载/正常/空态/失败/恢复五态、基础键盘可访问且文案克制直指任务，杜绝空壳交互与虚假保存。 本条适用于可交付生产或功能验收的交互界面；经用户明确要求仅输出不可交互的低保真视觉草图时，必须显式标注为静态原型且不得冒充完整功能。

#### 人工评审要点

- 切断数据源后不得自动切换成未标注的样本，记录数据来源、验证范围和未接入部分
- 逐一验证界面上每一个可见按钮、筛选、提交、清空与关闭控件均绑定真实处理逻辑，不存在空回调、仅 console.log 或点击无反应的“死按钮”
- 核对保存/提交/删除等写操作严格等待真实请求或持久化成功后才提示成功，禁止用 setTimeout、硬编码 Toast 或静态布尔切换伪造“保存成功”
- 核对数据驱动视图完整实现加载中、正常展示、空结果、请求失败与恢复入口（重试或重置条件）五种状态，且不将请求失败混写成“暂无数据”
- 核对交互控件优先采用原生语义元素（button/a/label/input），可通过 Tab、Enter、Space 完成核心操作且焦点清晰可见；界面文案仅服务任务、状态与错误恢复，无空洞宣传语或重复装饰说明

---

<a id="fe-agt-004"></a>

### FE-AGT-004【强制】逐个追踪真实动作、数据来源和完成凭据

- **English**: Trace controls to actual effects
- **Summary**: Trace each promised action through the real client, response contract and independent result. Identify simulated data and uncertain writes.
- **适用作用域**：宿主：universal / browser / node；阶段：authoring / test / delivery；语言：any；场景：验收 AI 生成的后台页面、上传、导出、删除及保存操作
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-AGT-003`、`FE-API-001`、`FE-API-002`、`FE-API-007`、`FE-API-008`、`FE-TEST-004`

#### 正文规定

与相邻条的分工：`FE-AGT-003` 管界面五态与死按钮，`FE-TEST-004` 管写入终态的测试验收，本条管交付时逐项核对操作承诺是否真有结果。先列这次承诺的操作、数据来源及完成条件。沿可见控件追到表单默认行为、委托处理器或框架动作，再到项目客户端、接口契约、结果分支与可见反馈。标记样本、缓存、实时数据及其切换条件。缺接口时不要用样本填平故障。

- 静态可证。完整路径只有本地成功提示、常量列表或硬编码文件名，且任务要求持久化或真实导出，可直接定位缺失环节。仅看按钮没有点击属性不能判死按钮。
- 运行核验。保存后重新读目标版本，删除后核对正确对象与邻项，上传查附件归属和可用状态，导出读实际文件核对筛选范围、表头和行值。补测业务拒绝与结果未知。
- 人工裁决。核对界面承诺的是发起、受理还是完成，确认样本标识是否足以避免用户误用。缺证时保留待核项。

#### 原因与典型错误后果

点击下载生成一个空文件也会触发浏览器下载事件。导出任务进入队列后仍可能失败。把这两种信号都写成完成，会让用户拿到缺行的报表。

#### 正例

```text
订单导出：筛选已支付，夹具含已支付 A、未支付 B
选择导出 → 取得任务号 → 观察完成 → 读取文件
预期：指定表头、只含 A，金额和单位一致
失败对照：任务拒绝时保留条件，无空文件或成功提示
```

#### 反例

```text
按钮设置 exporting，计时器结束后显示“导出成功”
证据：按钮已恢复、下载图标存在、截图通过
未读取任务状态或文件内容
```

#### 例外与检查边界

纯客户端导出以实际文件内容为准，无需强造服务器任务。授权原型显著标明模拟范围，不能作为真实联调结果交付。

逐项记录角色、操作、请求或本地动作、证据位置、失败后的下一步。换一个相同名称但不同 ID 的对象重测，确认结果随选择变化。

自动检查无法推断产品承诺和数据权威性，须对照需求与实际结果。

#### 依据与边界

- TOOL · Playwright · API testing（2026-12-27）。浏览器操作后可以通过独立 API 核对服务端后置条件。 不能把测试客户端返回值或样本当成真实生产数据。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。按操作承诺选择可独立核实的结果，区分静态证据、运行结论和人工判断。 纯客户端导出以实际文件内容为准，无需强造服务器任务。

#### 人工评审要点

- 逐项比对操作承诺与实际终态
- 标出只能证明发起或受理、不能证明完成的分支

---

<a id="fe-agt-005"></a>

### FE-AGT-005【强制】先查复用和影响范围，再接受生成的改动

- **English**: Bound generated changes by reuse and impact
- **Summary**: Locate existing clients, components and design tokens, then compare affected entry points against explicit acceptance criteria.
- **适用作用域**：宿主：universal / browser / node；阶段：authoring / test / delivery；语言：any；场景：在已有工程中用 AI 改造页面、复用组件或调整响应式布局
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-AGT-002`、`FE-ARCH-004`、`FE-CMP-002`、`FE-ENG-003`、`FE-CSS-003`、`FE-A11Y-003`

#### 正文规定

主从关系：改动前复用盘点以 `FE-AGT-002`（Step-0）为主条，消费者影响分析以 `FE-ARCH-004` 为主条；本条只管接受生成改动时的审查动作，不重复盘点流程。先记录最近的相似入口。核对组件 API、请求拦截、状态归属、主题变量及锁定版本支持的写法。发现平行客户端、第二个状态仓库、已废弃 API、新依赖或大面积无关改动时，逐项对照需求、既有实现和授权。无法证明必要性时不扩大范围。

静态检查定位重复颜色、内联样式、整页裁剪和被绕开的组件：能用工具查的（重复色值、内联样式、被绕开的组件导入）用项目既有 lint/搜索定位并记录命令，整页裁剪与信息层级靠人工在窄屏与长译文下判定，报告中须注明每项是工具证据还是人工判断。运行时用长译文、窄屏、键盘、深浅主题及相邻入口验证具体后果。人工判断信息层级、冗余卡片、徽章和文案是否干扰任务。记录能复现的遮挡、错误或规范偏差，单列审美建议。

#### 原因与典型错误后果

另建客户端可能绕过会话过期处理。为去掉滚动条而裁掉右侧内容，页面宽度断言仍会通过。无条件替换公共按钮会同时改变未纳入需求的表单行为。

#### 正例

```text
影响入口清单（示例）：
- 库存列表筛选（本次改造）：复用既有查询客户端与抽屉
- 调拨页筛选（相邻入口，未改）：回归取消/重开/回车次数
- 公共按钮组件（被引用，未改）：核对默认行为未被本次改动改变
改造范围：库存列表的移动筛选
查到既有查询客户端和抽屉 → 复用权限处理与还焦逻辑
对照：列表与调拨页分别检查长仓库名、取消、重开和回车次数
未改：调拨业务规则、主题基线、包管理器
```

#### 反例

```text
为库存列表新增请求库和全局状态，顺带重排调拨页
复制一套近似颜色，用 overflow:hidden 截掉提交按钮
只给宽屏截图，要求按个人偏好统一卡片圆角
```

#### 例外与检查边界

运行时计算的图表位置可以用内联样式。现有组件确实无法满足无障碍或性能要求时，可在授权范围内补能力并验证所有受影响入口。

检查依赖和公共导出差异，沿引用反查每个消费入口。用原任务与相邻任务分别做正常及失败对照，记录保留或偏离现有实现的依据。

代码相似度与截图均不足以决定复用价值，需结合真实调用链和任务优先级审查。

#### 依据与边界

- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。以授权范围、受影响调用方与可复现行为为改动依据，避免将审美偏好作为阻断条件。 运行时计算的图表位置可以用内联样式。

#### 人工评审要点

- 核对每处扩大范围的理由、用户授权和受影响入口的回归结果。

---

<a id="fe-agt-006"></a>

### FE-AGT-006【强制】让独立审核、授权修复与复验各有依据

- **English**: Keep independent review distinct from repair
- **Summary**: Review the specified candidate in read-only mode, reproduce the cause and retest authorized fixes against the original expectations.
- **适用作用域**：宿主：universal / browser / node；阶段：authoring / test / delivery；语言：any；场景：AI 代码独立审核、缺陷整改和发布前复核
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-AGT-001`、`FE-TEST-003`、`FE-TEST-004`、`FE-GATE-003`

#### 正文规定

本条是审核流程的唯一出处（`FE-AGT-001` 只负责分级与披露并引用本条）。审核默认只读，先确认基线、候选差异、支持范围、必过条件及授权环境。依据需求和已确认契约独立写预期，从真实入口设计一个正常对照和一个可推翻实现的反例。不要用当前函数算期望值。

按根因编号，附触发、位置、实际、预期、影响和关闭条件。区分实测缺陷、静态可证偏差、缺证与建议。尤其核对跳过用例、降低诊断、移除断言和未运行浏览器的声明。明确获准后再修，保留原例，回归原差异与影响入口。通过项只有在证据失效、相关变更或新反例出现时才重开。

#### 原因与典型错误后果

在审核中直接修改候选，后续无法说明原始行为。看到缺少读屏记录就判定读屏失败，也会把验收缺口误报为产品缺陷。

#### 正例

```text
R1 · 候选 B · 列表恢复处理器
对照：当前查询失败时可重试。反例：先查甲再查乙，乙成功后甲失败
实测：乙被错误覆盖。预期：保留乙且没有过期提示
关闭：绑定候选 B 与复验环境（浏览器/数据版本写明），重放两种顺序及甲乙甲，连同详情入口复验；候选或环境变更后原关闭结论失效。未测读屏单列
```

#### 反例

```text
审核时直接改了处理器，把断言改为“列表存在”
未运行原用例，依据新构建成功宣称全部浏览器通过
```

#### 例外与检查边界

已授权的开发自查可以边查边修。结论须标明自查范围，不把作者验证写成独立复核。

抽一项结论，按报告从原候选重放，确认失败原因一致。缺环境时说明还能静态证明什么，列出最小补证条件。

审核独立性和授权范围需要核对实际过程，工具退出码无法判定。

#### 依据与边界

- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。先固定候选与独立预期，按根因集中反馈，避免改动候选后反推初审结果。 已授权的开发自查可以边查边修。

#### 人工评审要点

- 检查初审候选能否追溯到原始证据
- 检查修复差异与初审问题逐项对应
- 检查复验记录绑定候选与环境
- 检查未验证项未被误报为已通过

---

<a id="fe-agt-007"></a>

### FE-AGT-007【强制】未投用项目经逐项确认后只维护当前基线，不保留旧版兼容

- **English**: For projects not yet in production, maintain only the current baseline after item-by-item confirmation
- **Summary**: Remove obsolete product formats and callers together only after explicit confirmation of non-use, disposable data and no legacy support. Preserve browser targets, current recovery and data safeguards.
- **适用作用域**：宿主：universal；阶段：authoring / delivery；语言：any；场景：项目尚未正式投用、原有数据可舍弃且无需支持旧版本时的破坏性调整
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-AGT-002`、`FE-ARCH-002`、`FE-AGT-001`

#### 正文规定

**未投用项目只维护当前基线（与 Step-0 分开的触发式约定，Step-0 见 `FE-AGT-002`）。** 启用前必须走确认流程：向项目所有者逐项确认尚未正式投用、原有数据可舍弃、无需支持旧版本，并记录确认结论；任一项未确认或答复含糊时不启用，遵守已有支持承诺与渐进演进（见 `FE-ARCH-002`）。误触发会删掉仍需保留的兼容与迁移路径，代价高，禁止凭“看起来还没上线”自行启用。正式投用、数据须保留或新增外部承诺时重新确认支持和保护范围。在确认前保护数据，不自行增加兼容。

- 直接修订当前需求、契约、模型、配置、初始化定义和种子，允许破坏性调整。一次更新所有受控调用方。删除只为旧版保留的入口、接口、字段、别名、配置、协议与解析、探测、兼容分支、双读双写、桥接、回退及运行时补结构逻辑。
- 删除跨版本升级、迁移、回填、补录、接管、转换、旧数据校正及恢复旧结构的脚本、参数、命令、依赖和入口。同步清理各端、数据库、SDK、生成代码、示例、测试、夹具、模拟数据、模板、部署、CI、质量检查、打包和交付物。删除旧样本与跨版专项验收，禁止用改名、注释、空壳、废弃标记、开关或归档保留旧实现。
- 正式文档只写现行设计、契约、操作和验收。清理旧架构、迁移路线、版本对照、旧版兼容矩阵、旧命令和格式说明及其目录和引用。无需不兼容声明或删除清单，后续任务不得要求恢复。保留当前业务所需的审计、操作记录、幂等、权限、事务、密钥轮换、重试、补偿与同版本恢复，严禁削弱功能、安全和断言。
- 核对源码、调用链和实际产物，按影响验证干净首装、当前种子、同版本中断恢复、重复保护、非法输入拒绝与业务终态，无需验证旧版升级或导入。清库、删卷、删除外部资料、改写 Git 历史与实际重建须另获授权。先查目标、归属、使用方及影响，遇真实数据、共享资源或归属不清时停止对应操作。安装器不得默认清空数据。

前端按业务版本判断。例如，淘汰一个未投用的表单字段时，核对表单、请求、生成客户端、模拟数据与最终构建包。浏览器支持范围、无障碍要求和仍在使用的离线数据须单独核对。

#### 原因与典型错误后果

未投用阶段为不存在的旧版本保留兼容分支、双读双写与迁移脚本，会让每一处后续改动都背上双倍路径，评审与测试面成倍膨胀；反过来，未经确认就按可舍弃处理，一旦项目其实已有真实数据或外部承诺，删掉的迁移与恢复路径无法找回。两类错误都源于把触发条件当成默认前提。

#### 正例

```markdown
### 未投用基线确认记录

- **尚未正式投用**：所有者确认无生产用户与外部承诺。
- **原有数据可舍弃**：所有者确认现有数据为种子与演示数据，可重建。
- **无需支持旧版本**：所有者确认无旧版客户端在用。
- **结论**：启用只维护当前基线；淘汰字段时同步改表单、请求、生成客户端、模拟数据与构建包，删除旧字段解析与兼容分支。
```

#### 反例

```markdown
### 违规：未确认就自行启用

- 看仓库没打发布标签，判断“应该还没上线”，直接删除旧接口兼容分支与迁移脚本。
- 未记录三项确认结论，清库重建前也未另获授权、未核对数据归属。
```

上述反例把猜测当确认：一旦存在真实数据或外部承诺，被删的兼容与恢复路径即成事故。

#### 例外与检查边界

- 未投用项目只维护当前基线是触发式约定，不是默认例外：启用前须逐项确认尚未正式投用、原有数据可舍弃、无需支持旧版本并记录结论；任一项未确认或答复含糊时不启用，按已有支持承诺与渐进演进处理。
- 保留当前业务所需的历史数据、审计、操作记录、幂等、权限、事务、密钥轮换、重试、补偿与故障恢复，不因启用本条而削弱。

- **仅人工审核（`manual-only`）**：核对三项启用依据的确认记录、交付包中的旧代码残留与数据操作授权；按影响验证干净首装、当前种子、同版本中断恢复、重复执行保护、非法输入拒绝与真实业务终态，无需验旧版升级或旧数据导入。

#### 依据与边界

- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版触发式约定：三项前提逐项确认并记录后，只维护当前需求、契约、模型、配置与初始化基线，删除仅为旧版保留的兼容与迁移路径。 写入本规则不代表已确认；任一项未确认或含糊时不启用，遵守已有支持承诺与渐进演进。清库、删卷、删除外部资料或改写 Git 历史须另获明确授权。

#### 人工评审要点

- 核对适用的产品兼容承诺、三项启用依据与交付包中的旧代码残留，另查数据操作授权

---

## 第 20 章 可执行规则字典与自动化质量门禁

<a id="fe-gate-001"></a>

### FE-GATE-001【强制】自动化检查器映射必须由唯一事实源驱动并如实标注覆盖程度

- **English**: Drive automated checker mappings from the single source of truth with honest coverage labels
- **Summary**: Derive automated linter and quality-gate checker mappings directly from the authoritative handbook metadata, forbid maintaining parallel unverified mapping tables, and honestly label coverage boundaries without equating tool configuration presence to full rule enforcement.
- **适用作用域**：宿主：node / universal；阶段：build / test / delivery；语言：any；场景：规范手册唯一事实源（handbook/）向门禁矩阵、规则字典与夹具清单的确定性派生；团队质量门禁覆盖率核算与自动化/人工评审分工边界声明
- **验证与门禁**：单元测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-GATE-002`、`FE-AGT-001`

#### 正文规定

1. **检查器映射必须由唯一事实源（SSoT）驱动**：
   - 每条规范对应的检查方法（`static` / `type` / `unit` / `browser` / `manual`）、工具名、规则键、配置文件引用（`configRef`）、关键选项、严重级别与目标路径范围（`targetScopes` / `targetPaths`）必须统一登记在权威规则元数据中；
   - 门禁覆盖矩阵（如 `generated/gate-matrix.md`）、机器可读规则字典（`generated/rules.json`）以及夹具防伪脚本读取的静态映射清单，均必须由该唯一事实源确定性派生，**严禁手工维护互相脱节的第二套映射表**。
2. **如实标注覆盖程度，严禁把“工具配置存在”等同于“整条规范已完整覆盖”**：
   - 覆盖程度必须如实区分为三档：
     - `full-for-scoped-condition`：仅当自动化检查器在条款限定的静态或形式化条件内可完整覆盖时使用；
     - `partial`：工具或测试仅覆盖部分语法/路径，其余运行时、业务语义或人工判断边界无法自动判定时必须标为 `partial`；
     - `manual-only`：当前完全依赖人工评审或证据核验时使用，且**严禁在 `manual-only` 下同时声明自动化 `checkers`**。
   - 必须在 `coverageSummary` 与正文“检查方式与覆盖边界”中如实说明工具**能拦什么**与**不能拦什么**。
3. **非全覆盖条款必须配套可执行的人工评审点**：
   - 凡 `coverage !== 'full-for-scoped-condition'` 或 `methods` 包含 `manual` 的规则，必须声明具体、可核对的 `manualReviewPoints`，明确告诉代码评审者自动化工具漏掉了哪些环节。
4. **严禁混淆正式映射规则与工具基础卫生规则**：
   - 工具预设中顺带启用的通用基础检查（如语法卫生规则）不得混算进正式规范条款的自动化映射计数中，防止虚增门禁覆盖率。

#### 原因与典型错误后果

- **双份映射表漂移**：若 README、CI 文档、规则字典和校验脚本各自手写一份规则映射表，很快就会出现“文档写着 ESLint 已强制拦截，实际上配置文件改名或被删掉却无人发现”的信任崩塌；
- **夸大自动化覆盖率**：例如 `no-unsafe-finally` 无法静态识别清理函数在运行期抛出的异常，`@typescript-eslint/no-floating-promises` 无法判断空的 `.catch(() => {})` 是否真正恢复了业务异常，DOM 属性检查也无法替代真实读屏器测试。若把“配置里启用了某条规则”宣传为“100% 自动兜底、免人工评审”，会把高危逻辑缺陷直接放行至生产环境。

#### 正例

```yaml
# 规则唯一事实源（handbook/rules/<domain>/<ID>.md）中的诚实覆盖声明示意
verification:
  methods:
    - static
    - unit
    - manual
  coverage: partial
  coverageSummary: 'typescript-eslint 静态拦截未处理的浮动 Promise（含 void 场景），但无法判断业务回调中的空 catch 是否合理或异步错误是否已向用户提供可恢复反馈，因此如实标为 partial 并配套人工评审点。targetPaths 仅列两个文件是路径受限的示例登记，实际作用域以 targetScopes 为准，路径受限本身须在 coverageSummary 中交代，不得让读者误以为已覆盖全部 app-ts。'
  checkers:
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-floating-promises'
      configRef: eslint.config.mjs
      optionsSummary: "'error'（含 void 场景；ignoreVoid/ignoreIIFE 取有效配置全量值）"
      severity: error
      requireTypeInfo: true
      targetScopes:
        - app-ts
        - unit-test-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
  fixtures:
    - fixtures/lint/compliant/fe-ts-001-handled-promises.ts
    - fixtures/lint/violations/fe-ts-001-floating-promises.ts
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '确认 catch 分支真实记录错误并向界面提供恢复态，未用空 .catch(() => {}) 掩盖异常'
```

```ts
// 派生产物与校验脚本直接消费唯一事实源，禁止另建平行映射表
export interface DerivedCheckerMapping {
  readonly ruleId: string;
  readonly tool: string;
  readonly ruleKey: string;
  readonly configRef: string;
  readonly optionsSummary?: string;
  readonly severity: string;
  readonly requireTypeInfo?: boolean;
  readonly targetScopes: readonly string[];
  readonly targetPaths?: readonly string[];
  readonly fixtures: readonly string[];
  readonly coverage: 'full-for-scoped-condition' | 'partial' | 'manual-only';
}

// 派生时保留全部关键字段，禁止丢弃 configRef/optionsSummary/severity/targetScopes/fixtures 后再靠下游猜测——
// 丢了 optionsSummary，下游就不知道必需选项，与 FE-GATE-002 的选项探针衔接不上
export function extractCheckerMappings(
  rules: readonly {
    id: string;
    verification: {
      coverage: 'full-for-scoped-condition' | 'partial' | 'manual-only';
      fixtures: readonly string[];
      checkers: readonly {
        tool: string;
        ruleKey: string;
        configRef: string;
        optionsSummary?: string;
        severity: string;
        requireTypeInfo?: boolean;
        targetScopes: readonly string[];
        targetPaths?: readonly string[];
      }[];
    };
  }[]
): DerivedCheckerMapping[] {
  return rules.flatMap((rule) =>
    rule.verification.checkers.map((chk) => ({
      ruleId: rule.id,
      tool: chk.tool,
      ruleKey: chk.ruleKey,
      configRef: chk.configRef,
      optionsSummary: chk.optionsSummary,
      severity: chk.severity,
      requireTypeInfo: chk.requireTypeInfo,
      targetScopes: chk.targetScopes,
      targetPaths: chk.targetPaths,
      fixtures: rule.verification.fixtures,
      coverage: rule.verification.coverage
    }))
  );
}
```

#### 反例

```ts
// 违规 1：在脚本中手工维护脱离唯一事实源的第二套硬编码映射表，极易与 handbook/ 漂移
const HARDCODED_GATE_RULES = [
  {
    id: 'FE-API-001',
    tool: 'ESLint',
    ruleKey: 'no-undef',
    coverage: 'full-for-scoped-condition'
  },
  {
    id: 'FE-A11Y-002',
    tool: 'Playwright',
    ruleKey: 'aria-live-attr',
    coverage: 'full-for-scoped-condition'
  }
];
```

```markdown
<!-- 违规 2：把局部配置存在夸大为整条规范已 100% 自动覆盖，并省略人工评审边界 -->

| 规则        | 检查工具             | 覆盖度                       | 人工评审     |
| :---------- | :------------------- | :--------------------------- | :----------- |
| FE-TS-001   | ESLint 已开启        | 100% 全自动覆盖              | 无需人工评审 |
| FE-A11Y-002 | 检查了 role="status" | 已通过全部 WCAG 2.2 读屏验收 | 无需人工评审 |
```

上述反例既脱离唯一事实源手写平行表，又把局部语法或 DOM 属性检查夸大为完整业务与读屏器覆盖，制造了危险的自动化盲区。

#### 例外与检查边界

- 本条关于检查器映射由唯一事实源驱动及如实标注覆盖度的要求**不设例外**。
- 允许暂未建设静态检查器的规则如实声明为 `manual-only`，或仅由单元/浏览器测试覆盖部分场景时如实声明为 `partial`；关键在于诚实对齐事实而非追求虚假的“100% 静态化”。

- **单元测试与源校验（`unit`）**：`tests/unit/handbook-validation.test.ts` 与 `scripts/lib/rule-validator.mjs` 强制检查 `static` 方法必须绑定非空 `checkers` 与 `fixtures`、`manual-only` 禁止声明 `checkers`、非全覆盖规则必须提供 `manualReviewPoints`，并校验派生矩阵与字典零漂移。
- **人工评审边界（`manual`）**：自动化结构校验无法判断某条规则是否把应为 `partial` 的静态工具误标为 `full-for-scoped-condition`，该语义准确性必须通过代码评审把关。
- **本条自身覆盖说明**：本条与 `FE-GATE-002` 标 `partial` 且 `checkers` 为空是合规的——其自动化证据来自单元测试（结构校验与负向篡改回归）而非静态检查器，`methods` 因此不含 `static`；`partial` 指仍有人工评审面，不是映射缺失。

#### 依据与边界

- OFFICIAL · W3C WAI — Evaluating Web Accessibility Overview（2026-12-27）。W3C WAI Evaluating Web Accessibility Overview 明确指出自动化评估工具只能检测部分可形式化判定的规则，无法替代人工评审与真实辅助技术验证，是“存在工具检查不等于整条规范已完整覆盖”的权威实证依据。 W3C WAI 文档聚焦无障碍评估局限；将检查器映射统一收口至唯一事实源（SSoT）、禁止平行映射表以及三档覆盖度枚举（full-for-scoped-condition / partial / manual-only）属于凌霄版工程治理强制要求。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版质量门禁治理强制条款：检查器键、配置文件路径、目标作用范围、覆盖度级别与人工评审点必须统一定义在唯一事实源中并确定性派生门禁矩阵，彻底消除文档承诺与真实拦截能力之间的脱节。 本条约束映射唯一性与覆盖度披露的诚实性，不要求每条规范都强行拼凑静态检查器；无法由静态工具判定的强制规范应坦诚标注为 manual-only 或 partial。

#### 人工评审要点

- 核对门禁矩阵文档、夹具校验脚本与规则字典中的自动化映射均直接由 handbook/ 唯一事实源派生，仓库中不存在手工维护的第二套平行静态规则列表
- 核对每条启用静态检查器的规则均如实评定 full-for-scoped-condition 或 partial，未将仅覆盖局部语法/AST 模式的工具配置夸大为覆盖全部运行期或业务语义
- 核对所有 coverage 为 partial 或 manual-only 的规则均给出具体可执行的 manualReviewPoints，写清自动化漏检面及人工核查要点
- 核对工具基础预设附带启用的常规卫生规则未与正式手册映射条款混算入自动覆盖统计

---

<a id="fe-gate-002"></a>

### FE-GATE-002【强制】质量门禁必须通过正反例夹具、有效配置探针与真实非零退出码防伪

- **English**: Prevent false-green quality gates with paired fixtures, effective config probes, and real non-zero exit codes
- **Summary**: Verify static and CI quality gates using paired compliant/violation fixtures, effective-configuration probes against real production paths, and true non-zero exit codes on failures, forbidding rule downgrades, silent ignores, or exit-code swallowing.
- **适用作用域**：宿主：node / universal；阶段：build / test / delivery；语言：javascript / typescript / css / any；场景：ESLint、typescript-eslint 与 Stylelint 规则配置维护及回归防伪；本地统一验证命令（verify）与 CI 阻断流水线的真实失败传播治理
- **验证与门禁**：单元测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-GATE-003`、`FE-GATE-001`、`FE-TEST-002`、`FE-AGT-001`

#### 正文规定

1. **以成对正反例夹具验证规则精确生效**：
   - 每条纳入自动化静态门禁的正式规则，必须同步维护成对的**合规正例**与**违规反例**夹具：
     - 合规正例必须通过校验且**零诊断**（不得因路径被忽略而“看似零诊断”）；
     - 违规反例必须**精确命中**目标规则键、预期严重级别与预期命中次数/行号，且不得伴随解析错误或其他意外诊断。
2. **核验生产路径上的最终有效配置与探针行为**：
   - 仅证明夹具目录能报错远远不够；门禁防伪校验必须检查默认生产配置在真实应用源码、脚本、测试与样式路径上的最终生效配置（例如通过 ESLint `calculateConfigForFile` / Stylelint 有效配置与内存探针），确认目标规则未被后续配置块降级为 `warn`/`off`、必需选项（如 `ignoreVoid: false`）未被覆盖、类型服务确实启用且生产路径未被 `ignores` 误排除。
3. **严格传播真实非零退出码**：
   - 任何本地验证脚本、子进程校验器或 CI 质量门禁步骤在检测到规则漂移、配置损坏、测试失败或格式不符时，必须以非零状态码（如 `process.exitCode = 1`）真实失败退出；
   - **严禁使用 `|| true`、在阻断任务上设置 `continue-on-error: true`、空 `catch {}` 或丢弃子进程非零退出码来制造“假绿灯”**。
4. **禁止靠削弱门禁换取通过**：
   - 遇到门禁报错时，必须定位并修复源码或配置根因；**严禁通过关闭规则、把 `error` 降级为 `warn`、扩大 `ignores` 忽略真实源码目录或削弱校验断言来让流水线“变绿”**。

**防止删除检查对象后出现假绿。** 退出某类交付物时，仅撤销对应的检查。用仍在支持的模板做对照，分别令其缺失、空白、引用未知编号或被版本控制忽略。每种情况都应由正式命令明确报告对应原因。

#### 原因与典型错误后果

“失效却显示绿灯”的假质量门禁比没有门禁更具破坏性，因为它会给团队和审核者带来虚假安全感：

- Flat Config 中一条写错的 `files` 模式或过于宽泛的 `ignores`（如误忽略 `examples/**` 或 `src/**`），会让 `npm run lint` 在 0.2 秒内零报错退出，实际上一行生产代码都没检查；
- 后挂载的第三方推荐配置把原本严格设为 `error` 的规则静默改回 `warn` 或把关键选项还原为松散默认值，导致违规代码毫无阻拦地合入主干；
- CI 命令末尾随手写上 `|| true` 或脚本内部 `catch` 住异常却忘记设置 `process.exitCode = 1`，导致所有检查形同虚设。

#### 正例

```js
// 正例：生产路径有效配置核验 + 正反例精确诊断断言 + 遇错必返真实非零退出码
// 本例布局：日常 lint 配置排除 fixtures/lint/violations/**，专项校验用同一配置的
// includeViolations 变体（本仓 eslint.config.mjs 导出的 createEslintConfig）检验违规夹具；
// 未采用此布局的项目可直接用日常配置 lint 违规夹具，并删去下文「日常配置应忽略」一段。
// 本例只演示 ESLint 单条生产路径的探针切片：实际须对源码/脚本/测试/样式各取代表路径重复
// 有效配置探针，类型服务启用与 Stylelint 有效配置另行核验，不能只查一条路径就宣称全覆盖。
import { ESLint } from 'eslint';
import { isDeepStrictEqual } from 'node:util';
import { createEslintConfig } from './eslint.config.mjs';

export async function runAntiFalsificationGate(
  targetProdFile,
  compliantFixtureFile,
  violationFixtureFile,
  expected
) {
  // expected 由夹具登记表给出：{ ruleId, severity, count, lines, requiredOptions }，禁止只断言命中数大于零；
  // severity 须登记为数字 2（messages.severity 是数字，登记 'error' 精确比对必失败），
  // requiredOptions 须按有效配置的完整形态登记（含工具规范化补齐的默认选项），只写一部分会误报
  const prodEslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: createEslintConfig()
  });
  const fixtureEslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: createEslintConfig({ includeViolations: true })
  });
  const failures = [];
  if (expected.count !== expected.lines.length) {
    failures.push(
      `Registry inconsistency: count ${expected.count} != lines.length ${expected.lines.length}`
    );
  }

  // 1. 验证生产路径未被忽略，且目标规则最终生效级别仍为 error (2)
  if (await prodEslint.isPathIgnored(targetProdFile)) {
    failures.push(`Production path unexpectedly ignored: ${targetProdFile}`);
  } else {
    const config = await prodEslint.calculateConfigForFile(targetProdFile);
    const ruleEntry = config?.rules?.[expected.ruleId];
    const severity = Array.isArray(ruleEntry) ? ruleEntry[0] : ruleEntry;
    if (severity !== 2 && severity !== 'error') {
      failures.push(
        `Expected ${expected.ruleId} to be error on ${targetProdFile}, got ${String(severity)}`
      );
    }
    // 必需选项探针：有效配置中的选项必须与登记值精确相等，未被后续配置块覆盖
    const effectiveOptions = Array.isArray(ruleEntry) ? ruleEntry.slice(1) : [];
    if (!isDeepStrictEqual(effectiveOptions, expected.requiredOptions)) {
      failures.push(
        `Expected ${expected.ruleId} options ${JSON.stringify(expected.requiredOptions)} on ${targetProdFile}, got ${JSON.stringify(effectiveOptions)}`
      );
    }
  }

  // 2. 合规正例夹具必须零诊断，且不得因被忽略而看似零诊断（用日常配置检验）
  if (await prodEslint.isPathIgnored(compliantFixtureFile)) {
    failures.push(`Compliant fixture unexpectedly ignored: ${compliantFixtureFile}`);
  } else {
    const okResults = await prodEslint.lintFiles([compliantFixtureFile]);
    const okMessages = okResults.flatMap((r) => r.messages);
    if (okMessages.length !== 0) {
      failures.push(
        `Compliant fixture must have zero diagnostics, got ${JSON.stringify(okMessages)}`
      );
    }
  }

  // 3. 违规夹具安置两段断言：日常配置应忽略它（不污染日常 lint），专项配置不得忽略它。
  //    用日常配置直接 lint 违规夹具必然被判 ignored——那不是门禁失效，而是用错了配置。
  if (!(await prodEslint.isPathIgnored(violationFixtureFile))) {
    failures.push(
      `Violation fixture not excluded from everyday lint config: ${violationFixtureFile}`
    );
  }
  // 4. 反例夹具精确断言（专项配置）：规则键、级别、命中次数与行号全部相等，且无解析错误/意外诊断。
  //    专项配置下夹具仍被 ignores 排除时 lintFiles 返回空结果或带 ignored 标记，必须判失败而非放行。
  if (await fixtureEslint.isPathIgnored(violationFixtureFile)) {
    failures.push(
      `Violation fixture unexpectedly ignored by fixture config: ${violationFixtureFile}`
    );
  } else {
    const results = await fixtureEslint.lintFiles([violationFixtureFile]);
    const messages = results.flatMap((r) => r.messages);
    const actual = messages.map((m) => ({ ruleId: m.ruleId, severity: m.severity, line: m.line }));
    const wanted = expected.lines.map((line) => ({
      ruleId: expected.ruleId,
      severity: expected.severity,
      line
    }));
    if (actual.length !== expected.count || JSON.stringify(actual) !== JSON.stringify(wanted)) {
      failures.push(
        `Violation fixture diagnostic mismatch on ${violationFixtureFile}: expected ${JSON.stringify(wanted)}, got ${JSON.stringify(actual)}`
      );
    }
  }

  if (failures.length > 0) {
    for (const item of failures) console.error(item);
    process.exitCode = 1;
  }
}
```

#### 反例

```json
{
  "scripts": {
    "lint": "eslint . || true",
    "verify": "npm run lint && echo 'All quality gates passed!'"
  }
}
```

```js
// 违规：把生产源码目录加入 ignores 或将强制规则降级为 warn 换取 CI 绿灯
export default [
  {
    ignores: ['dist/**', 'examples/**', 'src/**']
  },
  {
    rules: {
      'no-unsafe-finally': 'warn',
      '@typescript-eslint/no-floating-promises': 'off'
    }
  }
];
```

上述反例通过 `|| true` 吞掉非零退出码、把真实业务源码加入忽略列表并将强制检查降级或关闭，制造了完全失去防护能力的假绿灯门禁。

#### 例外与检查边界

- 本条关于门禁防伪、禁止降级绕过与保持真实非零退出码的要求**不设例外**。
- 存放故意违法代码用于教学与测试的 `fixtures/lint/violations/**` 目录，可以在日常开发 `lint` 中被排除以免阻断正常开发，但前提是必须由独立且纳入主门禁的专项脚本（如 `npm run verify:fixtures`）强制检验其精确命中预期诊断。

同一份有效副本先通过，再单独改动一个生成文件，确认只读检查非零退出、报告目标路径且没有悄悄重写文件。恢复该副本后再次通过。

- **单元测试与负向篡改子进程回归（`unit`）**：`tests/unit/handbook-validation.test.ts` 通过复制仓库至临时目录并主动注入降级 `warn`、篡改选项、扩大 `ignores` 与多余意外诊断等篡改用例，在独立子进程执行 `scripts/verify-fixtures.mjs` 断言其必须以非零退出码失败；同时 `scripts/verify-fixtures.mjs` 覆盖本仓已登记的全部静态规则。
- **人工评审边界（`manual`）**：GitHub Actions 等远端 CI 工作流文件在本地离线环境中尚未实际触发运行，其步骤是否暗含 `continue-on-error: true`、`|| true` 或遗漏关键门禁命令，仍需结合代码评审与远端实际执行日志核对。

#### 依据与边界

- TOOL · ESLint · Debug Your Configuration（2026-12-27）。用实际文件路径核对最终生效的 ESLint 配置。 仍需用正反例验证具体规则和退出状态。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版质量门禁防伪强制条款：质量门禁自身必须接受正反双向验证——同时验证成对正反例精确诊断、生产路径上的最终有效配置以及遇错返回真实非零退出码，杜绝配置失效或吞退出码制造的“假绿灯”。 本条约束门禁真实性与防伪机制，不限定具体采用哪一版校验脚本封装，但要求所有阻断型检查具备负向验证与真实失败退出行为。
- TOOL · ESLint — no-unsafe-finally（2026-12-27）。以 ESLint 10.17.0 的 no-unsafe-finally 官方文档与 AST 哨兵行为为例：静态规则对合法写法与违规写法具有明确诊断边界（如放行 finally 内局部函数 return、拦截逃出 finally 的控制流），必须依赖成对正反例与生产路径探针证明配置真实命中且无意外诊断。 eslint-no-unsafe-finally 仅作为本条门禁防伪机制的典型静态规则佐证实例，不代表本条仅适用于该单条 ESLint 规则。

#### 人工评审要点

- 核对每条纳入自动化静态门禁的规则均配有成对正例（零诊断）与反例（精确命中预期规则键、严重级别、命中次数且零额外意外诊断）夹具
- 核对默认生产配置在真实应用源码、脚本、测试与样式路径上的有效配置（Effective Config）已真实启用目标规则、严重级别与必需选项，未被后续预设覆盖或被 ignores 静默跳过
- 核对 package.json 脚本、验证入口与 CI 流水线中不存在 || true、滥用 continue-on-error: true 或静默吞异常后以退出码 0 结束的假通过写法
- 核对修复门禁报错时未通过关闭规则、将 error 降级为 warn、扩大忽略路径或删减断言来绕过检查

---

<a id="fe-gate-003"></a>

### FE-GATE-003【强制】把检查结果绑定到候选、范围和执行条件

- **English**: Tie each gate result to the candidate and scope
- **Summary**: Record the actual candidate, discovered tests, filters, retries and exclusions before reporting a gate as passed.
- **适用作用域**：宿主：node / universal；阶段：test / delivery；语言：any；场景：本地自检、增量回归、CI 分片与发布候选复核
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-GATE-001`、`FE-GATE-002`、`FE-TEST-004`、`FE-AGT-001`

#### 正文规定

记录实际候选（包括未提交差异）、运行目录、环境、命令、退出码及产物。核对发现的项目和用例、筛选器、独占标记、跳过、重试与分片汇总。缺少必跑任务或没有命中预期样本时，不能将整项标为通过。

审查配置和测试差异，追到被删断言原来保护的后果。禁止通过放宽断言、扩大忽略范围、改写退出码或换候选消除失败。修复后重跑原反例和正常对照。仅在变更或环境影响证据时重验对应范围。

#### 原因与典型错误后果

命令退出零可能只运行了一个项目。重试后变绿也可能掩盖一次真实竞态。用旧构建测试新源码，结论无法归到待交付版本。

#### 正例

```text
候选含未提交表单改动，使用本次构建
定向运行 Chromium 表单用例，首次失败，重试成功
结论：检测到不稳定，保留首次失败分支；其余项目未运行
复核：恢复缺失的拒绝断言，重放迟到回执，再跑受影响入口
```

#### 反例

```text
只选成功用例，删除操作次数断言
复用上次的静态包，列表显示用例已发现
结论：全量端到端与生产发布通过
```

#### 例外与检查边界

排障时允许定向选择。若交付条件明确只要求该子集，仍须说明范围，不推断其他浏览器和环境。

在隔离副本引入只运行单例的标记，比较用例发现、实际执行与应跑集合。另让关键断言失败，核对执行器、包装命令和汇总层均能暴露失败。

本仓未替外部 CI 核对分片完整性，命令退出状态和覆盖声明需人工对账。

#### 依据与边界

- TOOL · Playwright · Test CLI（2026-12-27）。Playwright 支持列出测试、选择项目、按模式筛选及拒绝独占标记。 选项能力不等于项目已经开启，也不能用列举代替执行。
- TOOL · ESLint · Debug Your Configuration（2026-12-27）。按文件打印计算后的配置有助于排查目标路径漏检。 还需能触发预期诊断的反例。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。报告检查范围和遗漏，证据失效时重跑受影响部分。 排障时允许定向选择。

#### 人工评审要点

- 比对候选与实际产物一致
- 比对执行范围与交付声明一致
- 核对首轮失败的处置记录，未被重试掩盖

---
