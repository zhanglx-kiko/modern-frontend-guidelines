<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 04-05 JavaScript 现代运行机制与 TypeScript 类型工程

> 本切片由《现代前端开发手册（凌霄版）v0.1.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **4** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-JS-001` | 【强制】 | 04 | 防止 finally 中的控制流覆盖既有执行结果 | 静态检查 + 单元测试 + 人工评审（ESLint `no-unsafe-finally`） |
| `FE-JS-002` | 【强制】 | 04 | 默认使用严格相等并规范 Promise 并发与拒绝处理，禁止静默吞错 | 静态检查 + 单元测试 + 人工评审（ESLint `eqeqeq`） |
| `FE-TS-001` | 【强制】 | 05 | 明确处理 Promise 的执行结果和拒绝 | 静态检查 + 类型检查 + 人工评审（typescript-eslint `@typescript-eslint/no-floating-promises`） |
| `FE-TS-002` | 【强制】 | 05 | 未知数据使用 unknown 与可辨识联合收窄，禁止显式 any 逃逸检查 | 静态检查 + 类型检查 + 单元测试 + 人工评审（typescript-eslint `@typescript-eslint/no-explicit-any`） |

## 第 04 章 JavaScript 现代语法与运行机制

### FE-JS-001【强制】防止 finally 中的控制流覆盖既有执行结果

- **English**: Prevent control flow statements inside finally blocks from overriding try/catch outcomes
- **Summary**: Avoid control flow statements whose abrupt completion escapes a finally block and overwrites try/catch return values or exceptions, understanding the exact boundary between ECMA-262 completion semantics, engineering prohibition, and ESLint 10.17.0 no-unsafe-finally.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / build / ssr / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：异常捕获与资源释放块；异步加载态收尾与清理逻辑
- **验证与门禁**：静态检查 + 单元测试 + 人工评审（ESLint `no-unsafe-finally`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-TS-001`、`FE-ASYNC-001`

#### 正文规定

1. `finally` 代码块仅用于执行收尾与资源清理（例如关闭句柄、清除计时器、记录收尾状态），**严禁在 `finally` 块中编写会导致非正常完成记录逃出 `finally` 的控制流语句**（包括直接 `return`、直接向外传播的 `throw`、以及跳出外层循环或外层标签的 `break` / `continue`）。
2. 函数的正常返回值必须在 `try`、`catch` 或 `try...finally` 语句之后统一返回；需要向上传播的异常不得被 `finally` 中的跳转或清理函数意外抛错静默覆盖。
3. 须清晰区分 **ECMAScript 运行期语义**、**团队工程禁令** 与 **ESLint 10.17.0 工具行为**：
   - `finally` 内定义的嵌套函数、箭头函数或类方法内部的 `return`，仅作用于该子函数自身，合法且 ESLint 放行；
   - `finally` 内部循环或 `switch` 中仅用于终止该内部结构的 `break` / `continue`（未指向外层标签），运行期在内部消费完毕不会改变 `finally` 的 `normal` 完成类型，ESLint 10.17.0 亦放行；
   - `finally` 内嵌 `try { throw ... } catch { ... }` 虽然在运行期被局部捕获、不会逃出 `finally`，但 ESLint 10.17.0 的 `no-unsafe-finally` 仍会保守报错，工程上亦应将此类复杂清理逻辑抽离到独立受保护函数，而非堆叠在 `finally` 块内；
   - `finally` 调用的外部清理函数若在运行期抛出未捕获异常，同样会覆盖 `try`/`catch` 原结果，而静态 lint 无法发现，须通过清理函数自身的异常防护与单元测试兜底。

#### 正例

```js
export function parseRuleTag(rawInput, onCleanup) {
  let result = 'UNKNOWN';
  try {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      throw new Error('Rule tag must not be empty');
    }
    result = trimmed.toUpperCase();
    return result;
  } finally {
    // 合规 1：内部辅助函数自身的 return 不影响外层 finally 完成记录
    const formatCleanupNote = (tag) => `cleaned:${tag}`;

    // 合规 2：finally 内部循环的局部 break 在内部消费，不逃出 finally（ESLint 10.17.0 放行）
    for (const step of ['flush', 'done']) {
      if (step === 'done') {
        break;
      }
    }

    onCleanup(formatCleanupNote(result));
  }
}
```

#### 反例

```js
export function parseRuleTagUnsafe(rawInput) {
  try {
    if (!rawInput.trim()) {
      throw new Error('Rule tag must not be empty');
    }
    return rawInput.trim().toUpperCase();
  } finally {
    // 违规一：直接 return 会产生逃出 finally 的 abrupt completion，吞掉 try 的 Error 并覆盖返回值
    return 'FALLBACK';
  }
}

export function maskOriginalOutcomeWithThrow(rawInput) {
  try {
    return rawInput.trim().toUpperCase();
  } finally {
    // 违规二：直接向外传播的 throw 覆盖 try 原本正常的返回值或原始异常
    throw new Error('Cleanup failure masked original outcome');
  }
}
```

#### 例外与检查边界

- 会导致非正常完成记录逃出 `finally` 的 `return`、`throw` 与外层 `break` / `continue` **不设业务例外**。
- `finally` 内声明的箭头函数、普通函数或类方法内部的 `return`，以及 `finally` 内部循环/`switch` 内的局部 `break`/`continue` 属于内部局部控制流，不会改变外层 `finally` 完成类型，不属于本条禁止对象。
- 若清理逻辑确需内部容错，应封装为独立的无外泄异常辅助函数（在辅助函数体内完成 `try/catch`），避免在 `finally` 块中直接嵌套 `throw` 触发 ESLint 保守告警并降低可读性。

- **静态检查（`static`）**：`eslint.config.mjs` 在 ESLint 10.17.0 中对 JS/MJS/TS 生产源码与夹具均启用 `no-unsafe-finally: 'error'`，由 `scripts/verify-fixtures.mjs` 核验默认生产路径探针与成对正反例夹具。
- **行为与工具边界单元测试（`unit`）**：`tests/unit/rule-behaviors.test.ts` 在运行期实测证明 `finally` 直接 `return`/`throw` 与清理函数运行期抛错会覆盖原结果，并实测验证 ESLint 10.17.0 对内部循环 `break`（放行）、嵌套函数 `return`（放行）与内嵌 `try/catch` 局部 `throw`（保守报错）的真实行为差异。
- **覆盖边界与人工评审（`manual`）**：由于静态 AST 规则无法阻止被调用的清理函数在运行期抛错，且对局部捕获的 `throw` 采取保守策略，本条覆盖程度准确标为 `partial`，清理函数的运行期异常防护仍需单元测试与人工评审兜底。

#### 人工评审要点

- 确认 finally 块仅执行幂等且有边界保护的清理操作（如释放句柄、标记状态收尾）
- 确认 finally 调用的清理辅助函数在运行期不会意外抛出未捕获异常覆盖 try/catch 的原始业务异常
- 理解 ESLint 10.17.0 对内嵌 try/catch 中 throw 的保守拦截行为，避免在 finally 内编写复杂嵌套异常流

---

### FE-JS-002【强制】默认使用严格相等并规范 Promise 并发与拒绝处理，禁止静默吞错

- **English**: Use strict equality by default and handle Promise concurrency and rejections without silent swallowing
- **Summary**: Use strict equality by default. Ordinary nullish checks exclude document.all from their domain. ESLint smart exemptions do not guarantee coercion-free comparisons. Handle concurrent Promise failures explicitly.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / build / ssr / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：常规相等性比较与空值判定；多异步请求并发聚合、部分容错与异常传播
- **验证与门禁**：静态检查 + 单元测试 + 人工评审（ESLint `eqeqeq`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-JS-001`、`FE-TS-001`、`FE-ASYNC-001`

#### 正文规定

1. **默认使用严格相等（`===` / `!==`），杜绝隐式类型转换比较**：
   - 常规值比较必须使用 `===` 与 `!==`，禁止依赖 `==` / `!=` 触发字符串、布尔与数字之间的隐式类型转换；
   - **普通业务值判空**。排除带 `[[IsHTMLDDA]]` 内部槽的对象后，`value == null` 等价于 `value === null || value === undefined`。判非空的 `value != null` 等价于 `value !== null && value !== undefined`。对可能包含浏览器 `document.all` 的输入，必须使用严格双判。
   - **工具边界**。ESLint 的 `eqeqeq: ['error', 'smart']` 放行与 `null` 字面量比较、`typeof` 比较和两个同类型字面量比较。手册仍要求后两类使用严格比较。数值输入下，`typeof value == new String('number')` 可通过该规则且结果为真，改为 `===` 却为假。
2. **按业务语义显式选择 `Promise` 并发组合并正确处理拒绝**：
   - 当多个独立异步任务**全部成功才构成有效结果**时，使用 `Promise.all`，并注意单项失败后 `Promise.all` 会立即拒绝，若其余在途请求不应继续消耗资源或产生副作用，应通过共享 `AbortController` 主动取消；
   - 当多个独立异步任务**允许部分成功、部分降级**时，使用 `Promise.allSettled`，并且**必须显式检查每一项的 `status === 'rejected'` 分支**（记录原因、上报指标或向界面输出可感知的局部降级信息）；
   - 禁止在构建 `Promise` 数组之前提前创建未被立即挂载错误处理器的孤立 `Promise`（防止前置同步抛错导致未处理拒绝逃逸）。
3. **禁止静默吞错**：
   - 严禁编写空的 `catch {}`、`.catch(() => {})` 或无日志无反馈地 `.catch(() => null)` 掩盖异常；
   - 任何被局部捕获的异常必须满足三者之一：向上重新抛出（可包装上下文 `cause`）、进入明确可观测的界面错误/降级恢复态，或写入受控错误上报并附带说明为何可安全降级。

**按失败后还需要的结果选组合方式。** 订单和汇率缺一不可时可用 `Promise.all`，任一拒绝后不展示总价。独立的库存和评论可用 `allSettled` 分别显示成功与失败。把两笔写入放进 `all` 无法获得事务性，第一笔失败后第二笔仍可能完成。

#### 正例

```js
export async function loadDashboardPanels(fetchPanel, panelIds, onPartialFailure) {
  // 合规一：eqeqeq smart 允许显式判空 value == null；常规比较一律使用 === / !==
  if (panelIds == null || panelIds.length === 0) {
    return [];
  }

  const tasks = panelIds.map((panelId) => {
    if (typeof panelId !== 'string' || panelId.trim() === '') {
      return Promise.reject(new TypeError('panelId 必须为非空字符串'));
    }
    return fetchPanel(panelId);
  });

  // 合规二：允许部分区块降级时选用 Promise.allSettled，并显式处理每个 rejected 分支
  const settled = await Promise.allSettled(tasks);
  const loadedPanels = [];
  const failures = [];

  for (let index = 0; index < settled.length; index += 1) {
    const outcome = settled[index];
    if (outcome.status === 'fulfilled') {
      loadedPanels.push(outcome.value);
    } else {
      failures.push({ panelId: panelIds[index], reason: outcome.reason });
    }
  }

  if (failures.length > 0) {
    onPartialFailure(failures);
  }

  return loadedPanels;
}
```

#### 反例

```js
export async function loadDashboardPanelsUnsafe(fetchPanel, panelIds, statusCode) {
  // 违规一：宽松比较引发隐式类型转换（如 '' == 0、'0' == false）
  if (statusCode == 0 || panelIds.length == false) {
    return [];
  }

  try {
    // 违规二：单个非关键接口失败用空 .catch(() => null) 静默吞错，完全丢失故障信号
    const results = await Promise.all(panelIds.map((id) => fetchPanel(id).catch(() => null)));
    return results.filter((item) => item != false);
  } catch {
    // 违规三：空 catch 块静默吞掉未预期异常
    return [];
  }
}
```

#### 例外与检查边界

- 对任意宿主对象要求精确判空时，不能用 `typeof value === "undefined"` 替代严格双判，浏览器中 `typeof document.all` 也返回 `"undefined"`。
- 比较 `NaN`（`NaN === NaN` 为 `false`）或需要区分 `+0` 与 `-0` 时，应采用 `Number.isNaN(value)` 或 `Object.is(a, b)`。
- 在资源清理辅助函数内部确需隔离局部失败且已记录受控诊断信息时，允许消化异常避免覆盖主业务错误（参见 `FE-JS-001`），但必须留有可观测处理痕迹，不得以空 `catch {}` 静默忽略。

让一项先拒绝，另一项延迟成功。检查错误提示、可用分区和迟到的副作用。重新提交前先查已完成项，防止部分成功变成重复写入。

- **静态检查（`static`，`partial`）**：本仓已在 `eslint.config.mjs` 启用 `eqeqeq: ['error', 'smart']`，并在 `fixtures/lint/` 登记正反例夹具、`scripts/verify-fixtures.mjs` 生产配置探针及 `tests/unit/doc-examples.test.ts` 生产配置实测（精确验证 `x == null`、`typeof` 比较、同类型字面量比较均被 `smart` 放行，而普通变量宽松比较由目标键 `eqeqeq` 精确拦截）。
- **行为与人工评审边界（`manual`）**：静态规则仅覆盖相等性操作符且不会拦截 `typeof x == 'string'` 或同类型字面量 `==`，也无法判断 `Promise.all` 与 `Promise.allSettled` 是否匹配业务语义或 `.catch(...)` 是否属于静默吞错，必须通过异步失败分支单元测试与代码评审持续校验。

#### 人工评审要点

- 检查判空输入是否可能包含 document.all，其余比较包括 typeof 均优先使用严格比较
- 核对并发任务选用 Promise.all（全成功原子语义）还是 Promise.allSettled（部分成功容错语义）是否与业务需求一致，且 Promise.all 失败时已评估是否需取消其余未完成请求
- 核对 Promise.allSettled 消费端是否遍历并处理了 status === "rejected" 的条目（上报、告警或界面降级提示），未只过滤 fulfilled 而静默丢弃错误
- 核对所有 try/catch 与 .catch(...) 分支是否存在空回调或无痕吞错，确认异常要么向上传播、要么进入可观测的降级恢复路径

---

## 第 05 章 TypeScript 类型系统与工程实践

### FE-TS-001【强制】明确处理 Promise 的执行结果和拒绝

- **English**: Explicitly handle Promise resolutions and rejections with type-aware linting
- **Summary**: Handle every Promise via await, return, or explicit error handling rather than leaving floating Promises or discarding them with void, enforced with @typescript-eslint/no-floating-promises (ignoreVoid: false).
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / build / ssr / client-runtime / test；语言：typescript（TypeScript 6.0 (strict)）；场景：异步函数调用与事件回调中的 Promise 调度；后台刷新、状态更新与数据加载调用链
- **验证与门禁**：静态检查 + 类型检查 + 人工评审（typescript-eslint `@typescript-eslint/no-floating-promises`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-JS-001`、`FE-API-001`、`FE-ASYNC-001`

#### 正文规定

1. 在 TypeScript 代码中调用返回 `Promise` 的函数或表达式时，**必须明确处理其执行结果与拒绝路径**，包括以下合法方式之一：
   - 在 `async` 函数中使用 `await` 等待并在适当边界捕获异常；
   - 将该 `Promise` `return` 给上层调用者，由上层负责统一处理；
   - 在无法 `await` 的回调边界（如 DOM 事件监听器）显式挂载 `.catch(onRejected)` 或 `.then(onFulfilled, onRejected)` 处理拒绝。
2. **禁止裸调用返回 `Promise` 的函数而不处理其结果**，也**禁止仅使用 `void someAsyncTask()` 丢弃 Promise**。
3. ESLint 配置必须接入真实的 TypeScript 类型信息，并将 `@typescript-eslint/no-floating-promises` 的 `ignoreVoid` 选项显式设为 `false`。

#### 正例

```ts
export async function refreshRuleAndReturn(
  loadDetail: (id: string) => Promise<string>,
  id: string
): Promise<string> {
  // 合法方式一：await 并传播给上层边界
  const detail = await loadDetail(id);
  return detail;
}

export function triggerRuleLoadInEvent(
  loadDetail: (id: string) => Promise<void>,
  id: string,
  onError: (reason: unknown) => void
): void {
  // 合法方式二：在同步事件边界显式挂载拒绝处理
  loadDetail(id).catch((error: unknown) => {
    onError(error);
  });
}

export function forwardRuleLoad(
  loadDetail: (id: string) => Promise<string>,
  id: string
): Promise<string> {
  // 合法方式三：直接返回给调用方处理
  return loadDetail(id);
}
```

#### 反例

```ts
export function badFloatingCalls(loadDetail: (id: string) => Promise<string>, id: string): void {
  // 违规一：悬空 Promise，既未 await/return 也未挂载错误处理
  loadDetail(id);

  // 违规二：仅使用 void 丢弃，无法捕获运行期拒绝（ignoreVoid: false 将拦截此写法）
  void loadDetail(id);
}
```

#### 例外与检查边界

- 本条不禁止“不阻塞当前同步回调的异步启动”，但要求必须在启动点或封装函数内部显式消化拒绝（例如 `task().catch(handleError)`），而不是裸调或裸 `void`。
- 纯 JavaScript 文件（无类型服务）无法运行 `@typescript-eslint/no-floating-promises`，需结合运行期 `unhandledrejection` 监控与代码评审把关。

- **类型感知静态检查（`static` + `type`）**：`eslint.config.mjs` 分别为应用源码（`tsconfig.app.json`）、测试与配置（`tsconfig.node.json`）及校验夹具（`tsconfig.fixtures.json`）提供真实 TS 类型信息，启用 `@typescript-eslint/no-floating-promises: ['error', { ignoreVoid: false, ignoreIIFE: false }]`。`scripts/verify-fixtures.mjs` 通过 `calculateConfigForFile` 与诊断校验双重确认规则真实生效。
- **覆盖边界（`manual`）**：静态检查无法判断 `.catch(...)` 内部是否真正向用户反馈错误或恢复状态（例如空回调 `.catch(() => {})` 或仅含注释的 catch 虽能通过 lint 却会静默吞掉未预期渲染或运行期故障），必须由行为测试与人工评审兜底。

#### 人工评审要点

- 核对 .catch(() => {}) 是否为空吞错，确认拒绝分支具备明确状态回滚、用户反馈或受控日志记录
- 核对 DOM 事件监听器（非 async 签名）调用异步流程时，是否在边界统一 catch 并更新界面错误状态
- 确认所有需受检的 TypeScript 文件确实纳入对应 tsconfig 项目，而非落入无类型信息的回退解析

---

### FE-TS-002【强制】未知数据使用 unknown 与可辨识联合收窄，禁止显式 any 逃逸检查

- **English**: Narrow unknown external data with discriminated unions and disallow explicit any escape hatches
- **Summary**: Type untrusted external or dynamic payloads as unknown, model mutually exclusive domain states with discriminated unions and exhaustive narrowing, and forbid explicit any annotations in application code.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / build / ssr / client-runtime / test；语言：typescript（TypeScript 6.0 (strict)）；场景：外部 JSON 响应、URL 查询串、postMessage 与 catch 异常载荷解析；异步请求状态机、错误枚举与多形态业务事件建模
- **验证与门禁**：静态检查 + 类型检查 + 单元测试 + 人工评审（typescript-eslint `@typescript-eslint/no-explicit-any`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-TS-001`、`FE-API-001`

#### 正文规定

1. **未知或不可信输入必须标注为 `unknown` 并经运行期收窄后再消费**：
   - 所有跨越进程、网络、存储或宿主边界进入应用的数据（包括 `JSON.parse()` 结果、`fetch` 响应体、`window.postMessage` 消息、`localStorage` 读取值、第三方动态回调参数与 `catch (error: unknown)` 异常对象）必须以 `unknown` 承接；
   - 在读取属性或调用方法前，必须通过 `typeof`、`Array.isArray`、`instanceof`、`in`、受测试覆盖的类型谓词（`value is T`）或结构化解析器将其安全收窄为具体领域类型（与 `FE-API-001` 保持一致）。
2. **禁止在业务代码中使用显式 `any` 或无校验断言逃逸类型检查**：
   - 禁止在参数、变量、返回值、泛型实参（如 `Promise<any>`、`Record<string, any>`、`any[]`）中书写显式 `any`；
   - 禁止用“把 `: any` 机械替换成 `as TargetType` 或 `as unknown as TargetType`”的方式糊弄静态检查，因为依据 TypeScript Everyday Types，类型断言在编译后完全擦除，不产生任何运行期防护。
3. **使用可辨识联合（Discriminated Unions）与 `never` 穷尽性检查建模互斥状态**：
   - 对异步加载态（`idle` / `loading` / `ready` / `error`）、错误分类或事件消息分发，应使用带字面量判别键（如 `kind` 或 `status`）的联合类型替代多个彼此独立的布尔标志位，并在 `switch` 默认分支使用 `never` 辅助函数保证新增分支在编译期即被发现。

**把形状检查和业务判断分开。** 网络返回 `{ kind: "ready", rows: [null] }` 时，识别 `kind`、验证 `Array.isArray(rows)` 仍不够。逐项检查对象非空、必填字段与数值范围，区分合法空数组和无法解析的响应。

#### 正例

```ts
export type SyncMessage =
  | { readonly kind: 'rule-updated'; readonly ruleId: string; readonly version: number }
  | { readonly kind: 'sync-failed'; readonly retryable: boolean; readonly reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseSyncMessage(payload: unknown): SyncMessage | null {
  if (!isRecord(payload) || typeof payload.kind !== 'string') {
    return null;
  }

  if (
    payload.kind === 'rule-updated' &&
    typeof payload.ruleId === 'string' &&
    typeof payload.version === 'number' &&
    Number.isInteger(payload.version)
  ) {
    return {
      kind: 'rule-updated',
      ruleId: payload.ruleId,
      version: payload.version
    };
  }

  if (
    payload.kind === 'sync-failed' &&
    typeof payload.retryable === 'boolean' &&
    typeof payload.reason === 'string'
  ) {
    return {
      kind: 'sync-failed',
      retryable: payload.retryable,
      reason: payload.reason
    };
  }

  return null;
}

function assertNever(unexpected: never): never {
  throw new Error(`未处理的消息分支：${JSON.stringify(unexpected)}`);
}

export function describeSyncMessage(message: SyncMessage): string {
  switch (message.kind) {
    case 'rule-updated':
      return `规则 ${message.ruleId} 已更新至 v${message.version}`;
    case 'sync-failed':
      return message.retryable
        ? `同步失败（可重试）：${message.reason}`
        : `同步失败：${message.reason}`;
    default:
      return assertNever(message);
  }
}
```

#### 反例

```ts
// 违规一：显式 any 关闭全部类型检查，字段拼写错误与空值访问在编译期完全静默
export function handleSyncMessageBad(payload: any): string {
  if (payload.kind === 'rule-updated') {
    return `规则 ${payload.ruleId.toUpperCase()} 版本 ${payload.verison}`;
  }
  return payload.reason.trim();
}

// 违规二：用无校验 as 断言假装替代 any，编译擦除后对畸形输入同样在运行期崩溃
export function parseSyncMessageFakeSafe(raw: string): { kind: 'rule-updated'; ruleId: string } {
  return JSON.parse(raw) as { kind: 'rule-updated'; ruleId: string };
}
```

#### 例外与检查边界

- 极少数底层类型工具或无类型第三方库声明适配层若因函数参数逆变或条件类型推导限制确实无法用 `unknown` 表达，可在独立隔离的适配模块中局部豁免，并附带解释注释，但对外导出类型严禁暴露 `any`。
- 纯 JavaScript 文件不具备 TypeScript 静态类型检查，应通过运行期防御性校验（`FE-API-001`、`FE-JS-002`）与单元测试兜底。

加入未知标签、缺字段、数组中的坏项及合法的零值。前几项应进入协议错误分支并保留诊断位置，最后一项正常显示。类型谓词声明本身无法证明函数体正确。

- **静态检查（`static`）**：本仓在 `eslint.config.mjs` 显式启用 `@typescript-eslint/no-explicit-any: 'error'`，并通过 `fixtures/lint/` 正反例夹具及 `scripts/verify-fixtures.mjs` 生产路径内存探针持续验证。
- **类型检查（`type`）**：本仓 `tsconfig.app.json`、`tsconfig.node.json` 与 `tsconfig.fixtures.json` 均启用 `strict: true`（包含 `noImplicitAny` 与 `useUnknownInCatchVariables`），编译期阻止隐式 `any` 及未收窄的 `unknown` 属性访问。
- **单元测试（`unit`）**：`tests/unit/contracts.test.ts` 对外部 `unknown` 载荷的运行期收窄解析器进行正向与畸形边界输入测试，证明运行期类型守卫真实有效。
- **人工评审边界（`manual`）**：自定义类型谓词 `value is T` 内部逻辑的严密性、双重断言绕过检查与可辨识联合的状态建模质量，仍须由单元测试与人工评审持续把关。

#### 人工评审要点

- 核查业务源码、API 解析与测试断言中是否出现显式 any、Record<string, any> 或未经运行期校验的 as unknown as Target 双重断言
- 核查 JSON.parse、postMessage、localStorage、URL 参数与 catch (error: unknown) 边界是否统一以 unknown 进入并经运行期类型守卫收窄
- 核查自定义类型谓词（value is T）内部是否确实逐项校验了必填字段类型，未仅靠宽松 truthy 判断放行畸形对象
- 核查互斥业务状态（加载中/成功/失败、不同事件类型）是否采用带字面量判别字段的可辨识联合并配合 never 穷尽检查

---
