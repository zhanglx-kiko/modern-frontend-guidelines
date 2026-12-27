---
id: FE-VUE-002
titleZh: 在 Vue watch 与 watchEffect 异步副作用中同步注册清理回调并守护状态提交点
titleEn: Register synchronous cleanup callbacks and guard every async commit point in Vue watch and watchEffect
summaryEn: 'Register cleanup callbacks before the first await in Vue watch/watchEffect—using Vue 3.5+ onWatcherCleanup in 3.5+ modules or the onCleanup callback parameter in Vue 3.0-3.4 compatible modules—and validate unknown payloads plus active flags at every async commit point.'
level: 强制
chapter: '08'
domain: VUE
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - client-runtime
  languages:
    - typescript
    - javascript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: Vue
      version: '3.5+ (Vue 3.0-3.4 uses onCleanup parameter)'
  metaFrameworks: []
  scenarios:
    - Vue watch / watchEffect 监听路由参数、查询关键词或选中 ID 发起异步数据拉取
    - 在侦听器中管理定时器、事件监听、WebSocket 或第三方实例清理
sources:
  - key: vue-watchers-cleanup
    basis: 'Vue Watchers 指南说明同步创建的侦听器如何绑定组件，异步回调中另建的侦听器需手动停止。Vue 3.5+ 的 onWatcherCleanup() 必须在侦听器同步执行期间调用，回调参数 onCleanup 绑定到侦听器实例，兼容 Vue 3.0–3.4 且不受该同步上下文限制。'
    boundary: '框架清理回调仅保证在重跑或停止时触发清理函数，不能自动阻止已解析但晚到的微任务写回旧状态；要求 onCleanup 亦在首个 await 前注册并校验每个异步提交点属于凌霄版工程规约。'
  - key: vue-reactivity-core-cleanup
    basis: 'Vue 3.5+ Reactivity Core API 参考确认 onWatcherCleanup 为 Vue 3.5 新增导出；需兼容 Vue 3.0-3.4 的模块不得与 onWatcherCleanup 共用静态导入。'
    boundary: '本仓仅在锁定 Vue 3.5.47 环境下自动化实测两套正例写法；Vue 3.0-3.4 历史运行环境未在本仓实机执行。'
  - key: ts-handbook-narrowing
    basis: '外部 fetch JSON 响应必须以 unknown 进入并经运行期类型守卫校验字段结构及目标规则 ID 一致性，禁止直接 as RuleDetail 跳过校验（协同 FE-TS-002 / FE-API-001）。'
    boundary: '类型守卫须在每次异步等待后且确认本次请求仍有效时再提交到响应式状态。'
  - key: lx-engineering-policy
    basis: '凌霄版要求在所有异步侦听器中同步登记清理（含 Vue 3.0-3.4 的 onCleanup 参数）、在每次 await（包括响应头与 res.json() 响应体解析）之后重新检查有效性，并在 catch/finally 与目标清空/销毁时保护状态一致性。'
    boundary: '适用于单视图参数驱动最新结果的侦听场景；并行独立任务（如多文件独立上传）应按独立任务 ID 管理，不套用“新触发即取消旧任务”。'
verification:
  methods:
    - unit
    - browser
    - manual
  coverage: partial
  coverageSummary: '本仓通过 tests/unit/doc-examples.test.ts 直接提取并运行本条两个独立正例代码块（基于锁定 Vue 3.5.47），覆盖响应体延迟、A→B、A→B→A 乱序、畸形字段载荷、目标清空与 effectScope 销毁；同时在 examples/vue-nuxt/ 样板中通过 Chromium 验证 onWatcherCleanup 清理定时器。Vue 3.0-3.4 真实旧版运行环境未实测。'
  checkers: []
  fixtures: []
  tests:
    - tests/unit/doc-examples.test.ts
    - scripts/verify-examples.mjs
  manualReviewPoints:
    - '核对侦听器创建时的归属。组件卸载后再改变共享输入，确认没有新请求，已有请求的迟到结果也不能再提交。'
    - '核对 Vue 3.5+ 模块中调用 onWatcherCleanup() 是否位于侦听器回调函数体的第一个 await 之前（同步阶段），未在异步恢复后或嵌套微任务中调用'
    - '核对需兼容 Vue 3.0-3.4 的公共包或组件是否位于独立模块且仅使用回调参数 onCleanup，未静态导入 Vue 3.5 专属 API onWatcherCleanup'
    - '核对异步请求类侦听器是否在 fetch 之后与 res.json() 之后等全部异步提交点均检查 active 失效标志，且对 unknown 载荷执行运行期结构及 ID 匹配校验，未使用 unchecked as 断言'
    - '核对 catch、finally、目标置空及组件/effectScope 销毁分支均能正确清理资源、避免过期错误覆盖新视图或提前关闭新加载态'
exceptions:
  allowed: true
  summary: '仅当侦听器内部执行纯同步、无持久外部资源分配的一次性动作（如写入同步日志或一次性焦点移动）时，无需注册清理回调。'
  conditions:
    - '纯同步且无资源句柄持有的侦听器（例如同步更新 document.title）无需注册清理函数'
    - '若多个异步请求属于彼此独立、不可互相取消的后台提交任务，应改为在显式事件处理器中按独立任务队列管理，而非放入参数驱动的 watch 中互相取消'
  approvalAndVerification: '非取消型并发异步逻辑须在设计评审中说明并发语义，并具备独立的失败与卸载测试覆盖。'
relatedRules:
  - FE-ASYNC-001
  - FE-API-001
  - FE-PERF-003
  - FE-VUE-001
keywords:
  zh:
    - Vue侦听器清理
    - onWatcherCleanup
    - onCleanup
    - 同步注册清理
    - 过期请求取消
    - Vue 3.5
  en:
    - vue watcher cleanup
    - onWatcherCleanup
    - onCleanup
    - synchronous cleanup registration
    - abort stale request
    - watchEffect teardown
---

## 正文规定

1. **异步或持有外部资源的侦听器必须注册清理回调**：在 `watch` 或 `watchEffect` 中发起异步请求、创建定时器、注册浏览器事件监听器或初始化第三方外部连接时，**必须注册清理函数**，确保在侦听器因依赖变更再次触发之前以及所属组件/效应作用域（`effectScope`）销毁时，主动中止旧请求并释放全部资源。
2. **严格分离 Vue 3.5+ 与 Vue 3.0–3.4 兼容模块，并区分官方约束与凌霄版工程要求**：
   - **Vue 3.5+ 专属模块**：可从 `vue` 导入 `onWatcherCleanup(cleanupFn)`，Vue 官方要求**必须在侦听器回调内第一个 `await` 之前同步调用**；一旦越过 `await` 挂起点，活跃侦听器上下文即解除绑定，调用失效并产生告警；
   - **Vue 3.0–3.4 及跨版本复用模块**：**必须独立成模块**，禁止在同一文件中静态导入 `onWatcherCleanup`（旧版 `vue` 无此导出会导致打包或运行期失败），应改用回调参数 `onCleanup`（`watch(source, (newVal, oldVal, onCleanup) => ...)` 或 `watchEffect((onCleanup) => ...)`）；`watchEffect` 没有显式 source、首参即 `onCleanup`，依赖靠运行期自动追踪，清理注册时机与 `watch` 同理（首个 `await` 前）；
   - **官方语义与凌霄版约束界定**：Vue 官方说明 `onCleanup` 参数绑定在侦听器实例上，不受 `onWatcherCleanup` 的同步上下文技术限制；但**凌霄版工程规约要求 `onCleanup` 同样必须在第一个 `await` 之前同步注册**，否则当侦听器在首次 `await` 挂起期间重跑或卸载时，清理函数尚未登记将导致旧请求无法中止。
3. **在全部异步提交点守卫过期状态，并对外部响应执行运行期校验**：
   - 仅在 `await fetch(...)` 之后检查 `active` 是不够的——若旧请求 A 已收到响应头并进入 `await res.json()` 挂起阶段，期间用户切换至 B 且 B 率先完成，随后 A 的 `res.json()` 完成时若未再次检查 `active`，旧数据仍会覆盖当前选中 B；
   - **必须在每次 `await` 之后（含响应头与响应体读取/解析完成后的提交点）与 `catch` 分支校验 `active`；`finally` 中的状态写入（如关闭 `loading`）同样须校验 `active`，而 `clearTimeout` 等幂等资源释放可无条件执行**，且以 `unknown` 接收 JSON 载荷并通过运行期类型守卫核验字段类型与 `parsed.id === nextId`（协同遵守 `FE-ASYNC-001`、`FE-API-001` 与 `FE-TS-002`），严禁直接 `as RuleDetail`。

4. **目标不变也要有截止时间**。普通 JSON 请求从发起到读完响应体共用一个截止时间。超时中止请求并提示可重试，切换目标和卸载则只清理资源。以下两个独立模块均可调用 `retry()` 重试当前目标，示例的 8 秒是工程取值。
5. **分别核对侦听器和每次请求的寿命**。在 `setup()` 或 `<script setup>` 同步阶段创建侦听器，数据未就绪时用条件控制回调。普通定时器回调里另建的侦听器不会自动绑定原组件。确需延迟创建时，销毁逻辑要能取消尚未执行的创建任务，并对已经创建的侦听器调用其返回的停止函数。单次请求的清理回调只负责本次执行持有的资源。

## 原因与典型错误后果

在路由详情页或联想搜索中，用户连续快速切换目标 ID 时，前一次 `watch` 触发的异步请求往往尚未完成：

- **响应体延迟阶段漏检导致旧请求覆盖当前视图**：请求 A 返回响应头后在 `res.json()` 流读取阶段滞后，用户切到 B 且 B 渲染完成后 A 才解析完 JSON；如果在 `res.json()` 后漏检 `active`，当前选中 B 却会错误展示 A；
- **旧版兼容模块混入 `onWatcherCleanup` 静态导入**：在需要支持 Vue `3.0–3.4` 的公共包中静态导入 `onWatcherCleanup`，会直接在旧版宿主构建或运行时报错；
- **无运行期校验的 `as` 断言污染响应式状态**：后端返回异常结构（如 `id: false`、`title: 47`）时，直接 `(await res.json()) as RuleDetail` 会让非法字段畅通进入组件状态并引发模板错乱；
- **清理漏配导致监听器与定时器泄漏**：`watch` / `watchEffect` 重跑或组件卸载时未释放旧句柄，持续累积内存与幽灵回调。

## 正例

在组件初始化时同步调用下面任一组合式函数，先传入值为 `null` 的 `ruleId`。初始请求就绪后再给这个 ref 赋值。此时侦听器已经随组件登记，等待期间切走也能自动停止。

### 正例一（独立 Vue 3.5+ 模块：使用 `onWatcherCleanup`）

```ts
// use-rule-detail.vue35.ts — 仅适用于 Vue 3.5+（可安全静态导入 onWatcherCleanup）
import { onWatcherCleanup, ref, watch, type Ref } from 'vue';

export interface RuleDetail {
  readonly id: string;
  readonly title: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseRuleDetail(payload: unknown, expectedId: string): RuleDetail {
  if (
    !isRecord(payload) ||
    typeof payload.id !== 'string' ||
    payload.id !== expectedId ||
    typeof payload.title !== 'string' ||
    payload.title.trim().length === 0
  ) {
    throw new Error(`规则 ${expectedId} 详情响应结构无效或编号不匹配`);
  }
  return { id: payload.id, title: payload.title };
}

export function useRuleDetailVue35(
  ruleId: Ref<string | null>,
  // 默认值必须包装调用：裸取 globalThis.fetch 后以普通函数调用，在浏览器中可能因 this 脱离 window 抛 Illegal invocation
  fetchImpl: typeof globalThis.fetch = (...args) => globalThis.fetch(...args),
  timeoutMs = 8_000
) {
  const attempt = ref(0);
  const detail = ref<RuleDetail | null>(null);
  const loading = ref(false);
  const errorMessage = ref<string | null>(null);

  watch(
    [ruleId, attempt],
    async ([nextId]) => {
      if (!nextId) {
        detail.value = null;
        loading.value = false;
        errorMessage.value = null;
        return;
      }

      const controller = new AbortController();
      let active = true;
      const timer = setTimeout(() => {
        if (!active) return;
        active = false;
        controller.abort();
        detail.value = null;
        errorMessage.value = '加载超时，请重试';
        loading.value = false;
      }, timeoutMs);

      // 合规：Vue 3.5+ 必须在第一个 await 之前同步调用 onWatcherCleanup
      onWatcherCleanup(() => {
        active = false;
        clearTimeout(timer);
        controller.abort();
      });

      detail.value = null;
      loading.value = true;
      errorMessage.value = null;

      try {
        const res = await fetchImpl(`/api/rules/${encodeURIComponent(nextId)}`, {
          signal: controller.signal
        });
        if (!active) return;
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw: unknown = await res.json();
        // 合规：响应体解析完成后必须再次校验 active，阻断晚到 A 覆盖当前 B
        if (!active) return;
        detail.value = parseRuleDetail(raw, nextId);
      } catch (err: unknown) {
        if (!active || controller.signal.aborted) return;
        detail.value = null;
        errorMessage.value = err instanceof Error ? err.message : '加载失败';
      } finally {
        clearTimeout(timer);
        if (active) {
          loading.value = false;
        }
      }
    },
    { immediate: true }
  );

  return {
    detail,
    loading,
    errorMessage,
    retry: () => {
      attempt.value += 1;
    }
  };
}
```

### 正例二（独立 Vue 3.0–3.4 / 跨小版本兼容模块：使用 `onCleanup` 参数）

```ts
// use-rule-detail.compat.ts — 兼容 Vue 3.0–3.4 及跨版本公共库（严禁静态导入 onWatcherCleanup）
import { ref, watch, type Ref } from 'vue';

export interface RuleDetailCompat {
  readonly id: string;
  readonly title: string;
}

function isRecordCompat(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseRuleDetailCompat(payload: unknown, expectedId: string): RuleDetailCompat {
  if (
    !isRecordCompat(payload) ||
    typeof payload.id !== 'string' ||
    payload.id !== expectedId ||
    typeof payload.title !== 'string' ||
    payload.title.trim().length === 0
  ) {
    throw new Error(`规则 ${expectedId} 详情响应结构无效或编号不匹配`);
  }
  return { id: payload.id, title: payload.title };
}

export function useRuleDetailCompat(
  ruleId: Ref<string | null>,
  // 默认值必须包装调用：裸取 globalThis.fetch 后以普通函数调用，在浏览器中可能因 this 脱离 window 抛 Illegal invocation
  fetchImpl: typeof globalThis.fetch = (...args) => globalThis.fetch(...args),
  timeoutMs = 8_000
) {
  const attempt = ref(0);
  const detail = ref<RuleDetailCompat | null>(null);
  const loading = ref(false);
  const errorMessage = ref<string | null>(null);

  watch(
    [ruleId, attempt],
    async ([nextId], _prevId, onCleanup) => {
      if (!nextId) {
        detail.value = null;
        loading.value = false;
        errorMessage.value = null;
        return;
      }

      const controller = new AbortController();
      let active = true;
      const timer = setTimeout(() => {
        if (!active) return;
        active = false;
        controller.abort();
        detail.value = null;
        errorMessage.value = '加载超时，请重试';
        loading.value = false;
      }, timeoutMs);

      // 合规（凌霄版工程要求）：在第一个 await 之前同步登记 onCleanup，避免挂起期间切走漏清理
      onCleanup(() => {
        active = false;
        clearTimeout(timer);
        controller.abort();
      });

      detail.value = null;
      loading.value = true;
      errorMessage.value = null;

      try {
        const res = await fetchImpl(`/api/rules/${encodeURIComponent(nextId)}`, {
          signal: controller.signal
        });
        if (!active) return;
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw: unknown = await res.json();
        // 合规：await res.json() 后必须再次检查 active，并对 unknown 执行运行期守卫
        if (!active) return;
        detail.value = parseRuleDetailCompat(raw, nextId);
      } catch (err: unknown) {
        if (!active || controller.signal.aborted) return;
        detail.value = null;
        errorMessage.value = err instanceof Error ? err.message : '加载失败';
      } finally {
        clearTimeout(timer);
        if (active) {
          loading.value = false;
        }
      }
    },
    { immediate: true }
  );

  return {
    detail,
    loading,
    errorMessage,
    retry: () => {
      attempt.value += 1;
    }
  };
}
```

## 反例

在 `setTimeout` 内创建 `watch(sharedId, loadDetail)` 并丢弃停止函数。组件卸载时即使中止了当前请求，其他页面修改 `sharedId` 仍可能触发这个旧侦听器。

```ts
import { onWatcherCleanup, ref, watch, type Ref } from 'vue';

// 违规零：延迟创建侦听器且丢弃停止函数，组件卸载后旧侦听器仍会被共享 ID 触发
export function scheduleUnsafeWatch(sharedId: Ref<string>, loadDetail: (id: string) => void) {
  setTimeout(() => {
    watch(sharedId, loadDetail); // 返回的停止函数被丢弃，无人能停掉它
  }, 1000);
}

export function useUnsafeRuleDetail(ruleId: Ref<string>) {
  const detail = ref<unknown>(null);
  const loading = ref(false);

  watch(ruleId, async (nextId) => {
    loading.value = true;
    const controller = new AbortController();

    try {
      const res = await fetch(`/api/rules/${encodeURIComponent(nextId)}`, {
        signal: controller.signal
      });

      // 违规一：在 await 之后调用 onWatcherCleanup，此时活跃 watcher 上下文已丢失
      onWatcherCleanup(() => {
        controller.abort();
      });

      // 违规二：未在 res.json() 之后再次校验有效性，且未对响应体做运行期字段与 ID 校验
      detail.value = await res.json();
    } finally {
      // 违规三：无条件关闭 loading，旧请求先结束会提前关闭新请求的加载指示器
      loading.value = false;
    }
  });

  return { detail, loading };
}
```

## 例外与不适用条件

- **纯同步无资源分配的侦听器**：若 `watch` 回调内既无异步调用也不持有定时器、事件监听器或外部句柄（如同步更新 `document.title`、一次性焦点移动），无需编写空清理回调。埋点上报常是异步 `fetch`/beacon，不在此例外内：裸发即成悬空异步，须按 `FE-TS-001` 处理拒绝并登记清理。
- **独立并行后台任务**：类似“多文件并发上传”这类不因新任务到来而取消前序任务的场景，应通过显式交互事件与独立任务队列管理，而非用参数监听 `watch` 互相取消。

## 检查方式与覆盖边界

- 针对延迟初始化，分别在初始 ID 到达前、详情响应体读取中卸载组件。随后改变共享 ID，再放行未完成的任务。检查卸载后新增请求数为零，旧错误和旧数据都没有写入。此项需要在目标组件单独验收。
- **自动化正例实测与样板验证（`partial`）**：`tests/unit/doc-examples.test.ts` 直接从派生产物提取本条两个独立正例代码块并在本仓锁定的 **Vue `3.5.47`** 运行时下实测等头与读体超时、同目标重试、响应体延迟、`A → B`、`A → B → A` 乱序、畸形字段载荷（如 `id: false`、`title: 47`）、目标清空与 `effectScope.stop()` 销毁；同时 `examples/vue-nuxt/` 在真实 Chromium 中验证 `onWatcherCleanup` 清理定时器。
- **未实测版本边界与人工评审**：本仓库**尚未在真实 Vue `3.0–3.4` 旧版运行时中执行**正例二；需发布跨 Vue `3.0–3.4` 公共包的团队须在自身 CI 矩阵中对目标最低 Vue 版本实跑测试，并结合代码评审核对未静态引入 Vue 3.5 专属导出。另注意正例把 `err.message` 写入 `errorMessage` 的前提是这些文案由本模块受控构造（结构无效/HTTP 状态/超时）；未知异常的原文（含内部标识与解析细节）不得直达界面，应换成通用文案并把细节送诊断通道。另注意正例把 `err.message` 写入 `errorMessage` 的前提是这些文案由本模块受控构造（结构无效/HTTP 状态/超时）；未知异常的原文（含内部标识与解析细节）不得直达界面，应换成通用文案并把细节送诊断通道。
