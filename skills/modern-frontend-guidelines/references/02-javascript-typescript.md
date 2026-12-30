<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 04-05 JavaScript 现代运行机制与 TypeScript 类型工程

> 本切片由《现代前端开发手册（凌霄版）v1.0.1》唯一事实源自动生成，可完全离线使用。本文件共收录 **14** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-JS-001` | 【强制】 | 04 | 防止 finally 中的控制流覆盖既有执行结果 | 静态检查 + 单元测试 + 人工评审（ESLint `no-unsafe-finally`） |
| `FE-JS-002` | 【强制】 | 04 | 禁止静默吞错，捕获的异常必须重抛、进入可观测错误态或受控上报 | 静态检查 + 单元测试 + 人工评审（ESLint `no-empty`、ESLint `no-restricted-syntax`、typescript-eslint `@typescript-eslint/only-throw-error`） |
| `FE-JS-003` | 【强制】 | 04 | 明确闭包读取的时点和共享对象的修改权 | 人工评审 |
| `FE-JS-004` | 【推荐】 | 04 | 限制同时启动的任务数，别先全部启动再分组等待 | 人工评审 |
| `FE-JS-005` | 【强制】 | 04 | 按约定精度处理金额，守住安全整数边界 | 静态检查 + 人工评审（ESLint `no-loss-of-precision`） |
| `FE-JS-006` | 【强制】 | 04 | 区分日历日期、时间点和带时区的业务时间 | 静态检查 + 人工评审（ESLint `no-restricted-syntax`） |
| `FE-JS-007` | 【推荐】 | 04 | 由使用方启动和释放模块资源 | 人工评审 |
| `FE-JS-008` | 【强制】 | 04 | 默认使用严格相等，判空只对普通业务值用 == null | 静态检查 + 浏览器测试 + 单元测试 + 人工评审（ESLint `eqeqeq`） |
| `FE-JS-009` | 【强制】 | 04 | 按业务语义选择 Promise 并发组合并显式处理每项拒绝 | 静态检查 + 单元测试 + 人工评审（ESLint `no-async-promise-executor`） |
| `FE-TS-001` | 【强制】 | 05 | 明确处理 Promise 的执行结果和拒绝 | 静态检查 + 类型检查 + 人工评审（typescript-eslint `@typescript-eslint/no-floating-promises`、typescript-eslint `@typescript-eslint/no-misused-promises`、typescript-eslint `@typescript-eslint/await-thenable`） |
| `FE-TS-002` | 【强制】 | 05 | 未知数据使用 unknown 与可辨识联合收窄，禁止显式 any 逃逸检查 | 静态检查 + 类型检查 + 单元测试 + 人工评审（typescript-eslint `@typescript-eslint/no-explicit-any`、ESLint `no-restricted-syntax`、typescript-eslint `@typescript-eslint/ban-ts-comment`、typescript-eslint `@typescript-eslint/switch-exhaustiveness-check`、typescript-eslint `@typescript-eslint/no-unsafe-assignment`、typescript-eslint `@typescript-eslint/no-unsafe-call`、typescript-eslint `@typescript-eslint/no-unsafe-member-access`、typescript-eslint `@typescript-eslint/no-unsafe-argument`、typescript-eslint `@typescript-eslint/no-unsafe-return`） |
| `FE-TS-003` | 【强制】 | 05 | 用真实工程检查空值，断言必须有可核对的前提 | 静态检查 + 人工评审（typescript-eslint `@typescript-eslint/no-non-null-assertion`） |
| `FE-TS-004` | 【推荐】 | 05 | 用可选属性表达更新意图，区分省略、清空和赋值 | 人工评审 |
| `FE-TS-005` | 【推荐】 | 05 | 让泛型表达调用者需要的类型关系 | 人工评审 |

## 第 04 章 JavaScript 现代语法与运行机制

<a id="fe-js-001"></a>

### FE-JS-001【强制】防止 finally 中的控制流覆盖既有执行结果

- **English**: Prevent control flow statements inside finally blocks from overriding try/catch outcomes
- **Summary**: Avoid control flow statements whose abrupt completion escapes a finally block and overwrites try/catch return values or exceptions, understanding the exact boundary between ECMA-262 completion semantics, engineering prohibition, and ESLint 10.17.0 no-unsafe-finally.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / build / ssr / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：异常捕获与资源释放块；异步加载态收尾与清理逻辑
- **验证与门禁**：静态检查 + 单元测试 + 人工评审（ESLint `no-unsafe-finally`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-TS-001`、`FE-ASYNC-001`、`FE-JS-007`

#### 正文规定

1. `finally` 代码块仅用于执行收尾与资源清理（例如关闭句柄、清除计时器、记录收尾状态），**严禁在 `finally` 块中编写会导致非正常完成记录逃出 `finally` 的控制流语句**（包括直接 `return`、直接向外传播的 `throw`、以及跳出外层循环或外层标签的 `break` / `continue`）。
2. 返回值在 `try`/`catch` 里算好、到 `try...finally` 之后再统一 `return`。`finally` 仍会在 `try` 或 `catch` 中的 `return` 生效前执行，因此直接 `return` 不会跳过收尾；统一出口是为了让分支更清楚，并避免 `finally` 中的控制流或清理函数抛错覆盖返回值或向上传播的异常。
3. 须清晰区分 **ECMAScript 运行期语义**、**团队工程禁令** 与 **ESLint 10.17.0 工具行为**：
   - `finally` 内定义的嵌套函数、箭头函数或类方法内部的 `return`，仅作用于该子函数自身，合法且 ESLint 放行；
   - `finally` 内部循环或 `switch` 中仅用于终止该内部结构的 `break` / `continue`（未指向外层标签），运行期在内部消费完毕不会改变 `finally` 的 `normal` 完成类型，ESLint 10.17.0 亦放行；
   - `finally` 内嵌 `try { throw ... } catch { ... }` 虽然在运行期被局部捕获、不会逃出 `finally`，但 ESLint 10.17.0 的 `no-unsafe-finally` 仍会保守报错，工程上亦应将此类复杂清理逻辑抽离到独立受保护函数，而非堆叠在 `finally` 块内；
   - `finally` 调用的外部清理函数若在运行期抛出未捕获异常，同样会覆盖 `try`/`catch` 原结果，而静态 lint 无法发现，须通过清理函数自身的异常防护与单元测试兜底。
4. 可能抛错的清理逻辑先抽成独立函数，在函数内部把异常接住、不往外抛，再由 `finally` 调用它，正例不得在 `finally` 内嵌 `try/catch` 示范容错（与第 3 点口径一致，避免被照抄）；`loading = false` 这类简单赋值直接写在 `finally` 里就行，不用为它单抽函数。清理错误要进受控上报（见 `FE-JS-002`），正例里的 `console.warn` 只是占位。异步清理返回的 Promise 须在异步边界等待并接住拒绝（同步 `try/finally` 接不住稍后发生的拒绝），或在契约中明示不等待及其后果；不得让清理拒绝成为未处理拒绝或覆盖原结果。

#### 原因与典型错误后果

根据 ECMA-262 第 17 版（`14.15.3 Runtime Semantics: Evaluation`），引擎求值 `try ... finally` 时，会先保存 `try`（或 `catch`）产生的完成记录 `B`，再求值 `finally` 产生完成记录 `F`。**只有当 `F.[[Type]]` 不是 `normal` 时（即非正常完成记录最终逃出了 `finally` 块），引擎才会丢弃 `B` 并改用 `F`**；若 `F.[[Type]]` 为 `normal`，引擎会恢复原始的 `B`。

**在 `finally` 中写 `return` / `throw` 并非 ECMAScript 语法错误**，代码可正常解析和执行，因此缺陷极具隐蔽性：

- `try` 中抛出的真实业务错误或网络异常被 `finally` 的 `return` 完全吞没，调用方误以为操作成功；
- `try` 中计算出的有效返回值被 `finally` 的默认值或 `throw` 覆盖，导致静默返回错误数据或掩盖根因；
- `finally` 中指向外层循环或标签的 `break` / `continue` 绕过原本挂起的异常抛出；
- `finally` 调用的清理函数在运行期意外抛错，同样会以 `throw` 完成记录逃出 `finally` 覆盖 `try` 原异常。

#### 正例

```js
// 独立受保护的清理函数：内部容错、无外泄异常。onCleanup 可以是同步的，
// 也可以返回 Promise，拒绝在这里接住。要等清理真正做完，调用方须在
// async 边界 await 本函数；同步边界只能保证它不覆盖原结果，等不到它完成。
async function notifyCleanupSafely(onCleanup, result) {
  try {
    await onCleanup(`cleaned:${result}`);
  } catch {
    console.warn('规则清理记录失败'); // 占位：项目里换成受控上报，保留原始结果或异常
  }
}

export function parseRuleTag(rawInput, onCleanup) {
  let result = 'UNKNOWN';
  try {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      throw new Error('Rule tag must not be empty');
    }
    result = trimmed.toUpperCase();
  } finally {
    // 清理抽离为独立受保护函数：finally 内不嵌 try/catch、不写控制流。
    // 这里是同步边界，明示不等清理完成（它可能在返回后才结束），
    // 但拒绝已被函数内部接住，不会变成未处理拒绝。
    void notifyCleanupSafely(onCleanup, result);
  }
  return result;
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

把观察器替换成一个直接抛错的函数，再换成返回拒绝 Promise 的函数。有效标签仍应返回大写，空标签仍应抛出原始校验错误，拒绝不成为未处理拒绝。要断言清理已完成，须在异步边界 await 清理函数，同步 `try` 等不到稍后发生的拒绝。

- **静态检查（`static`）**：`eslint.config.mjs` 在 ESLint 10.17.0 中对 JS/MJS/TS 生产源码与夹具均启用 `no-unsafe-finally: 'error'`，由 `scripts/verify-fixtures.mjs` 核验默认生产路径探针与成对正反例夹具。
- **行为与工具边界单元测试（`unit`）**：`tests/unit/rule-behaviors.test.ts` 在运行期实测证明 `finally` 直接 `return`/`throw` 与清理函数运行期抛错会覆盖原结果，并实测验证 ESLint 10.17.0 对内部循环 `break`（放行）、嵌套函数 `return`（放行）与内嵌 `try/catch` 局部 `throw`（保守报错）的真实行为差异。
- **覆盖边界与人工评审（`manual`）**：由于静态 AST 规则无法阻止被调用的清理函数在运行期抛错，且对局部捕获的 `throw` 采取保守策略，本条覆盖程度准确标为 `partial`，清理函数的运行期异常防护仍需单元测试与人工评审兜底。

#### 依据与边界

- STANDARD · Ecma International — ECMA-262 17th edition (try statement and JSON serialization)（2026-12-30）。ECMA-262（第 17 版，ECMAScript 2026）14.15.3 规定：执行完 try/catch 产生完成记录 B 后执行 finally 产生 F；仅当 F 的完成类型不是 normal（即 return/throw/break/continue 最终逃出 finally 块）时，F 才会覆盖 B。 finally 中使用控制流语句在 ECMAScript 中属于合法语法而非语法错误；在 finally 内部循环中消费的 break/continue 或内部 try/catch 局部捕获的 throw 不会导致 finally 以非正常完成结束。禁止不安全的 finally 控制流属于工程正确性规约。
- TOOL · ESLint — no-unsafe-finally（2026-12-27）。经核对本仓锁定的 ESLint 10.17.0 源码（lib/rules/no-unsafe-finally.js）与官方文档：该规则拦截直接离开 finally 块的 return、throw、外层 break/continue，放行嵌套函数/类内的 return 及嵌套循环/switch 内的局部 break/continue，但对 finally 内嵌 try/catch 局部捕获的 throw 仍会保守报错。 ESLint no-unsafe-finally 属于静态 AST 检查，存在两类与运行期语义的差异：（1）对 finally 内部 try/catch 局部捕获的 throw 会保守报错；（2）无法静态阻止 finally 调用的清理辅助函数在运行期意外抛出新异常覆盖原结果。因此自动化覆盖定级为 partial，不夸大为完整覆盖。

#### 人工评审要点

- 确认 finally 块仅执行幂等且有边界保护的清理操作（如释放句柄、标记状态收尾）
- 确认 finally 调用的清理辅助函数在运行期不会意外抛出未捕获异常覆盖 try/catch 的原始业务异常
- 理解 ESLint 10.17.0 对内嵌 try/catch 中 throw 的保守拦截行为，避免在 finally 内编写复杂嵌套异常流

---

<a id="fe-js-002"></a>

### FE-JS-002【强制】禁止静默吞错，捕获的异常必须重抛、进入可观测错误态或受控上报

- **English**: Never swallow errors silently; rethrow, surface an observable error state, or report under control
- **Summary**: Never hide failures behind an empty catch or a silent .catch fallback. Every locally caught exception is rethrown, turned into an observable error or degraded state, or written to controlled error reporting.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / build / ssr / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：异常捕获、拒绝处理与降级恢复
- **验证与门禁**：静态检查 + 单元测试 + 人工评审（ESLint `no-empty`、ESLint `no-restricted-syntax`、typescript-eslint `@typescript-eslint/only-throw-error`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-JS-001`、`FE-JS-008`、`FE-JS-009`、`FE-TS-001`、`FE-ASYNC-001`

#### 正文规定

1. **禁止静默吞错**：
   - 严禁编写空的 `catch {}`、`.catch(() => {})` 或无日志无反馈地 `.catch(() => null)` 掩盖异常；
   - 任何被局部捕获的异常必须满足三者之一：向上重新抛出（可包装上下文 `cause`）、进入明确可观测的界面错误/降级恢复态，或写入受控错误上报并附带说明为何可安全降级。

并发组合里丢弃 `rejected` 条目同样是吞错，选型与逐项处理见 `FE-JS-009`；严格相等与判空见 `FE-JS-008`。

#### 原因与典型错误后果

到处写 `.catch(() => [])` 或空 `catch {}`，会导致接口认证失效、契约变更或服务端 `500` 长期处于“无报错空白列表”状态，线上故障无法及时察觉与定位。吞错还把“没数据”和“出错了”混成一件事，用户与排障者都无从判断该重试还是该等。

#### 正例

```js
export async function loadPanels(fetchPanel, panelIds, reportFailure) {
  try {
    return await Promise.all(panelIds.map(async (id) => fetchPanel(id)));
  } catch (error) {
    // 受控上报后重抛：调用方进错误态，故障信号不丢
    reportFailure({ action: 'loadPanels', error });
    throw error;
  }
}

export async function loadOptionalBadge(fetchBadge, reportFailure) {
  // 非关键旁路可降级，但必须留痕并给出可感知的降级结果
  return fetchBadge().catch((error) => {
    reportFailure({ action: 'loadOptionalBadge', error });
    return { degraded: true, count: null };
  });
}
```

#### 反例

```js
export async function loadPanelsUnsafe(fetchPanel, panelIds) {
  try {
    // 违规一：单个接口失败用空 .catch(() => null) 静默吞错，完全丢失故障信号
    const results = await Promise.all(panelIds.map((id) => fetchPanel(id).catch(() => null)));
    return results.filter((item) => item !== null);
  } catch {
    // 违规二：空 catch 块静默吞掉未预期异常
    return [];
  }
}
```

#### 例外与检查边界

- 在资源清理辅助函数内部确需隔离局部失败且已记录受控诊断信息时，允许消化异常避免覆盖主业务错误（参见 `FE-JS-001`），但必须留有可观测处理痕迹，不得以空 `catch {}` 静默忽略。
- 非关键旁路任务降级容错时，仍须显式记录受控错误日志或展示降级状态。

- **静态检查（`static`，`partial`）**：空 `catch` 块由显式写死的 `no-empty`（`allowEmptyCatch: false`）拦截，`.catch(...)` 静默吞错只查到 `() => {}` 与 `() => null` 两种写法，两键同开 Vue script 段；`only-throw-error` 只开应用源码查 `throw` 非 Error（测试块关掉），正反例夹具在 `fixtures/lint/`；只写注释的空 `catch` 会被放行、`.catch(具名空函数)` 查不到。
- **行为与人工评审边界（`unit` / `manual`）**：降级是否真的可观测、错误态是否可恢复，须通过异步失败分支单元测试与代码评审校验。

#### 依据与边界

- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将“禁止空 catch 与无痕 .catch 静默吞错，局部捕获必须重抛、进入可观测降级态或受控上报”确立为 JavaScript 运行时强制基线。 允许对非关键辅助任务执行降级容错，但前提是显式记录失败信息，不得无声丢弃。

#### 人工评审要点

- 核对所有 try/catch 与 .catch(...) 分支是否存在空回调或无痕吞错，确认异常要么向上传播、要么进入可观测的降级恢复路径

---

<a id="fe-js-003"></a>

### FE-JS-003【强制】明确闭包读取的时点和共享对象的修改权

- **English**: Define snapshot timing and mutation ownership
- **Summary**: Capture submission values before deferral. Do not sort a borrowed array in place or mutate nested references shared with another view.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：异步确认、延迟执行、排序和可变行数据
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-001`、`FE-CMP-004`、`FE-ASYNC-001`

#### 正文规定

回调应明确读取操作发生时的值，还是执行时的最新值。确认框、批量请求等绑定某次操作时，提前提取所需字段。循环内为每个回调建立独立绑定，避免共享一个不断变化的下标。

未获修改权不得原地排序输入数组或改写其中的对象。复制外层数组只隔离顺序，修改嵌套字段还要沿变化路径创建新对象。

#### 原因与典型错误后果

`const` 保证绑定不被重新赋值，无法固定对象内部的数量。确认时是两件，用户继续编辑为五件，晚执行的回调就可能送出从未确认的五件。

#### 正例

```js
export function prepareLines(rows) {
  const sorted = [...rows].sort((a, b) => a.rank - b.rank);
  return sorted.map(({ id, detail: { quantity } }) => () => ({ id, quantity }));
}
```

#### 反例

```js
export function prepareLines(rows) {
  rows.sort((a, b) => a.rank - b.rank);
  return rows.map((row) => () => ({ id: row.id, quantity: row.detail.quantity }));
}
```

#### 例外与检查边界

需要实时读取的订阅可以保留引用。明确归本函数独占的工作数组允许就地排序，须确保没有共享的可变元素被连带修改。

给第二行更小的排序值，生成回调后把它的数量由 2 改为 5。第一个回调仍应返回该行和 2，原数组顺序保持不变。

本仓没有通用引用分析，需核对实际调用顺序和对象共享关系。

#### 依据与边界

- STANDARD · ECMA-262 — Function definitions（2026-12-27）。闭包通过词法环境解析外层绑定。 创建回调不会自动冻结它访问的对象。
- STANDARD · ECMA-262 — Array.prototype.sort（2026-12-27）。sort 会对原数组执行写入。 在副本上排序是保留输入顺序的一种方式。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。借用对象只读，修改权和读取时点需要明确。 不要求无差别深拷贝。

#### 人工评审要点

- 给第二行更小的排序值，生成回调后把它的数量由 2 改为 5。第一个回调仍应返回该行和 2，原数组顺序保持不变。

---

<a id="fe-js-004"></a>

### FE-JS-004【推荐】限制同时启动的任务数，别先全部启动再分组等待

- **English**: Bound how many tasks start at once; do not start everything then group the waiting
- **Summary**: Start work in bounded groups, storing functions or inputs until their turn. Grouping already-started tasks does not lower the starting peak. Yielding the main thread is covered by FE-PERF-006.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：浏览器批量加载预览、批量请求与可取消计算的并发上限
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-JS-002`、`FE-PERF-002`、`FE-ASYNC-001`、`FE-PERF-006`、`FE-JS-009`

#### 正文规定

对大批量任务，根据服务容量和实测资源开销限制同时启动数。保存待执行函数或输入，轮到时再调用。已启动全部请求后再分组等待，无法降低启动峰值。

单任务太长、需要让出主线程是另一回事，见 `FE-PERF-006`；分批请求（并发上限）与让出主线程（单任务切片）解决不同问题，不能根据其中一个推断另一个已解决。

#### 原因与典型错误后果

每项都在 `map` 中发起下载，传给 `allSettled` 前已经同时占用资源，连接、内存与服务端配额的峰值在启动瞬间就已形成，后续分组等待降不下来。

#### 正例

```js
// 简单分组。调用方按 id 呈现成功项和错误，慢项会拖住同组。
export async function previews(ids, limit, load) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('limit');
  const queue = [...ids];
  const results = [];
  for (let i = 0; i < queue.length; i += limit) {
    const batch = queue.slice(i, i + limit);
    const outcomes = await Promise.allSettled(batch.map(async (id) => load(id)));
    outcomes.forEach((outcome, j) => results.push({ id: batch[j], outcome }));
  }
  return results;
}
```

#### 反例

```js
export async function previews(ids, load) {
  const pending = ids.map((id) => load(id)); // 已全部启动
  for (const task of pending) {
    await task; // 前项失败后其他拒绝还可能无人处理
  }
}
```

#### 例外与检查边界

少量独立请求可直接并发。分组中若存在慢任务，可用固定数量的消费者按完成顺序领取下一项。

给出五项、上限二，先暂停首批任务，确认仅两项启动。拒绝一项并完成另一项，再检查后续批次与五项结果。

本仓未自动采集业务峰值，需用可控任务验证。

#### 依据与边界

- STANDARD · Ecma International — ECMA-262 17th edition (27.2.4.1 Promise.all & 27.2.4.2 Promise.allSettled)（2026-12-27）。Promise.allSettled 汇集各项状态。 并发上限取决于任务何时启动。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。按服务容量与实测资源开销限制同时启动数、保存待执行函数或输入轮到再调用，为凌霄版工程约定；让出主线程见 FE-PERF-006。 并发上限的具体数值取决于服务容量与任务开销，须实测选取。

#### 人工评审要点

- 给出五项、上限二，先暂停首批任务，确认仅两项启动。拒绝一项并完成另一项，再检查后续批次与五项结果。

---

<a id="fe-js-005"></a>

### FE-JS-005【强制】按约定精度处理金额，守住安全整数边界

- **English**: Respect monetary precision and safe integer limits
- **Summary**: Agree on scale and rounding before computation. Check both inputs and results and preserve large identifiers as strings.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：交易明细、金额合计、大整数编号以及前后端精度协商
- **验证与门禁**：静态检查 + 人工评审（ESLint `no-loss-of-precision`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-API-001`、`FE-TS-002`、`FE-GEN-002`

#### 正文规定

先确定币种、最小计量单位、舍入方式和阶段。使用整数最小单位时，输入、中间值和结果均须在安全范围内。涉及税率、分摊或超范围金额时，按协议使用精确十进制实现或服务端计算。显示舍入后的文本不得回流计价。

不参与运算的长编号从传输开始就用字符串。禁止先转成 `Number` 再试图用字符串或 `BigInt` 找回精度。

#### 原因与典型错误后果

二进制浮点不能精确表示许多十进制小数。`0.1 + 0.2 === 0.3` 得到假，展示成两位小数也不会修复原始计算。两个不同订单号若在解析时合并成同一个数，选择记录都可能出错。

#### 正例

```js
// 同一币种，接口已将每笔单价表示为整数分。
export function lineTotalCents(priceCents, quantity) {
  if (
    !Number.isSafeInteger(priceCents) ||
    priceCents < 0 ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1
  ) {
    throw new RangeError('invalid line');
  }
  const total = priceCents * quantity;
  if (!Number.isSafeInteger(total)) throw new RangeError('total out of range');
  return total;
}
```

#### 反例

```js
export function toLine(orderId, yuan) {
  return { id: Number(orderId), cents: Math.trunc(yuan * 100) };
}
// '9007199254740993' 与前一编号混同，0.29 元可能只剩 28 分。
```

#### 例外与检查边界

近似值可用于纯展示的趋势图。估算值应有明确标识，结算、校验与提交仍以约定精度的权威结果为准。

检查 29 分乘 3 得到 87 分，最大安全整数乘 2 被拒绝。让相邻大编号往返一次，确认字符串逐位一致。

`no-loss-of-precision` 静态拦截转换为 JavaScript `Number` 时会丢失精度的数字字面量，不会把所有超过 `Number.MAX_SAFE_INTEGER` 的字面量一概判为有损；正反例夹具在 `fixtures/lint/`。本仓未验证任何支付实现，示例仅覆盖同币种整数乘法，金额策略仍靠评审。

#### 依据与边界

- STANDARD · ECMA-262 — Number precision（2026-12-27）。Number 安全整数的绝对值不超过 2 的 53 次方减一。 只能判定当前 Number，无法恢复解析前已丢失的位数。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。按单位、精度和舍入契约处理金额，最终金额由权威业务端确认。 币种精度与舍入阶段由具体业务确定。

#### 人工评审要点

- 检查 29 分乘 3 得到 87 分，最大安全整数乘 2 被拒绝。让相邻大编号往返一次，确认字符串逐位一致。

---

<a id="fe-js-006"></a>

### FE-JS-006【强制】区分日历日期、时间点和带时区的业务时间

- **English**: Keep dates, instants and zoned schedules distinct
- **Summary**: Preserve date-only values without a zone shift. Exchange instants with an offset or explicit epoch unit and use the business time zone for display.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：生日、预约、跨时区订单和按日筛选
- **验证与门禁**：静态检查 + 人工评审（ESLint `no-restricted-syntax`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-API-001`、`FE-SSR-001`、`FE-SSR-008`、`FE-GEN-002`

#### 正文规定

生日等日历日期按约定的日历字段传递，不得无故转成午夜时间点。成交瞬间传带 `Z` 或明确偏移的时间，使用时间戳时写明秒或毫秒。按门店日期查询，明确门店时区，起止用半开区间 [当日零点, 次日零点)（按门店时区算），夏令时切换日自然是 23 或 25 小时，别拿固定 24 小时去推。

未来预约若按当地钟表时间履约，需同时保留当地日期时间和约定时区。对夏令时切换时跳过或重复的时刻，按业务规则拒绝或让用户确认。不要用固定 24 小时推算每个本地自然日。

#### 原因与典型错误后果

同一个 `2026-01-01` 被解析为 UTC 零点后，在洛杉矶显示成上一年。服务器和客户端若分别取本机默认时区，同一笔记录还会落入不同的日期分组。

#### 正例

```js
// 日历日期先校验再绑定：格式与真实日历日都合法才接受
export function parseCalendarDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new TypeError('日期须为 YYYY-MM-DD');
  const [y, m, d] = text.split('-').map(Number);
  // 不用 Date.UTC(y, ...)：年份 0-99 会被映射到 1900-1999
  const probe = new Date(0);
  probe.setUTCFullYear(y, m - 1, d);
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('不是真实日历日');
  }
  return text;
}
export const birthday = parseCalendarDate('2026-01-01'); // 校验后直接绑定到日期控件

// 带时区未来预约：保留当地钟表时间 + 约定时区，不预先折算成固定偏移瞬间
export const appointment = {
  localDateTime: '2026-03-08T03:30:00', // 夏令时跳变后的合法时刻
  timeZone: 'America/New_York'
};
// 履约前校验：不存在的时刻（如同日 02:30，02:00→03:00 跳过）须拒绝或请用户
// 改期；重复时刻（秋季回拨）须让用户选定偏移，不得静默按某一偏移折算。
// validateZonedTime 由时区库/服务端注入，返回 'exists' / 'nonexistent' / 'ambiguous'。
export function assertAppointmentTime(candidate, validateZonedTime) {
  if (validateZonedTime(candidate) !== 'exists') {
    throw new RangeError('当地时刻不存在或重复，须用户确认');
  }
  return candidate;
}
const localDay = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  dateStyle: 'long'
});
export const bookedDay = localDay.format(new Date('2025-12-31T16:30:00Z'));
```

#### 反例

```js
export const birthday = new Date('2026-01-01').toLocaleDateString('en-US', {
  timeZone: 'America/Los_Angeles'
}); // 12/31/2025
export const bookedAt = Date.parse('2026-01-01T00:30:00'); // 依赖运行机器
```

#### 例外与检查边界

产品要求按设备当地时间显示时可以使用默认时区。要标明显示语义，避免将显示文本重新解析为查询条件。

让客户端时区分别为 UTC 和洛杉矶，生日始终为 1 月 1 日，示例的上海业务日也应是 2026 年 1 月 1 日。

选择器静态拦截 `new Date(日期-only 字符串)`，正反例夹具在 `fixtures/lint/`。本仓未跨时区运行实际预约流程，需要控制运行环境与业务时区分别核对。

#### 依据与边界

- STANDARD · ECMA-262 — Date Time String Format（2026-12-27）。标准格式未带偏移时，纯日期按 UTC 解析，带时间的形式按本地时间解析。 该规则不保证非标准输入一致。
- STANDARD · ECMA-402 13th edition — Intl.DateTimeFormat（2026-12-27）。Intl.DateTimeFormat 默认使用宿主时区，timeZone 可显式指定。 格式化无法决定业务日归属。登记为 ECMA-402 13th edition（ECMAScript 2026）正式版，本条只用既有的 timeZone 选项语义。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。日历日期、时间点、带时区预约三分与半开区间查询口径为凌霄版工程约定。 业务日归属与夏令时跳过/重复时刻的处置由业务规则决定，标准不替业务拍板。

#### 人工评审要点

- 让客户端时区分别为 UTC 和洛杉矶，生日始终为 1 月 1 日，示例的上海业务日也应是 2026 年 1 月 1 日。

---

<a id="fe-js-007"></a>

### FE-JS-007【推荐】由使用方启动和释放模块资源

- **English**: Give module resources an explicit owner
- **Summary**: Keep reusable module imports safe in every supported host. Allocate per-instance subscriptions on demand and provide a matching disposer.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：共用 ES 模块、页面订阅、测试与服务端导入
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-PERF-003`、`FE-SSR-001`、`FE-SSR-008`、`FE-GEN-003`

#### 正文规定

共享模块尽量只在顶层声明类型、常量和函数。依赖 DOM、会话或页面实例的资源，由使用方在该环境就绪时启动，并保存对应释放函数。一次初始化涉及多项资源时，后一步失败也要释放已取得的部分。

检查静态导入整条依赖链。只在调用函数前判断浏览器环境，挡不住被导入模块在求值时访问 `window`。

#### 原因与典型错误后果

页面尚未挂载，测试仅导入工具就注册了全局监听。路由切换后旧回调持有失效对象。反过来，重进页面也不能指望同一个模块每次重新求值来恢复已释放的监听。

#### 正例

```js
// host 限定为 window 类对象（具备 innerWidth 与 resize 事件）；
// 元素尺寸监听应改用 ResizeObserver，不得把元素当 host 传入。
export function watchViewport(host, update) {
  const controller = new AbortController();
  host.addEventListener('resize', () => update(host.innerWidth), {
    signal: controller.signal
  });
  return () => controller.abort();
}

// 多资源初始化：后一步失败时逆序释放已取得的部分，不留半初始化状态。
// 释放函数幂等：重复调用只释放一次；某个 dispose 抛错不跳过其余释放。
export function startSessionResources(openSocket, startTimer) {
  const disposers = [];
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    const errors = [];
    for (const dispose of [...disposers].reverse()) {
      try {
        dispose();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) throw new AggregateError(errors, '释放资源失败');
  };
  try {
    disposers.push(openSocket());
    disposers.push(startTimer());
  } catch (error) {
    try {
      release();
    } catch (releaseError) {
      console.error('回滚释放失败', releaseError); // 占位：换成受控上报，别盖住原始 error
    }
    throw error;
  }
  return release;
}
```

#### 反例

```js
export let width = window.innerWidth;
window.addEventListener('resize', () => {
  width = window.innerWidth;
});
```

#### 例外与检查边界

应用入口可以承担明确的全局初始化。例如必须在其他模块前加载的环境补丁，需标明宿主、导入顺序和重复加载策略。

无 window 的环境导入正例不应失败。启动两次，释放一份，再触发 resize，仅剩另一份响应。全部释放后不再响应。

本仓没有自动检测任意导入链副作用的工具，需在目标宿主核验。

#### 依据与边界

- STANDARD · ECMA-262 — Module evaluation（2026-12-27）。模块记录在求值时执行模块体，后续求值复用记录的状态。 与组件挂载次数没有一一对应关系。
- STANDARD · WHATWG DOM Living Standard — AbortSignal（2026-12-27）。传入 signal 的事件监听可随对应信号中止而移除。 不会自动释放与信号无关的其他资源。登记锚点落在 add-an-event-listener：信号已中止则不注册，中止时经 abort steps 移除监听器。

#### 人工评审要点

- 无 window 的环境导入正例不应失败。启动两次，释放一份，再触发 resize，仅剩另一份响应。全部释放后不再响应。

---

<a id="fe-js-008"></a>

### FE-JS-008【强制】默认使用严格相等，判空只对普通业务值用 == null

- **English**: Use strict equality by default; reserve == null for ordinary business values
- **Summary**: Use strict equality by default. Ordinary nullish checks exclude document.all from their domain. ESLint smart exemptions do not guarantee coercion-free comparisons.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / build / ssr / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：常规相等性比较与空值判定
- **验证与门禁**：静态检查 + 浏览器测试 + 单元测试 + 人工评审（ESLint `eqeqeq`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-JS-002`、`FE-JS-009`、`FE-TS-001`、`FE-GEN-001`

#### 正文规定

1. **默认使用严格相等（`===` / `!==`），杜绝隐式类型转换比较**：
   - 常规值比较必须使用 `===` 与 `!==`，禁止依赖 `==` / `!=` 触发字符串、布尔与数字之间的隐式类型转换；
   - **普通业务值判空**。排除带 `[[IsHTMLDDA]]` 内部槽的对象后，`value == null` 等价于 `value === null || value === undefined`。判非空的 `value != null` 等价于 `value !== null && value !== undefined`。对可能包含浏览器 `document.all` 的输入，必须使用严格双判。
   - **工具边界**。ESLint 的 `eqeqeq: ['error', 'smart']` 放行与 `null` 字面量比较、`typeof` 比较和两个同类型字面量比较。手册仍要求后两类使用严格比较。数值输入下，`typeof value == new String('number')` 可通过该规则且结果为真，改为 `===` 却为假。

#### 原因与典型错误后果

**宽松相等的隐式转换陷阱**：依据 ECMA-262 宽松相等算法，`'' == 0`、`0 == false`、`'0' == false`、`[] == false`、`' \t\n ' == 0` 全部求值为 `true`，而 `null == 0` 却为 `false`。一旦后端字段或表单字符串发生类型变化，`==` 往往把错误分支判定为命中，引发静默逻辑错误。`0`、`false`、`""` 都不宽松等于 `null`。浏览器中的 `document.all` 是例外，它与 `null`、`undefined` 分别宽松相等，严格比较却都不相等。

#### 正例

```js
export function classifyPanelIds(panelIds) {
  // eqeqeq smart 允许显式判空 value == null；常规比较一律使用 === / !==
  if (panelIds == null || panelIds.length === 0) {
    return 'empty';
  }
  if (typeof panelIds === 'string') {
    throw new TypeError('panelIds 须为编号数组，传字符串会被逐字拆开');
  }
  return panelIds.length === 1 ? 'single' : 'multiple';
}
```

#### 反例

```js
export function classifyPanelIdsUnsafe(panelIds, statusCode) {
  // 违规：宽松比较引发隐式类型转换（如 '' == 0、'0' == false）
  if (statusCode == 0 || panelIds.length == false) {
    return 'empty';
  }
  return 'ready';
}
```

#### 例外与检查边界

- 对任意宿主对象要求精确判空时，不能用 `typeof value === "undefined"` 替代严格双判，浏览器中 `typeof document.all` 也返回 `"undefined"`。
- 比较 `NaN`（`NaN === NaN` 为 `false`）或需要区分 `+0` 与 `-0` 时，应采用 `Number.isNaN(value)` 或 `Object.is(a, b)`。

- **静态检查（`static`，`partial`）**：本仓已在 `eslint.config.mjs` 启用 `eqeqeq: ['error', 'smart']`，并在 `fixtures/lint/` 登记正反例夹具、`scripts/verify-fixtures.mjs` 生产配置探针及 `tests/unit/doc-examples.test.ts` 生产配置实测（精确验证 `x == null`、`typeof` 比较、同类型字面量比较均被 `smart` 放行，而普通变量宽松比较由目标键 `eqeqeq` 精确拦截）。
- **人工评审边界（`manual`）**：静态规则不会拦截 `typeof x == 'string'` 或同类型字面量 `==`，也查不出判空值域是否含 `document.all`，须评审兜底；Chromium 回归覆盖 `document.all` 与装箱字符串的实际求值。

#### 依据与边界

- TOOL · ESLint — eqeqeq（2026-12-27）。ESLint 10.17.0 的 eqeqeq smart 选项放行 null 字面量、typeof 和两个同类型字面量的比较。这些是语法豁免。 eqeqeq: ["error", "smart"] 属于静态操作符检查且放行范围包含 typeof 与同类型字面量（不仅限于 x == null），同时无法检查判空输入的值域是否含带 [[IsHTMLDDA]] 的宿主对象。
- STANDARD · Ecma International — ECMA-262 17th edition (7.2.13 IsLooselyEqual & 7.2.14 IsStrictlyEqual)（2026-12-27）。ECMA-262（第 17 版，ECMAScript 2026）7.2.13 IsLooselyEqual 与 7.2.14 IsStrictlyEqual 精确定义了宽松相等的跨类型强制转换（及 null/undefined 彼此对称相等）与严格相等无类型转换的求值规则。 宽松相等 == 在语言语法上合法；默认禁止触发隐式类型转换的比较属于工程可靠性规约。
- STANDARD · ECMA-262 — Web browser compatibility（2026-12-27）。ECMA-262 附录 B.3.6 说明宿主对象的 [[IsHTMLDDA]] 内部槽影响宽松相等与 typeof 等操作。 浏览器必须支持这一历史行为，不能推广为所有宿主中普通对象的规则。
- STANDARD · WHATWG HTML — HTMLAllCollection（2026-12-27）。HTML 标准赋予 HTMLAllCollection 对象 [[IsHTMLDDA]] 内部槽，document.all 是具体例子。 这一兼容特例不改变普通业务数据中数字零、布尔假和空字符串的判空结果。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将“工程风格默认 === / !==（仅建议在双判 null/undefined 时使用 x == null）”确立为 JavaScript 运行时强制基线。 x == null 只对不含 HTMLAllCollection 的普通业务值成立；值域含宿主对象时必须严格双判。

#### 人工评审要点

- 检查判空输入是否可能包含 document.all，其余比较包括 typeof 均优先使用严格比较

---

<a id="fe-js-009"></a>

### FE-JS-009【强制】按业务语义选择 Promise 并发组合并显式处理每项拒绝

- **English**: Choose Promise concurrency combinators by business semantics and handle every rejection explicitly
- **Summary**: Handle concurrent Promise failures explicitly: Promise.all when every result is required, Promise.allSettled with every rejected entry inspected when partial success is acceptable. Never pass an async executor to new Promise.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / build / ssr / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：多异步请求并发聚合、部分容错与异常传播
- **验证与门禁**：静态检查 + 单元测试 + 人工评审（ESLint `no-async-promise-executor`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-JS-002`、`FE-JS-008`、`FE-ASYNC-001`、`FE-JS-004`、`FE-TS-001`

#### 正文规定

1. **按业务语义显式选择 `Promise` 并发组合并正确处理拒绝**：
   - 当多个独立异步任务**全部成功才构成有效结果**时，使用 `Promise.all`，并注意单项失败后 `Promise.all` 会立即拒绝，若其余在途请求不应继续消耗资源或产生副作用，应通过共享 `AbortController` 主动取消；
   - 当多个独立异步任务**允许部分成功、部分降级**时，使用 `Promise.allSettled`，并且**必须显式检查每一项的 `status === 'rejected'` 分支**（记录原因、上报指标或向界面输出可感知的局部降级信息）；
   - 启动与挂载拒绝处理须在同一 tick：别先启动一批 Promise、隔一段时间再攒起来等。正例那样同 tick 建好 tasks 数组并立刻交给组合器没问题。启动函数同步抛错须转为拒绝（如用 `async` 回调包裹），避免拒绝无人处理。
   - **禁止 `new Promise(async (resolve, reject) => { ... })`**：`async` executor 里抛的错没人接，外层这个 Promise 还可能永远不 settle。需要异步逻辑就直接写 `async` 函数返回它；真要用 executor，就写普通函数，并把内部 Promise 的拒绝接到 `reject` 上。

**按失败后还需要的结果选组合方式。** 订单和汇率缺一不可时可用 `Promise.all`，任一拒绝后不展示总价。独立的库存和评论可用 `allSettled` 分别显示成功与失败。把两笔写入放进 `all` 无法获得事务性，第一笔失败后第二笔仍可能完成。

#### 原因与典型错误后果

- 对互相独立的页面多区块数据加载误用 `Promise.all` 时，一个非核心推荐卡片超时会拖垮整个页面主内容渲染；
- 对 `Promise.allSettled` 只用 `.filter((r) => r.status === 'fulfilled')` 丢弃 `rejected` 条目，会导致接口认证失效、契约变更或服务端 `500` 长期处于“无报错空白列表”状态，线上故障无法及时察觉与定位（静默吞错本身另见 `FE-JS-002`）。

#### 正例

```js
export async function loadDashboardPanels(fetchPanel, panelIds, onPartialFailure) {
  // 使用独立编号快照。async 回调也会把任务创建阶段的同步抛错转为拒绝。
  const ids = [...panelIds];
  const tasks = ids.map(async (panelId) => {
    if (typeof panelId !== 'string' || panelId.trim() === '') {
      throw new TypeError('panelId 必须为非空字符串');
    }
    return fetchPanel(panelId);
  });

  // 允许部分区块降级时选用 Promise.allSettled，并显式处理每个 rejected 分支
  const settled = await Promise.allSettled(tasks);
  const loadedPanels = [];
  const failures = [];

  for (let index = 0; index < settled.length; index += 1) {
    const outcome = settled[index];
    if (outcome.status === 'fulfilled') {
      loadedPanels.push(outcome.value);
    } else {
      failures.push({ panelId: ids[index], reason: outcome.reason });
    }
  }

  if (failures.length > 0) {
    // 约定 onPartialFailure 不抛错：上报逻辑自己兜底，
    // 别让回调抛错把已成功加载的面板一起丢掉
    onPartialFailure(failures);
  }

  return loadedPanels;
}

// 全部成功才有效时用 Promise.all，任一失败经共享 AbortController 取消其余在途请求
export async function loadOrderTotal(fetchPart, partIds) {
  const controller = new AbortController();
  try {
    const parts = await Promise.all(
      partIds.map(async (id) => fetchPart(id, { signal: controller.signal }))
    );
    return parts.reduce((sum, part) => sum + part.amountCents, 0);
  } catch (error) {
    controller.abort(); // 取消其余在途请求，避免继续消耗资源或产生副作用
    throw error;
  }
}
```

#### 反例

```js
export async function loadDashboardPanelsUnsafe(fetchPanel, panelIds) {
  // 违规：只过滤 fulfilled，rejected 条目被静默丢弃，故障信号完全丢失
  const settled = await Promise.allSettled(panelIds.map((id) => fetchPanel(id)));
  return settled.filter((r) => r.status === 'fulfilled').map((r) => r.value);
}
```

#### 例外与检查边界

- 主流程之外的非关键旁路任务（如可选统计上报或次要角标加载）可在 `Promise.allSettled` 中容忍局部失败，但必须显式记录受控错误日志或展示降级状态，不得无声丢弃。
- 并发上限（同时启动多少项）是另一件事，见 `FE-JS-004`；组合选型对了不代表启动峰值受控。

让一项在创建任务时同步抛错，另一项延迟成功。再用异步拒绝重做一次。检查错误提示、可用分区和迟到的副作用。重新提交前先查已完成项，防止部分成功变成重复写入。

- **行为与人工评审边界（`unit` / `manual`，`partial`）**：静态规则无法判断 `Promise.all` 与 `Promise.allSettled` 是否匹配业务语义，也查不出 `rejected` 条目被过滤丢弃，必须通过异步失败分支单元测试（全部成功、单项失败、全部失败）与代码评审持续校验。

#### 依据与边界

- STANDARD · Ecma International — ECMA-262 17th edition (27.2.4.1 Promise.all & 27.2.4.2 Promise.allSettled)（2026-12-27）。ECMA-262（第 17 版，ECMAScript 2026）27.2.4.1 Promise.all 与 27.2.4.2 Promise.allSettled 精确定义了快速失败并发组合与全量收集 settled 结果的标准语义。 Promise.all 遇单项拒绝时并不会自动取消仍在飞行中的其他异步任务，忽略 Promise.allSettled 的 rejected 条目在语法上亦不报错；显式处理拒绝属于工程规约。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将“并发 Promise 组合按业务语义选型并显式处理拒绝”确立为 JavaScript 运行时强制基线。 允许对非关键辅助任务在 Promise.allSettled 中执行降级容错，但前提是显式检查并记录 rejected 分支，不得无声丢弃失败信息。

#### 人工评审要点

- 核对并发任务选用 Promise.all（全部成功才采用结果，不能回滚）还是 Promise.allSettled（部分成功容错语义）是否与业务需求一致，且 Promise.all 失败时已评估是否需取消其余未完成请求
- 核对 Promise.allSettled 消费端是否遍历并处理了 status === "rejected" 的条目（上报、告警或界面降级提示），未只过滤 fulfilled 而静默丢弃错误

---

## 第 05 章 TypeScript 类型系统与工程实践

<a id="fe-ts-001"></a>

### FE-TS-001【强制】明确处理 Promise 的执行结果和拒绝

- **English**: Explicitly handle Promise resolutions and rejections with type-aware linting
- **Summary**: Handle every Promise via await, return, or explicit error handling rather than leaving floating Promises or discarding them with void, enforced with @typescript-eslint/no-floating-promises (ignoreVoid: false).
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / build / ssr / client-runtime / test；语言：typescript（TypeScript 6.0 (strict)）；场景：异步函数调用与事件回调中的 Promise 调度；后台刷新、状态更新与数据加载调用链
- **验证与门禁**：静态检查 + 类型检查 + 人工评审（typescript-eslint `@typescript-eslint/no-floating-promises`、typescript-eslint `@typescript-eslint/no-misused-promises`、typescript-eslint `@typescript-eslint/await-thenable`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-JS-001`、`FE-API-001`、`FE-ASYNC-001`、`FE-JS-002`、`FE-JS-009`

#### 正文规定

1. 在 TypeScript 代码中调用返回 `Promise` 的函数或表达式时，**必须明确处理其执行结果与拒绝路径**，包括以下合法方式之一：
   - 在 `async` 函数中使用 `await` 等待并在适当边界捕获异常；
   - 将该 `Promise` `return` 给上层调用者，由上层负责统一处理；
   - 在同步回调边界（如 DOM 事件监听器）显式挂载 `.catch(onRejected)` 处理拒绝。`.then(onFulfilled, onRejected)` 的第二个参数只处理上游拒绝，不能接住同一次调用中 `onFulfilled` 抛出的错误。还需处理返回的新 Promise；
   - 链式形态 `.then(onFulfilled).catch(onRejected)`，由链尾的 `.catch` 接住上游与 `onFulfilled` 两处拒绝（`onRejected` 自身抛错产生的下游拒绝仍须再处理）；
   - 先用 `Promise.all([...])` / `Promise.allSettled([...])` 组合，再对组合结果按上面任一方式处理。
2. **禁止裸调用返回 `Promise` 的函数而不处理其结果**，也**禁止仅使用 `void someAsyncTask()` 丢弃 Promise**。
3. 本仓受检 TypeScript 项目的 ESLint 配置必须接入真实的 TypeScript 类型信息，并将 `@typescript-eslint/no-floating-promises` 的 `ignoreVoid` 与 `ignoreIIFE` 选项均显式设为 `false`（异步 IIFE 同样须处理拒绝，不得靠 IIFE 形态绕过）。

#### 原因与典型错误后果

当一个 `Promise` 既没有 `await`、没有 `return`，也没有挂载拒绝处理器时，若其异步操作失败，可能成为宿主报告的未处理拒绝。

许多团队习惯沿用 `typescript-eslint` 默认的 `ignoreVoid: true`，用 `void loadRuleDetail(id)` 消除告警。然而 `void` 运算符只是在语法层面求值并丢弃表达式结果，**完全不会附加任何拒绝处理逻辑**。一旦请求失败或解析报错，该拒绝仍然会逃逸为未处理异常，且界面可能永远卡在加载态或保持陈旧错误状态。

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
  onError: (reason: unknown) => void,
  reportUnexpectedFailure: (reason: unknown) => void
): void {
  // async 封装统一接住 loadDetail 同步抛错与异步拒绝；
  // onError 若抛错，会交给保证不再抛错的受控上报器。
  const run = async (): Promise<void> => {
    try {
      await loadDetail(id);
    } catch (error) {
      onError(error);
    }
  };
  run().catch(reportUnexpectedFailure);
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
- 未接入类型服务的 JavaScript 文件无法运行 `@typescript-eslint/no-floating-promises`，需结合运行期 `unhandledrejection` 监控与代码评审把关。

分别让请求拒绝、成功回调抛错、错误上报失败。检查哪些错误进入恢复界面，哪一段还会产生新的拒绝。仅通过 `ignoreVoid: false` 不能证明整条链安全。

- **类型感知静态检查（`static` + `type`）**：`eslint.config.mjs` 分别为应用源码（`tsconfig.app.json`）、测试与配置（`tsconfig.node.json`）及校验夹具（`tsconfig.fixtures.json`）提供真实 TS 类型信息，启用 `@typescript-eslint/no-floating-promises: ['error', { ignoreVoid: false, ignoreIIFE: false }]`，并同开 `no-misused-promises`（默认配置，查把 Promise 交给 void 上下文）与 `await-thenable`（查 await 非 thenable）。`scripts/verify-fixtures.mjs` 通过 `calculateConfigForFile` 与诊断校验双重确认规则真实生效。
- **覆盖边界（`manual`）**：checker 覆盖小于本条条款，以下两类 lint 放行、须人工核查：① `.then(a, b)` / `.catch(h)` 即被视为已处理，处理器自身抛错产生的下游拒绝 lint 不拦；② react-tsx 与 vue-sfc 两个 ESLint 块无类型信息 project、三键均未启用，React/Vue 样板里的悬空 Promise 不被本条 checker 覆盖。此外静态检查无法判断 `.catch(...)` 内部是否真正向用户反馈错误或恢复状态（例如空回调 `.catch(() => {})` 或仅含注释的 catch 虽能通过 lint 却会静默吞掉未预期渲染或运行期故障），必须由行为测试与人工评审兜底。

#### 依据与边界

- TOOL · typescript-eslint — no-floating-promises（2026-12-27）。typescript-eslint 8.76.0 的类型感知规则 @typescript-eslint/no-floating-promises 可识别未 await、未 return 且未附带拒绝处理的 Promise 表达式；本手册显式配置 ignoreVoid: false。 工具默认配置将 ignoreVoid 设为 true，本手册基于工程可靠性主动收紧为 false；该规则仅保证语法与类型层面对 Promise 进行了挂载处理，不能证明业务异常恢复逻辑正确或完整。
- STANDARD · Ecma International — ECMA-262 17th edition (27.2.4.1 Promise.all & 27.2.4.2 Promise.allSettled)（2026-12-27）。Promise.prototype.then 注册的两个处理器分别接收上游的兑现与拒绝，处理器抛错使下游 Promise 拒绝；Promise.all / Promise.allSettled 把多个 Promise 组合为一个待处理结果。 这是链式处理的运行语义，类型感知规则只能覆盖部分调用形态。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。单纯使用 void promise() 可能让部分 lint 配置放行，不会阻止运行期触发 unhandledrejection，因此本手册在 TypeScript 工程中禁止用裸 void 丢弃 Promise。 适用于开启类型感知检查的 TypeScript 源码；纯 JavaScript 文件无法获得同等类型推导覆盖。

#### 人工评审要点

- 核对 .catch(() => {}) 是否为空吞错，确认拒绝分支具备明确状态回滚、用户反馈或受控日志记录
- 核对 DOM 事件监听器（非 async 签名）调用异步流程时，是否在边界统一 catch 并更新界面错误状态
- 确认所有需受检的 TypeScript 文件确实纳入对应 tsconfig 项目，而非落入无类型信息的回退解析
- 核查 lint 放行形态：.then(a, b) / .catch(h) 的处理器自身抛错、async DOM 事件监听器、React/Vue 样板中的悬空 Promise，确认下游拒绝有人接

---

<a id="fe-ts-002"></a>

### FE-TS-002【强制】未知数据使用 unknown 与可辨识联合收窄，禁止显式 any 逃逸检查

- **English**: Narrow unknown external data with discriminated unions and disallow explicit any escape hatches
- **Summary**: Type untrusted external or dynamic payloads as unknown, model mutually exclusive domain states with discriminated unions and exhaustive narrowing, and forbid explicit any annotations in application code.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / build / ssr / client-runtime / test；语言：typescript（TypeScript 6.0 (strict)）；场景：外部 JSON 响应、URL 查询串、postMessage 与 catch 异常载荷解析；异步请求状态机、错误枚举与多形态业务事件建模
- **验证与门禁**：静态检查 + 类型检查 + 单元测试 + 人工评审（typescript-eslint `@typescript-eslint/no-explicit-any`、ESLint `no-restricted-syntax`、typescript-eslint `@typescript-eslint/ban-ts-comment`、typescript-eslint `@typescript-eslint/switch-exhaustiveness-check`、typescript-eslint `@typescript-eslint/no-unsafe-assignment`、typescript-eslint `@typescript-eslint/no-unsafe-call`、typescript-eslint `@typescript-eslint/no-unsafe-member-access`、typescript-eslint `@typescript-eslint/no-unsafe-argument`、typescript-eslint `@typescript-eslint/no-unsafe-return`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-TS-001`、`FE-API-001`、`FE-TS-003`、`FE-TS-005`

#### 正文规定

1. **未知或不可信输入必须标注为 `unknown` 并经运行期收窄后再消费**：
   - 缺少可信结构的载荷（包括 `JSON.parse()` 结果、`fetch` 返回的未验证 JSON、`window.postMessage` 消息、第三方动态回调参数与捕获的未知异常）必须以 `unknown` 承接。已知为 `string | null` 的存储原文可保留精确类型，解析后仍须验证；
   - 在读取属性或调用方法前，必须通过 `typeof`、`Array.isArray`、`instanceof`、`in`、受测试覆盖的类型谓词（`value is T`）或结构化解析器将其安全收窄为具体领域类型（与 `FE-API-001` 保持一致）。
2. **禁止在业务代码中使用显式 `any` 或无校验断言逃逸类型检查**：
   - 禁止在参数、变量、返回值、泛型实参（如 `Promise<any>`、`Record<string, any>`、`any[]`）中书写显式 `any`；
   - 禁止用“把 `: any` 机械替换成 `as TargetType` 或 `as unknown as TargetType`”的方式糊弄静态检查，因为依据 TypeScript Everyday Types，类型断言在编译后完全擦除，不产生任何运行期防护。
3. **使用可辨识联合（Discriminated Unions）与 `never` 穷尽性检查建模互斥状态**：
   - 对异步加载态（`idle` / `loading` / `ready` / `error`）、错误分类或事件消息分发，应使用带字面量判别键（如 `kind` 或 `status`）的联合类型替代多个彼此独立的布尔标志位，并在 `switch` 默认分支使用 `never` 辅助函数保证新增分支在编译期即被发现。

**把形状检查和业务判断分开。** 网络返回 `{ kind: "ready", rows: [null] }` 时，识别 `kind`、验证 `Array.isArray(rows)` 仍不够。逐项检查对象非空、必填字段与数值范围，区分合法空数组和无法解析的响应。

#### 原因与典型错误后果

- **`any` 的传染性失明**：与安全顶层类型 `unknown` 不同，`any` 会同时关闭入参与出参的双向类型检查，并沿着函数返回值和解构赋值默默传染至下游模块，使本可在编译期暴露的字段更名、空引用与参数错序沦为线上 `TypeError: Cannot read properties of undefined`。
- **脆弱的多布尔状态包**：若用 `{ isLoading: boolean; error?: string; data?: Rule }` 建模状态，类型系统允许同时出现 `isLoading: true`、`error: '超时'` 与 `data: oldRule` 的矛盾组合，渲染层只能靠层层防御性 `if` 猜状态；改用可辨识联合后，非法状态在类型层面即不可构造。
- **伪安全类型断言**：将 `const data: any = JSON.parse(raw)` 仅改为 `const data = JSON.parse(raw) as UserProfile` 虽能逃过 `no-explicit-any`，但外部缺失字段时依旧会在运行期崩溃。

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
    payload.ruleId.trim().length > 0 &&
    typeof payload.version === 'number' &&
    Number.isInteger(payload.version) &&
    payload.version >= 1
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

function assertNever(_unexpected: never): never {
  throw new Error('未处理的同步消息分支');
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

- 极少数底层类型工具或无类型第三方库声明适配层若因函数参数逆变或条件类型推导限制确实无法用 `unknown` 表达，可在独立隔离的适配模块中局部豁免，并附带解释注释，但对外导出类型严禁暴露 `any`。checker 是覆盖全部 TS 源码的 `no-explicit-any: 'error'`，豁免处须带理由写 `eslint-disable-next-line @typescript-eslint/no-explicit-any -- <原因与退出条件>` 登记，不得整文件关闭。
- 纯 JavaScript 文件不具备 TypeScript 静态类型检查，应通过运行期防御性校验（`FE-API-001`、`FE-JS-008`）与单元测试兜底。

先给 `SyncMessage` 增加第三个变体，漏写分支时应在 `assertNever(message)` 处报类型错误。再从网络输入加入未知标签、缺字段、数组中的坏项及合法的零值。前几项应进入协议错误分支并保留诊断位置，最后一项正常显示。类型谓词声明本身无法证明函数体正确。

- **静态检查（`static`）**：本仓在 `eslint.config.mjs` 显式启用 `@typescript-eslint/no-explicit-any: 'error'`（含 `as any`）、双重断言选择器（只开应用源码）、`ban-ts-comment`、`switch-exhaustiveness-check`（只开应用源码）与 `no-unsafe-*` 五键 `warn`（只开应用源码），并通过 `fixtures/lint/` 正反例夹具及 `scripts/verify-fixtures.mjs` 生产路径核对持续验证。
- **类型检查（`type`）**：本仓 `tsconfig.app.json`、`tsconfig.node.json` 与 `tsconfig.fixtures.json` 均启用 `strict: true`（包含 `noImplicitAny` 与 `useUnknownInCatchVariables`），编译期阻止隐式 `any` 及未收窄的 `unknown` 属性访问。
- **单元测试（`unit`）**：`tests/unit/contracts.test.ts` 对外部 `unknown` 载荷的运行期收窄解析器进行正向与畸形边界输入测试，证明运行期类型守卫真实有效。
- **人工评审边界（`manual`）**：自定义类型谓词 `value is T` 内部逻辑的严密性、可辨识联合的状态建模质量与 `no-unsafe-*` warn 命中是否真缺陷，仍须由单元测试与人工评审持续把关。

#### 依据与边界

- TOOL · typescript-eslint — no-explicit-any（2026-12-27）。typescript-eslint 8.76.0 的 @typescript-eslint/no-explicit-any 规则用于拦截源码中直接书写显式 any 类型注解，促使开发者在未知输入边界改用 unknown、具体联合类型或受约束泛型。 该规则仅拦截显式书写的 any 注解，无法防止开发者通过未经运行期校验的双重断言（as unknown as Target）绕过类型收窄，也不能自动验证可辨识联合建模是否消除非法状态组合。
- OFFICIAL · TypeScript Handbook — Narrowing（2026-12-27）。TypeScript 官方手册 Narrowing 系统说明了基于控制流分析的类型收窄机制：包括 typeof、Array.isArray、instanceof、in 运算符、用户自定义类型谓词（value is T）、可辨识联合（discriminated unions）以及基于 never 的穷尽性检查。 类型谓词（value is T）的正确性由开发者编写的运行期判断逻辑保证，TypeScript 编译器不会自动证明谓词函数体与返回类型完全等价，仍须由单元测试验证边界输入。
- OFFICIAL · TypeScript Handbook — Everyday Types (any / Type Assertions)（2026-12-27）。TypeScript 官方手册 Everyday Types 的类型断言一节明确指出：类型断言（as Type）属于编译期行为，不会在运行期生成任何类型校验代码；显式 any 关闭检查的危害由上面的 no-explicit-any 来源支撑。 开启 TypeScript strict（含 noImplicitAny 与 useUnknownInCatchVariables）只能保护编译期类型传播，不能替代外部不可信数据的运行期守卫。

#### 人工评审要点

- 核查显式 any 与未经运行期校验的双重断言（checker 已拦，豁免须登记）
- 核查 JSON.parse、postMessage、localStorage、URL 参数与 catch 边界是否以 unknown 进入并收窄
- 核查类型谓词（value is T）内部是否逐项校验必填字段，未靠 truthy 放行畸形对象
- 核查互斥业务状态（加载中/成功/失败、不同事件类型）是否采用带字面量判别字段的可辨识联合并配合 never 穷尽检查

---

<a id="fe-ts-003"></a>

### FE-TS-003【强制】用真实工程检查空值，断言必须有可核对的前提

- **English**: Check nullability in the real project before asserting
- **Summary**: Check the effective configuration and source list. Verify values at runtime before dereferencing optional elements or indexed results.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / build / client-runtime / test；语言：typescript（TypeScript 6.0.3）；场景：查找 DOM 节点、读取动态索引及排查业务文件逃逸类型检查
- **验证与门禁**：静态检查 + 人工评审（typescript-eslint `@typescript-eslint/no-non-null-assertion`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-TS-002`、`FE-GATE-002`

#### 正文规定

声称严格类型检查覆盖某个入口前，必须确认该文件在实际 `tsc -p` 项目或框架检查器范围内。检查继承后的 `strict` 和 `strictNullChecks`，另行核对 `noUncheckedIndexedAccess`。本仓根 `tsconfig.json` 已声明 `strict: true` 与 `noUncheckedIndexedAccess: true`（`strictNullChecks` 由 `strict` 族包含），但其 `include` 不含 react-next / vue-nuxt 样板，不能拿它当样板的配置证据；各样板以自身 `tsconfig` 为准（如 react-next 已自带 `strict` 与 `noUncheckedIndexedAccess`）。仍不能由 `strict` 单独推断第三项，核对时以 `tsc -p <项目> --showConfig` 输出的最终选项与文件清单为准。

对可能缺失的值先分支，必要时校验实际节点类型。用外部字符串查普通对象前先判自有属性，`toString`、`constructor` 这类键会读到原型成员，空值回退拦不住。禁止用 `!`、`as` 或查询方法的泛型参数代替存在性和形状检查。异步边界后需要当前节点时，重新查询或核对挂载归属。

#### 原因与典型错误后果

改版后“重试”从按钮变成链接，`querySelector<HTMLButtonElement>()!` 仍能编译。写入 `disabled` 也许只给链接加了一个普通属性，用户仍能激活它。

#### 正例

```ts
export function disableRetry(root: ParentNode) {
  const node = root.querySelector('[data-retry]');
  // 跨窗口（iframe）节点须用其所属窗口的构造器，当前窗口的 HTMLButtonElement 判断会为假
  const view = node?.ownerDocument.defaultView;
  if (!view || !(node instanceof view.HTMLButtonElement)) throw new Error('缺少重试按钮');
  node.disabled = true;
}

// 索引读取：noUncheckedIndexedAccess 下结果含 undefined，须先分支
export function firstTotal(rows: readonly { totalCents: number }[]): number {
  const first = rows[0];
  if (first === undefined) throw new Error('缺少首行');
  return first.totalCents;
}
export function labelFor(labels: Record<string, string>, key: string): string {
  // 先判自有属性：key 为 'toString'/'constructor' 时 labels[key] 会读到原型上的函数，?? 拦不住
  const label = Object.hasOwn(labels, key) ? labels[key] : undefined;
  return label ?? key;
}
```

#### 反例

```ts
export function disableRetry(root: ParentNode) {
  root.querySelector<HTMLButtonElement>('[data-retry]')!.disabled = true;
}
export function firstTotal(rows: readonly { totalCents: number }[]): number {
  return rows[0]!.totalCents; // 空数组时运行期抛错，类型却声称必有值
}
```

#### 例外与检查边界

同一文档中受模板严格保证的不变量可以集中处理。确实无法通过控制流表达时，给断言写明保证来源，并用模板变更测试证明前提。跨窗口节点需使用相应窗口的构造器。

用 `tsc -p tsconfig.app.json --showConfig` 核对目标文件和选项。分别放入按钮、链接、空容器，只有按钮可被禁用，另外两种须报告结构错误。

本仓类型门禁覆盖配置指定文件，未校验所有模板和断言前提。

- **静态检查（`static`，`partial`）**：`@typescript-eslint/no-non-null-assertion` 开应用源码（rule-explorer、react-next、Vue script 段与夹具），测试块明确关掉——`tests/` 里非空断言多是夹具前提，开了只会刷屏。确有可核对前提时带理由 `eslint-disable` 登记。`as` 断言、`tsconfig` 覆盖范围查不到，正反例夹具在 `fixtures/lint/`。

#### 依据与边界

- OFFICIAL · TypeScript Handbook — Everyday Types (any / Type Assertions)（2026-12-27）。类型断言与非空断言不改变运行时值。 成功编译不能证明节点存在。
- OFFICIAL · TypeScript TSConfig Reference — strict（2026-12-27）。strict 开启严格检查族，单项设置可覆盖默认选择。 工程必须核对最终生效选项。
- OFFICIAL · TypeScript TSConfig Reference — noUncheckedIndexedAccess（2026-12-27）。noUncheckedIndexedAccess 使未声明键的读取包含 undefined。 该选项须单独核对。

#### 人工评审要点

- 用 `tsc -p tsconfig.app.json --showConfig` 核对目标文件和选项。分别放入按钮、链接、空容器，只有按钮可被禁用，另外两种须报告结构错误。

---

<a id="fe-ts-004"></a>

### FE-TS-004【推荐】用可选属性表达更新意图，区分省略、清空和赋值

- **English**: Encode omission, clearing and assignment separately
- **Summary**: Build a patch by intent. Do not collapse an omitted field, a deliberate null and an empty string into one fallback.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / client-runtime / test；语言：typescript（TypeScript 6.0.3）；场景：编辑表单按需更新字段、区分恢复默认值与显式空串
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-TS-002`、`FE-GEN-001`、`FE-API-001`、`FE-CMP-004`

#### 正文规定

先约定请求体中缺键、`null`、`""` 分别意味着什么。用明确意图构造更新对象，避免把整个表单默认值散入请求。用 `Partial` 描述所有可选字段，不能自动限制哪些字段允许修改。

需要拒绝给可选属性显式赋 `undefined` 时，启用 `exactOptionalPropertyTypes` 并检查值域是否显式包含它。本仓根配置、夹具配置、各框架样板与下游基座 `downstream/tsconfig.base.json` 均已启用此项——手册推荐姿态是随基座开启；下面的构造函数不依赖该开关，开启时同样成立。

#### 原因与典型错误后果

保留原值、恢复模板、主动清空和填写新内容是四种操作。`value || null` 会把空串送成恢复模板，在整单更新中还可能覆盖用户从未编辑的字段。

#### 正例

```ts
type Edit = { kind: 'keep' } | { kind: 'inherit' } | { kind: 'set'; value: string };
type Patch = { note?: string | null };

export function notePatch(edit: Edit): Patch {
  switch (edit.kind) {
    case 'keep':
      return {};
    case 'inherit':
      return { note: null };
    case 'set':
      return { note: edit.value }; // 空串表示不显示备注
    default:
      return assertNever(edit); // 与 FE-TS-002 穷尽性口径一致，非法 kind 不得静默返回 undefined
  }
}

function assertNever(value: never): never {
  throw new Error(`未知的编辑意图: ${JSON.stringify(value)}`);
}
```

#### 反例

```ts
export function notePatch(value?: string) {
  return { note: value || null }; // 未编辑和主动清空都变成恢复模板
}
```

#### 例外与检查边界

整单替换契约可能要求每个字段都出现。若后端禁止 null 或不区分空串与缺失，应调整类型和界面选项，不能擅自引入第三种编码。

分别保持原值、恢复模板、清空、输入新文案。核对发送对象依次缺少 note、含 null、含空串、含新文本，刷新后仍保留各自效果。

本仓未对接真实备注服务，类型检查无法验证远端更新语义。

#### 依据与边界

- OFFICIAL · TypeScript TSConfig Reference — exactOptionalPropertyTypes（2026-12-27）。启用 exactOptionalPropertyTypes 可让可选属性的写入遵循明示值域。 读取一个可选字段仍须处理缺失。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。依接口契约区分未改、恢复模板、主动清空和赋值。 null 和空字符串的含义由双方约定。

#### 人工评审要点

- 分别保持原值、恢复模板、清空、输入新文案。核对发送对象依次缺少 note、含 null、含空串、含新文本，刷新后仍保留各自效果。

---

<a id="fe-ts-005"></a>

### FE-TS-005【推荐】让泛型表达调用者需要的类型关系

- **English**: Use type parameters for relationships callers need
- **Summary**: Infer the item type from the input. Remove caller-selected return types that are unsupported by a decoder or an input relationship.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / client-runtime / test；语言：typescript（TypeScript 6.0.3）；场景：公共选择器、列表工具、接口解码器和组件类型设计
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-TS-002`、`FE-GEN-004`、`FE-CMP-002`

#### 正文规定

先用两个真实调用描述所需关系。对列表查找，返回元素应保留输入行的附加字段，并允许未找到。优先让编译器从实参推导类型，只约束算法实际读取的属性。

若调用方想写什么返回类型都能通过，检查是否用 `as T` 掩盖了缺少解码器的问题。复杂条件类型和重载只有在能消除真实错误、且错误信息可理解时才值得保留。

#### 原因与典型错误后果

同一个输入能随意声明成用户或账单，编辑器提示会显得很准确，真正缺失的属性却只能在运行时暴露。

#### 正例

```ts
export function findById<T extends { id: string }>(rows: readonly T[], id: string) {
  return rows.find((row) => row.id === id);
}
const row = findById([{ id: 'a', totalCents: 45 }], 'a');
export const amount = row?.totalCents; // number | undefined

// 合法泛型：返回类型由调用方提供的解析函数推导，解析函数做运行期校验，
// 与反例 decode<T>(payload): T 的区别在于 T 有真实来源、失败有分支
export function decodeWith<T>(payload: unknown, parse: (value: unknown) => T): T {
  return parse(payload);
}
export const decoded = decodeWith({ totalCents: 45 }, (value) => {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('totalCents' in value) ||
    typeof value.totalCents !== 'number'
  ) {
    throw new Error('载荷缺少数值 totalCents');
  }
  return { totalCents: value.totalCents };
});
```

#### 反例

```ts
function decode<T>(payload: unknown): T {
  return payload as T;
}
const row = decode<{ totalCents: number }>({ total: '45.00' });
row.totalCents.toFixed(2);
```

#### 例外与检查边界

类型工厂或声明文件可需要显式类型实参。如果由调用方提供解析函数或描述结构的值，返回类型可由其推导，仍需验证运行时失败分支。

用订单行与成员行分别调用正例，检查各自字段可推导。传入无 id 的行应报类型错误，查询不存在的编号应返回 undefined。

通用复杂度指标判断不了 API 好不好读，本仓未设置泛型层数门禁。

#### 依据与边界

- OFFICIAL · TypeScript Handbook — More on Functions（2026-12-27）。官方建议尽量使用较少的类型参数，并让它们表达输入和输出之间的联系。 属于设计指导，不设泛型个数上限。
- OFFICIAL · TypeScript Handbook — Everyday Types (any / Type Assertions)（2026-12-27）。断言不执行运行时校验。 写出泛型返回类型不能验证外部数据。

#### 人工评审要点

- 用订单行与成员行分别调用正例，检查各自字段可推导。传入无 id 的行应报类型错误，查询不存在的编号应返回 undefined。

---
