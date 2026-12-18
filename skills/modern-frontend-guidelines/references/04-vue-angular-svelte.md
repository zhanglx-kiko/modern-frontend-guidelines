<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 08-10 Vue、Angular 与 Svelte 专项

> 本切片由《现代前端开发手册（凌霄版）v0.1.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **6** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-VUE-001` | 【强制】 | 08 | 保持 Vue computed 纯净无副作用并遵循单向 Props 与显式 Emits 契约 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-vue `vue/no-side-effects-in-computed-properties`、eslint-plugin-vue `vue/no-mutating-props`） |
| `FE-VUE-002` | 【强制】 | 08 | 在 Vue watch 与 watchEffect 异步副作用中同步注册清理回调并守护状态提交点 | 单元测试 + 浏览器测试 + 人工评审 |
| `FE-ANG-001` | 【强制】 | 09 | 使用 Angular Signals 与纯 computed() 表达派生状态并避免在 effect() 中级联写状态 | 人工评审 |
| `FE-ANG-002` | 【强制】 | 09 | 通过依赖注入与 DestroyRef 管理资源释放并开启严格模板类型检查 | 类型检查 + 浏览器测试 + 人工评审 |
| `FE-SVELTE-001` | 【强制】 | 10 | 在 Svelte 5 Runes 模式下使用 $state 与纯净 $derived 建模并禁止混用旧版 $: | 人工评审 |
| `FE-SVELTE-002` | 【强制】 | 10 | 仅在同步外部副作用时使用 $effect 并返回清理函数 | 人工评审 |

## 第 08 章 Vue 专项

### FE-VUE-001【强制】保持 Vue computed 纯净无副作用并遵循单向 Props 与显式 Emits 契约

- **English**: Keep Vue computed properties side-effect free and enforce unidirectional Props with explicit Emits
- **Summary**: Keep Vue 3 computed getters pure without mutating external reactive state or input arrays, never mutate parent props inside child components, and emit state change intents via typed defineEmits or defineModel.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Vue 3.5+；场景：Vue 3 &lt;script setup&gt; 组件中的 computed 派生状态建模；父子组件单向 Props 传入与 defineEmits / defineModel 状态变更回传
- **验证与门禁**：静态检查 + 浏览器测试 + 人工评审（eslint-plugin-vue `vue/no-side-effects-in-computed-properties`、eslint-plugin-vue `vue/no-mutating-props`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-CMP-001`、`FE-CMP-002`、`FE-VUE-002`

#### 正文规定

1. **保持 `computed` getter 纯净无副作用**：
   - `computed()` 的计算函数必须仅根据其读取的响应式依赖返回派生值，**严禁**在其中发起网络请求、修改 DOM、触发事件或修改其他 `ref`/`reactive` 状态；
   - **严禁**在 `computed()` 内对依赖数组或对象调用原地变更方法（如 `.sort()`、`.reverse()`、`.splice()`、`.push()`）；需要排序或反转时必须先基于浅拷贝（如 `[...props.rules].sort(...)` 或 `props.rules.toSorted(...)`）计算新数组。
2. **禁止在子组件中直接修改 `props`**：
   - 子组件不得对 `props.foo` 重新赋值，也**不得直接修改对象/数组类型 prop 的内部嵌套属性**（包括将 `v-model` 直接绑定到 `props.filter.keyword`）；
   - 当子组件需要编辑来自父级的对象数据时，必须将编辑态收归为受控回调上报，或在本地显式拷贝为草稿态，待确认后以新对象形式派发给父级。
3. **使用类型化 `defineEmits`（或 `defineModel`）显式声明上行契约**：所有子组件向父组件发出的状态变更意图都必须通过 `defineEmits<{ ... }>()` 声明事件名与载荷类型；受控输入组件若具备天然双向绑定语义，可使用 Vue 3.4+/3.5+ 的 `defineModel()` 宏替代手写 `modelValue` + `update:modelValue` 样板代码。

#### 正例

```vue
<script setup lang="ts">
import { computed } from 'vue';

export interface RuleItem {
  readonly id: string;
  readonly title: string;
  readonly priority: number;
}

const props = defineProps<{
  rules: readonly RuleItem[];
  keyword: string;
}>();

const emit = defineEmits<{
  'update:keyword': [value: string];
  select: [ruleId: string];
}>();

// 合规：基于不可变副本排序与过滤，不修改 props.rules，不写外部状态
const sortedFilteredRules = computed<readonly RuleItem[]>(() => {
  const normalized = props.keyword.trim().toLowerCase();
  return props.rules
    .filter((item) => item.title.toLowerCase().includes(normalized))
    .toSorted((a, b) => a.priority - b.priority);
});

function handleKeywordInput(event: Event): void {
  if (event.target instanceof HTMLInputElement) {
    emit('update:keyword', event.target.value);
  }
}
</script>

<template>
  <section>
    <input type="search" :value="props.keyword" @input="handleKeywordInput" />
    <ul>
      <li v-for="rule in sortedFilteredRules" :key="rule.id">
        <button type="button" @click="emit('select', rule.id)">
          {{ rule.title }}
        </button>
      </li>
    </ul>
  </section>
</template>
```

#### 反例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';

interface MutableFilter {
  keyword: string;
}

interface MutableRuleItem {
  id: string;
  title: string;
  priority: number;
}

const props = defineProps<{
  rules: MutableRuleItem[];
  filter: MutableFilter;
}>();

const lastCount = ref(0);

const brokenSortedRules = computed(() => {
  // 违规一：原地排序 props.rules，直接污染父级响应式数组
  const sorted = props.rules.sort((a, b) => a.priority - b.priority);

  // 违规二：在 computed getter 中修改外部响应式状态，制造隐藏副作用
  lastCount.value = sorted.length;

  return sorted.filter((item) => item.title.includes(props.filter.keyword));
});

function clearFilterBroken(): void {
  // 违规三：直接修改父级传入对象的内部属性，绕过单向数据流与 emits 契约
  props.filter.keyword = '';
}
</script>

<template>
  <div>
    <!-- 违规四：v-model 直接绑定 props 嵌套字段，隐式篡改父级状态 -->
    <input v-model="props.filter.keyword" type="search" />
    <button type="button" @click="clearFilterBroken">清空（共 {{ lastCount }} 项）</button>
    <p>{{ brokenSortedRules.length }}</p>
  </div>
</template>
```

#### 例外与检查边界

- **可写计算属性（Writable Computed）**：在需要将一个受控模型值拆分为格式化视图与反序列化写入时（例如逗号分隔标签输入），允许使用 `computed({ get, set })`，但 `get` 仍须保持纯函数，`set` 仅允许通过 `emit` 或明确归属的状态源更新。
- **`defineModel()` 宏**：在 Vue 3.5+ 中使用 `defineModel()` 声明受控双向绑定不属于违反单向数据流，因为底层依然遵循 `props` 下行、`update:*` 事件上行的协议。
- **性能敏感的本地临时集合**：在 `computed` 内部新创建的局部 `Map`/`Set`/数组上做组装操作属于局部纯计算，不受禁止原地变更的限制。

- **静态检查（`static`）**：本仓 `eslint.config.mjs` 已接入 `eslint-plugin-vue` 10.13.0 与 `vue-eslint-parser` 10.5.1，启用 `vue/no-side-effects-in-computed-properties: 'error'` 与 `vue/no-mutating-props: 'error'`，并通过 `fixtures/lint/` 两对正反例 `.vue` 夹具及 `examples/vue-nuxt/` 生产路径内存探针持续验证。
- **真实浏览器样板与人工评审边界（`browser` / `manual`）**：`scripts/verify-examples.mjs` 在真实 Chromium 中运行 Vue 3.5 + Nuxt 4.7 样板并执行 `vue-tsc` 严格类型检查；静态插件难以追踪被传入外部工具函数后间接修改的深层对象 prop，也无法识别 `computed` 内调用带隐蔽副作用的辅助方法，仍须通过单元测试与代码评审兜底。

#### 人工评审要点

- 核对所有 computed() getter 内部是否仅做纯计算，无异步请求、DOM 操作、其他 ref/reactive 写入，也无 .sort()/.reverse()/.splice() 等原地变更
- 核对子组件是否修改了 props 的顶层字段或嵌套对象/数组字段（含 v-model 直接绑定到 props.xxx 属性的隐蔽违规）
- 核对所有子向父通信是否通过显式类型化 defineEmits<{ ... }>()（或受控表单场景下的 defineModel()）声明，无未声明事件名
- 核对可写 computed（含 get/set）是否仅修改其明确归属的源状态，不存在跨模块隐蔽联动写入

---

### FE-VUE-002【强制】在 Vue watch 与 watchEffect 异步副作用中同步注册清理回调并守护状态提交点

- **English**: Register synchronous cleanup callbacks and guard every async commit point in Vue watch and watchEffect
- **Summary**: Register cleanup callbacks before the first await in Vue watch/watchEffect—using Vue 3.5+ onWatcherCleanup in 3.5+ modules or the onCleanup callback parameter in Vue 3.0-3.4 compatible modules—and validate unknown payloads plus active flags at every async commit point.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Vue 3.5+ (Vue 3.0-3.4 uses onCleanup parameter)；场景：Vue watch / watchEffect 监听路由参数、查询关键词或选中 ID 发起异步数据拉取；在侦听器中管理定时器、事件监听、WebSocket 或第三方实例清理
- **验证与门禁**：单元测试 + 浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-ASYNC-001`、`FE-API-001`、`FE-PERF-003`、`FE-VUE-001`

#### 正文规定

1. **异步或持有外部资源的侦听器必须注册清理回调**：在 `watch` 或 `watchEffect` 中发起异步请求、创建定时器、注册浏览器事件监听器或初始化第三方外部连接时，**必须注册清理函数**，确保在侦听器因依赖变更再次触发之前以及所属组件/效应作用域（`effectScope`）销毁时，主动中止旧请求并释放全部资源。
2. **严格分离 Vue 3.5+ 与 Vue 3.0–3.4 兼容模块，并区分官方约束与凌霄版工程要求**：
   - **Vue 3.5+ 专属模块**：可从 `vue` 导入 `onWatcherCleanup(cleanupFn)`，Vue 官方要求**必须在侦听器回调内第一个 `await` 之前同步调用**；一旦越过 `await` 挂起点，活跃侦听器上下文即解除绑定，调用失效并产生告警；
   - **Vue 3.0–3.4 及跨版本复用模块**：**必须独立成模块**，禁止在同一文件中静态导入 `onWatcherCleanup`（旧版 `vue` 无此导出会导致打包或运行期失败），应改用回调参数 `onCleanup`（`watch(source, (newVal, oldVal, onCleanup) => ...)` 或 `watchEffect((onCleanup) => ...)`）；
   - **官方语义与凌霄版约束界定**：Vue 官方说明 `onCleanup` 参数绑定在侦听器实例上，不受 `onWatcherCleanup` 的同步上下文技术限制；但**凌霄版工程规约要求 `onCleanup` 同样必须在第一个 `await` 之前同步注册**，否则当侦听器在首次 `await` 挂起期间重跑或卸载时，清理函数尚未登记将导致旧请求无法中止。
3. **在全部异步提交点守卫过期状态，并对外部响应执行运行期校验**：
   - 仅在 `await fetch(...)` 之后检查 `active` 是不够的——若旧请求 A 已收到响应头并进入 `await res.json()` 挂起阶段，期间用户切换至 B 且 B 率先完成，随后 A 的 `res.json()` 完成时若未再次检查 `active`，旧数据仍会覆盖当前选中 B；
   - **必须在每次 `await` 之后（含响应头与响应体读取/解析完成后的提交点）、`catch` 分支与 `finally` 分支均校验 `active`**，且以 `unknown` 接收 JSON 载荷并通过运行期类型守卫核验字段类型与 `parsed.id === nextId`（协同遵守 `FE-ASYNC-001`、`FE-API-001` 与 `FE-TS-002`），严禁直接 `as RuleDetail`。

4. **目标不变也要有截止时间**。普通 JSON 请求从发起到读完响应体共用一个截止时间。超时中止请求并提示可重试，切换目标和卸载则只清理资源。以下两个独立模块均可调用 `retry()` 重试当前目标，示例的 8 秒是工程取值。
5. **分别核对侦听器和每次请求的寿命**。在 `setup()` 或 `<script setup>` 同步阶段创建侦听器，数据未就绪时用条件控制回调。普通定时器回调里另建的侦听器不会自动绑定原组件。确需延迟创建时，销毁逻辑要能取消尚未执行的创建任务，并对已经创建的侦听器调用其返回的停止函数。单次请求的清理回调只负责本次执行持有的资源。

#### 正例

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
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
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
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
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

#### 反例

在 `setTimeout` 内创建 `watch(sharedId, loadDetail)` 并丢弃停止函数。组件卸载时即使中止了当前请求，其他页面修改 `sharedId` 仍可能触发这个旧侦听器。

```ts
import { onWatcherCleanup, ref, watch, type Ref } from 'vue';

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

#### 例外与检查边界

- **纯同步无资源分配的侦听器**：若 `watch` 回调内既无异步调用也不持有定时器、事件监听器或外部句柄（如仅执行同步埋点上报或同步更新 `document.title`），无需编写空清理回调。
- **独立并行后台任务**：类似“多文件并发上传”这类不因新任务到来而取消前序任务的场景，应通过显式交互事件与独立任务队列管理，而非用参数监听 `watch` 互相取消。

- 针对延迟初始化，分别在初始 ID 到达前、详情响应体读取中卸载组件。随后改变共享 ID，再放行未完成的任务。检查卸载后新增请求数为零，旧错误和旧数据都没有写入。此项需要在目标组件单独验收。
- **自动化正例实测与样板验证（`partial`）**：`tests/unit/doc-examples.test.ts` 直接从派生产物提取本条两个独立正例代码块并在本仓锁定的 **Vue `3.5.47`** 运行时下实测等头与读体超时、同目标重试、响应体延迟、`A → B`、`A → B → A` 乱序、畸形字段载荷（如 `id: false`、`title: 47`）、目标清空与 `effectScope.stop()` 销毁；同时 `examples/vue-nuxt/` 在真实 Chromium 中验证 `onWatcherCleanup` 清理定时器。
- **未实测版本边界与人工评审**：本仓库**尚未在真实 Vue `3.0–3.4` 旧版运行时中执行**正例二；需发布跨 Vue `3.0–3.4` 公共包的团队须在自身 CI 矩阵中对目标最低 Vue 版本实跑测试，并结合代码评审核对未静态引入 Vue 3.5 专属导出。

#### 人工评审要点

- 核对侦听器创建时的归属。组件卸载后再改变共享输入，确认没有新请求，已有请求的迟到结果也不能再提交。
- 核对 Vue 3.5+ 模块中调用 onWatcherCleanup() 是否位于侦听器回调函数体的第一个 await 之前（同步阶段），未在异步恢复后或嵌套微任务中调用
- 核对需兼容 Vue 3.0-3.4 的公共包或组件是否位于独立模块且仅使用回调参数 onCleanup，未静态导入 Vue 3.5 专属 API onWatcherCleanup
- 核对异步请求类侦听器是否在 fetch 之后与 res.json() 之后等全部异步提交点均检查 active 失效标志，且对 unknown 载荷执行运行期结构及 ID 匹配校验，未使用 unchecked as 断言
- 核对 catch、finally、目标置空及组件/effectScope 销毁分支均能正确清理资源、避免过期错误覆盖新视图或提前关闭新加载态

---

## 第 09 章 Angular 专项

### FE-ANG-001【强制】使用 Angular Signals 与纯 computed() 表达派生状态并避免在 effect() 中级联写状态

- **English**: Express derived state with Angular Signals and pure computed(), avoiding cascading signal writes inside effect()
- **Summary**: Model reactive state in Angular 22 with signal(), input(), and pure memoized computed() (or linkedSignal() when overridable), reserving effect() strictly for synchronizing with non-reactive external APIs rather than cascading signal writes.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript（TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0)）；组件框架：Angular 22.x；场景：Angular 组件、指令与服务中的响应式状态与派生值建模；将 Signals 状态同步到浏览器存储、Canvas、日志或第三方非响应式库
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-001`、`FE-ANG-002`

#### 正文规定

1. **以最小权威 `signal()` 搭配纯 `computed()` 建模状态**：
   - 组件与服务应仅将无法推导的源数据存为 `signal()`（或组件 `input()`），所有筛选结果、聚合计数、校验状态与视图映射**必须**通过纯 `computed()` 声明；
   - `computed()` 的计算函数必须保持纯净无副作用，禁止在其中发起异步请求、修改 DOM、调用 `.set()`/`.update()` 写入其他 signal 或原地修改源数组（如 `.sort()`）。
2. **禁止在 `effect()` 中无保护写入状态造成级联更新**：
   - 不得为了“把信号 A 的变化同步给信号 B”而编写 `effect(() => this.b.set(derive(this.a())))`；
   - 若某状态需要随源信号变化自动重置、同时又允许用户局部修改（例如切换分类后默认选中第一条，但用户可切换选中项），应使用 `linkedSignal()` 表达，而不是在 `effect()` 中手动 `.set()`；
   - 严禁多个 `effect()` 互相读写彼此监听的信号形成循环调度。
3. **将 `effect()` 严格限定于非响应式外部世界同步并注册清理**：
   - `effect()` 仅用于把 Signals 状态同步至无法感知 Signals 的外部 API（如 `localStorage`、原生 DOM/Canvas 绘图、第三方图表/编辑器实例、受控审计日志）；
   - 若 `effect()` 创建了定时器、监听器或外部资源，必须通过 `effect((onCleanup) => { ... onCleanup(() => { ... }); })` 注册对称清理函数。
4. **封装写权限与不可变更新**：服务内维护的 `WritableSignal` 应声明为 `private readonly`，通过 `.asReadonly()` 向组件暴露只读视图；更新对象/数组信号时通过 `.set()` 或 `.update()` 返回新引用，确保变更检测与相等性判定可预测。

#### 正例

```ts
import {
  Component,
  computed,
  effect,
  Injectable,
  input,
  linkedSignal,
  signal
} from '@angular/core';

export interface RuleEntry {
  readonly id: string;
  readonly title: string;
  readonly level: '强制' | '推荐' | '参考';
}

@Injectable({ providedIn: 'root' })
export class RuleFilterStore {
  private readonly _keyword = signal('');
  private readonly _level = signal<'all' | RuleEntry['level']>('all');

  // 合规：对外仅暴露只读视图，写入口收敛到语义方法
  public readonly keyword = this._keyword.asReadonly();
  public readonly level = this._level.asReadonly();

  public setKeyword(next: string): void {
    this._keyword.set(next);
  }

  public setLevel(next: 'all' | RuleEntry['level']): void {
    this._level.set(next);
  }
}

@Component({
  selector: 'app-rule-board',
  standalone: true,
  template: `
    <p>匹配规则：{{ filteredRules().length }} 条，当前选中：{{ selectedRuleId() ?? '无' }}</p>
  `
})
export class RuleBoardComponent {
  public readonly rules = input.required<readonly RuleEntry[]>();
  public readonly keyword = signal('');

  // 合规一：纯 computed() 惰性派生，不原地修改输入数组，无外部副作用
  public readonly filteredRules = computed<readonly RuleEntry[]>(() => {
    const query = this.keyword().trim().toLowerCase();
    return this.rules().filter((rule) => rule.title.toLowerCase().includes(query));
  });

  // 合规二：需要随 filteredRules 变化重置但允许局部覆写时，使用 linkedSignal 而非 effect 写状态
  public readonly selectedRuleId = linkedSignal<readonly RuleEntry[], string | null>({
    source: this.filteredRules,
    computation: (list, previous) => {
      const prevId = previous?.value ?? null;
      if (prevId && list.some((item) => item.id === prevId)) {
        return prevId;
      }
      return list[0]?.id ?? null;
    }
  });

  public constructor() {
    // 合规三：effect 仅用于向非响应式外部存储同步，并可通过 onCleanup 清理防抖定时器
    effect((onCleanup) => {
      const currentKeyword = this.keyword();
      const timer = globalThis.setTimeout(() => {
        if (typeof globalThis.localStorage !== 'undefined') {
          globalThis.localStorage.setItem('rule-board:last-keyword', currentKeyword);
        }
      }, 200);
      onCleanup(() => {
        globalThis.clearTimeout(timer);
      });
    });
  }
}
```

#### 反例

```ts
import { Component, computed, effect, input, signal } from '@angular/core';

interface MutableRule {
  id: string;
  title: string;
}

@Component({
  selector: 'app-unsafe-rule-board',
  standalone: true,
  template: `<p>{{ filteredRules().length }}</p>`
})
export class UnsafeRuleBoardComponent {
  public readonly rules = input.required<MutableRule[]>();
  public readonly keyword = signal('');

  // 违规一：维护可通过 computed 直接推导的冗余 writable signal
  public readonly filteredRules = signal<MutableRule[]>([]);
  public readonly auditReads = signal(0);

  // 违规二：在 computed 内部原地修改输入数组并伴随外部状态写入
  public readonly brokenSorted = computed(() => {
    const sorted = this.rules().sort((a, b) => a.title.localeCompare(b.title));
    return sorted;
  });

  public constructor() {
    // 违规三：在 effect 中无保护写入状态，制造冗余调度周期与级联更新风险
    effect(() => {
      const q = this.keyword().toLowerCase();
      this.filteredRules.set(this.rules().filter((item) => item.title.toLowerCase().includes(q)));
      this.auditReads.update((count) => count + 1);
    });
  }
}
```

#### 例外与检查边界

- **与 RxJS 异步流协作**：涉及复杂时间轴操作（如 `switchMap`、`debounceTime`、`retry`、多路合并流）时，应继续使用 RxJS 管道并通过 `toSignal()` 桥接为只读 Signal，不必强行用 Signals + `effect()` 模拟流操作符。
- **跨组件命令式外部库集成**：集成必须接收命令式 API 调用的外部图表、地图或富文本编辑器时，使用 `effect((onCleanup) => ...)` 同步状态并在 `onCleanup` 中释放句柄属于正当用法。

- **当前校验状态（`manual-only`）**：本仓库当前基线未接入 Angular 编译与 `angular-eslint` 管道，本条通过人工代码评审与下游工程测试核验。
- **下游工程补充手段与覆盖边界**：下游 Angular 22 工程应结合组件单元测试验证 `computed()` 纯度、`linkedSignal()` 重置行为与 `effect()` 调用次数，避免依赖 `allowSignalWrites` 兼容历史坏味道；静态分析难以发现通过间接服务方法在 `effect()` 内部触发的跨模块信号写入，仍须依靠架构评审与单测兜底。

#### 人工评审要点

- 核对所有可由现有 signal/input 推导的展示值是否使用纯 computed()，不存在额外定义冗余 writable signal 再由 effect() 同步写入的写法
- 核对每个 computed() 计算函数是否纯净无副作用，且未原地修改源数组或源对象
- 核对所有 effect() 是否仅面向非响应式外部系统（如 localStorage、DOM/Canvas、第三方 SDK），且内部持有外部句柄时是否使用 onCleanup 注册清理函数
- 核对共享服务中的可写 signal 是否通过 .asReadonly() 对外暴露只读视图，写操作收敛在不可变更新方法中

---

### FE-ANG-002【强制】通过依赖注入与 DestroyRef 管理资源释放并开启严格模板类型检查

- **English**: Manage teardown with Dependency Injection and DestroyRef and enable strict template type checking
- **Summary**: Bind subscriptions to the owning Angular scope with DestroyRef and takeUntilDestroyed. Guard repeated starts separately, enable strictTemplates and check the Angular 22 Node and TypeScript baseline.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build / ssr / client-runtime；语言：typescript（TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0)）；组件框架：Angular 22.x；场景：Angular 组件、指令与非根服务中的 RxJS Observable 订阅与浏览器资源释放；Angular 22 工程的依赖注入上下文、模板严格编译检查与工具链版本矩阵管理
- **验证与门禁**：类型检查 + 浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-PERF-003`、`FE-ANG-001`、`FE-TS-002`

#### 正文规定

1. **绑定宿主销毁生命周期释放全部订阅与外部资源**：
   - 消费 RxJS `Observable` 时，优先在模板中使用 `AsyncPipe` 或在注入上下文中使用 `toSignal()`（由框架自动管理订阅与销毁）；
   - 确需手动调用 `.subscribe()` 时，**必须**通过 `@angular/core/rxjs-interop` 的 `takeUntilDestroyed()` 绑定组件/指令/服务销毁周期；
   - **严格区分注入上下文**：在字段初始化器或 `constructor` 等注入上下文内可直接调用无参 `takeUntilDestroyed()`；若在 `ngOnInit`、事件回调或异步回调等**非注入上下文**中订阅，**必须**预先在类字段中通过 `private readonly destroyRef = inject(DestroyRef)` 获取句柄，并显式传入 `takeUntilDestroyed(this.destroyRef)`；
   - 对于非 RxJS 资源（`ResizeObserver`、原生 `addEventListener`、`setInterval`、第三方实例），必须通过 `this.destroyRef.onDestroy(() => { ... })` 注册对称清理函数（协同遵守 `FE-PERF-003`）。
2. **优先使用 `inject()` 声明依赖**：在组件、指令、守卫与服务中优先通过 `inject()` 函数在注入上下文中获取依赖，保持泛型类型完整推导并减少继承链构造器样板。
3. **强制开启严格模板类型检查**：`tsconfig.json` 中的 `angularCompilerOptions` 必须开启 `strictTemplates: true` 与 `strictInjectionParameters: true`（同时配合 TypeScript `strict: true`），禁止为了迁就旧模板报错而关闭严格模板检查。
4. **遵守 Angular 22.x 官方工具链兼容矩阵**：采用 Angular `22.x` 的工程必须将运行环境与编译器版本锁定在官方支持范围内——Node.js `^22.22.3 || ^24.15.0 || ^26.0.0` 与 TypeScript `>=6.0.0 <6.1.0`，避免因不兼容编译器版本导致隐蔽元数据生成或增量编译错误。
5. **按资源实际寿命选作用域**。页面离开就应停止的工作要绑定该组件的 `DestroyRef`。根服务自身的销毁时机通常晚于页面退出。对只允许一个实例的轮询，还要在启动入口检查已有订阅，按业务需要允许提前停止。

#### 正例

同一组件只持有一个轮询任务。操作按钮在启动与停止间复用，`takeUntilDestroyed` 负责离开组件时的清理，手动停止则立即取消当前订阅。

```ts
import { Component, DestroyRef, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent, interval, type Subscription } from 'rxjs';
import { throttleTime } from 'rxjs/operators';

@Component({
  selector: 'app-metrics-ticker',
  standalone: true,
  template: `
    <section>
      <p>容器宽度：{{ containerWidth() }}px</p>
      <p>心跳计数：{{ ticks() }}</p>
      <button type="button" (click)="polling() ? stopPolling() : startPolling()">
        {{ polling() ? '停止轮询' : '开启轮询' }}
      </button>
    </section>
  `
})
export class MetricsTickerComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef);

  public readonly containerWidth = signal(0);
  public readonly ticks = signal(0);
  protected readonly polling = signal<Subscription | null>(null);

  public constructor() {
    // 合规一：在注入上下文内直接调用无参 takeUntilDestroyed()
    if (typeof window !== 'undefined') {
      fromEvent(window, 'resize')
        .pipe(throttleTime(150), takeUntilDestroyed())
        .subscribe(() => {
          this.containerWidth.set(this.hostElement.nativeElement.clientWidth);
        });
    }

    // 合规二：非 RxJS 外部观察者通过 DestroyRef.onDestroy 精确释放
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          this.containerWidth.set(Math.round(entry.contentRect.width));
        }
      });
      observer.observe(this.hostElement.nativeElement);
      this.destroyRef.onDestroy(() => {
        observer.disconnect();
      });
    }
  }

  public startPolling(): void {
    if (this.polling() || this.destroyRef.destroyed) return;
    // 合规三：事件方法处于注入上下文之外，显式传入预先注入的 this.destroyRef
    const subscription = interval(5000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.ticks.update((count) => count + 1));
    this.polling.set(subscription);
  }

  public stopPolling(): void {
    this.polling()?.unsubscribe();
    this.polling.set(null);
  }
}
```

配合 `tsconfig.json` 中的严格 Angular 编译基线：

```json
{
  "compilerOptions": {
    "strict": true
  },
  "angularCompilerOptions": {
    "strictInjectionParameters": true,
    "strictInputAccessModifiers": true,
    "strictTemplates": true
  }
}
```

#### 反例

每次点击都新建 `interval(5000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(...)`。这些订阅在销毁时都能结束，页面存活期间却会同时执行，连点三次就可能发出三份相同的请求。

```ts
import { Component, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-leaking-ticker',
  standalone: true,
  template: `<p>{{ ticks() }}</p>`
})
export class LeakingTickerComponent implements OnInit {
  public readonly ticks = signal(0);

  public ngOnInit(): void {
    // 违规一：未绑定任何取消逻辑，组件销毁后 interval 订阅永久泄漏并持续触发回调
    interval(1000).subscribe((count) => {
      this.ticks.set(count);
    });
  }

  public startBroken(): void {
    // 违规二：在非注入上下文（普通事件方法）调用无参 takeUntilDestroyed()，运行期抛出 NG0203
    interval(2000)
      .pipe(takeUntilDestroyed())
      .subscribe((count) => {
        this.ticks.set(count);
      });
  }
}
```

#### 例外与检查边界

- **自动管理订阅的声明式 API**：模板中的 `AsyncPipe` 与注入上下文内的 `toSignal()` 内部已绑定销毁清理，无需再手动嵌套 `takeUntilDestroyed()`。
- **有限一次性请求流**：`HttpClient` 单次请求会在响应返回后自动 `complete`，但若存在组件提前销毁后仍执行回调更新状态或产生副作用的风险，仍建议结合 `takeUntilDestroyed(this.destroyRef)` 或 `switchMap` 中止未完成请求。
- **非 Angular 22 主版本**：其他 Angular 主版本的 Node/TypeScript 版本要求应查阅对应版本的官方文档，不直接套用 Angular 22 区间。

- 在正例的组件测试中连续调用两次 `startPolling()`，虚拟时钟推进 5 秒，计数应为 1。调用 `stopPolling()` 后再推进 5 秒，计数仍为 1。重新启动并推进 5 秒后应为 2，销毁组件后继续推进应保持 2。样板中已有的搜索去抖订阅无法代替这组轮询断言。
- **当前校验状态（`partial`）**：本仓库在隔离依赖子项目 `examples/angular/` 中实装了 Angular `22.3.3`、TypeScript `6.0.3`、`angular-eslint@22.8.0` 与 `strictTemplates: true`，并通过 `scripts/verify-examples.mjs` 执行 `lint`、`typecheck`、`test`、`ng build` 及真实 Chromium 交互验证；根仓默认 `npm run lint` 不直接运行 `angular-eslint`。
- **下游工程补充手段与覆盖边界**：下游 Angular 22 工程应将 `ng build` / `ngc`（含 `strictTemplates: true`）纳入 CI 阻断门禁，并结合组件销毁单元测试（调用 `fixture.destroy()` 后推进虚拟时钟确认无后续回调触发）；编译器无法自动拦截所有遗漏的手动 `.subscribe()` 清理，必须结合代码评审与销毁测试兜底。

#### 人工评审要点

- 核对所有手动 .subscribe() 是否绑定 takeUntilDestroyed()（或在非注入上下文中显式传入 this.destroyRef），且无未释放的长生命周期订阅
- 核对 DOM 事件监听、ResizeObserver、setInterval 及第三方实例是否通过 inject(DestroyRef).onDestroy(...) 对称释放
- 核对 tsconfig.json 的 angularCompilerOptions 是否显式开启 strictTemplates: true 与 strictInjectionParameters: true，未降级关闭
- 核对 Angular 22.x 工程的 package.json engines 与开发依赖是否符合官方兼容矩阵（Node ^22.22.3 || ^24.15.0 || ^26.0.0，TypeScript >=6.0.0 <6.1.0）

---

## 第 10 章 Svelte 专项

### FE-SVELTE-001【强制】在 Svelte 5 Runes 模式下使用 $state 与纯净 $derived 建模并禁止混用旧版 $:

- **English**: Model reactive state with $state and pure $derived in Svelte 5 Runes mode without mixing legacy $: syntax
- **Summary**: Use Svelte 5 Runes ($state, $props, and pure side-effect-free $derived/$derived.by) for reactive state and derivations, and never mix Runes with legacy Svelte 4 $: reactive statements or export let in the same component.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Svelte 5.x；场景：Svelte 5 Runes 模式组件的本地响应式状态、属性与派生值声明；跨组件共享响应式模块（.svelte.ts / .svelte.js）及从 Svelte 4 渐进迁移
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-001`、`FE-SVELTE-002`

#### 正文规定

1. **统一采用 Svelte 5 Runes 建模状态与派生**：
   - 新建与已迁移的 Svelte 5 组件及响应式模块（`.svelte.ts` / `.svelte.js`）**必须**使用 `$props()` 声明属性、`$state`（或针对大体积不可变整体替换数据使用 `$state.raw`）声明最小源状态，并使用 `$derived(expr)` 或 `$derived.by(() => { ... })` 表达所有派生状态。
2. **保持 `$derived` / `$derived.by` 纯净无副作用**：
   - `$derived` 与 `$derived.by` 内部**严禁**修改任何其他 `$state` 变量（Svelte 5 运行期会主动抛出 `state_unsafe_mutation` 错误）、发起异步请求、修改 DOM 或原地变更上游数组/对象（如 `items.sort()`）；
   - 需要排序、反转或分组时，必须先基于副本（如 `items.toSorted(...)` 或 `[...items]`）计算并返回新派生值。
3. **严格区分 Runes 模式与旧版模式边界，禁止混用**：
   - 在 Svelte 5 中，一旦组件使用了任意 Rune（`$state`、`$derived`、`$props`、`$effect` 等）或在工程配置（Svelte 独立工程的 `svelte.config.js` 或 SvelteKit 3 的 `vite.config.ts`）开启 `compilerOptions: { runes: true }`，该组件即进入 **Runes 模式**；
   - **严禁**在同一组件内混用 Runes 与 Svelte 4 旧版语法（`export let`、`$: ...` 反应式语句、`$$props`、`$$restProps`、`createEventDispatcher`）；
   - 对存量 Svelte 4 组件执行渐进迁移时，必须以**单组件完整迁移**为最小交付单位，禁止半迁移混写。

#### 正例

```svelte
<script lang="ts">
  export interface RuleSummary {
    readonly id: string;
    readonly title: string;
    readonly priority: number;
  }

  interface Props {
    rules: readonly RuleSummary[];
    onSelect: (ruleId: string) => void;
  }

  // 合规：统一采用 Svelte 5 Runes ($props / $state / $derived / $derived.by)
  let { rules, onSelect }: Props = $props();
  let keyword = $state('');
  let sortAsc = $state(true);

  const normalizedKeyword = $derived(keyword.trim().toLowerCase());

  // 合规：$derived.by 保持纯净无副作用，使用不可变副本排序
  const visibleRules = $derived.by(() => {
    const filtered = rules.filter((item) =>
      item.title.toLowerCase().includes(normalizedKeyword)
    );
    return filtered.toSorted((a, b) =>
      sortAsc ? a.priority - b.priority : b.priority - a.priority
    );
  });
</script>

<section>
  <input type="search" bind:value={keyword} placeholder="筛选规则" />
  <button type="button" onclick={() => (sortAsc = !sortAsc)}>
    排序：{sortAsc ? '升序' : '降序'}（共 {visibleRules.length} 条）
  </button>
  <ul>
    {#each visibleRules as rule (rule.id)}
      <li>
        <button type="button" onclick={() => onSelect(rule.id)}>{rule.title}</button>
      </li>
    {/each}
  </ul>
</section>
```

#### 反例

```svelte
<script lang="ts">
  interface MutableRule {
    id: string;
    title: string;
    priority: number;
  }

  // 违规一：同一组件混用 Svelte 4 旧版 export let 与 Svelte 5 $state Runes
  export let rules: MutableRule[] = [];

  let keyword = $state('');
  let computeCount = $state(0);

  // 违规二：在已启用 Runes 的组件中继续书写旧版 $: 反应式语句
  $: filteredLegacy = rules.filter((item) => item.title.includes(keyword));

  // 违规三：$derived.by 中原地修改入参数组并写入外部 $state（触发 state_unsafe_mutation）
  const impureRules = $derived.by(() => {
    computeCount += 1;
    return rules.sort((a, b) => a.priority - b.priority);
  });
</script>

<p>{filteredLegacy.length} / {impureRules.length} / {computeCount}</p>
```

#### 例外与检查边界

- **渐进迁移期间的存量 Svelte 4 组件**：从 Svelte 4 升级到 Svelte 5 的大型存量项目，在未全局强制 `compilerOptions.runes: true` 的过渡阶段，允许尚未改动的旧组件整文件维持 `export let` 与 `$:` 旧模式；一旦修改该组件引入任意 Rune，必须同步完成整文件迁移。
- **不适用非 Svelte 5 版本**：停留在 Svelte 4 的历史仓库不存在 Runes 语法，应按 Svelte 4 官方文档维护并单独制定升级计划。

- **当前校验状态（`manual-only`）**：本仓库在隔离依赖子项目 `examples/svelte-kit/`（Svelte `5.61.1` + SvelteKit `3.5.2`）中接入了 `svelte-check@4.8.1` 与 `eslint-plugin-svelte@3.24.1` 并通过 `scripts/verify-examples.mjs` 验收；根仓默认 `npm run lint` 不直接检查 `.svelte` 文件，全仓基线仍以人工评审与子项目门禁结合落实。
- **下游工程补充手段与覆盖边界**：下游 Svelte 5 工程应视迁移进度开启 `compilerOptions: { runes: true }`、运行 `svelte-check` 并接入 `eslint-plugin-svelte`；编译器可拦截语法混用及运行期直接状态写入，但难以静态识别通过外部工具函数触发的隐蔽副作用或原地数组排序，仍需结合单元测试与代码评审兜底。

#### 人工评审要点

- 核对所有新建及已迁移 Svelte 5 组件是否统一使用 $props()、$state 与 $derived/$derived.by，未与 export let、$: 或 $$props 混用
- 核对每个 $derived 与 $derived.by 回调是否纯净无副作用，无修改外部 $state、无网络请求、无 DOM 变更，也未原地排序源数组
- 核对大体积只读或整体替换型数据结构（如大列表、不可变表格快照）是否按需使用 $state.raw 避免不必要的深层代理开销
- 核对存量 Svelte 4 迁移 PR 是否做到单组件完整迁移，不存在半迁移状态或遗留失效 $: 块

---

### FE-SVELTE-002【强制】仅在同步外部副作用时使用 $effect 并返回清理函数

- **English**: Use Svelte 5 $effect only for external side effects with teardown cleanup, never for derivable state
- **Summary**: Use Svelte 5 $effect for external systems. Track dependencies synchronously and return teardown for resources and pending work. Derive values with $derived and distinguish pending data from an empty result.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Svelte 5.x；场景：Svelte 5 组件同步原生 DOM、Canvas、观察者、定时器或第三方外部库实例；根据 Rune 状态变化触发可取消的客户端外部请求并释放资源
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SVELTE-001`、`FE-PERF-003`、`FE-ASYNC-001`

#### 正文规定

1. **仅在同步外部系统时使用 `$effect`**：`$effect` 仅在浏览器端运行（SSR 不执行），**必须仅用于**将响应式状态同步到 Svelte 之外的外部系统（原生 DOM 节点/Canvas、`ResizeObserver`/`IntersectionObserver`、定时器、浏览器事件监听、第三方图表/编辑器实例、基于参数变化的客户端异步拉取）。
2. **严禁用 `$effect` 同步可由 `$derived` 表达的状态**：
   - 不得声明一个多余的 `$state` 再在 `$effect` 中根据其他 `$state`/`$props` 赋值更新；
   - 由用户点击、输入提交等显式交互引发的业务操作（如提交表单、保存设置）应直接放在事件处理函数中执行，不得通过改写标记状态再由 `$effect` 间接监听触发。
3. **始终返回对称清理（Teardown）函数**：凡在 `$effect` 内部注册事件监听、定时器、观察者、第三方外部实例或发起异步请求，**必须**在 `$effect` 回调末尾 `return () => { ... }` 释放对应资源并中止未完成请求。Svelte 会在依赖变更重新运行 `$effect` 之前以及组件销毁时自动调用该清理函数。
4. **在同步执行阶段显式读取全部依赖**：`$effect` 只自动追踪**同步执行期间**读取的 Rune 状态；位于 `await` 之后或 `setTimeout`/事件回调内部首次读取的 `$state` 不会被注册为依赖。异步型 `$effect` 必须在函数体顶部同步捕获所需依赖，并在清理函数与提交点结合 `AbortController` 与局部 `cancelled` 标志防乱序写回（参见 `FE-ASYNC-001`）。

#### 正例

下面是客户端按需加载的详情区。首次请求完成前显示“正在加载”，不能先显示“暂无数据”。这个接口约定成功响应必含一条匹配的记录，空对象走契约错误分支。若业务允许查无记录，应另设经过校验的空态。让清理函数从同步回调直接返回，异步工作放在回调内启动。

```svelte
<script lang="ts">
  interface RuleDetail {
    readonly id: string;
    readonly title: string;
  }

  function isRuleDetail(value: unknown, expectedId: string): value is RuleDetail {
    return (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      'id' in value &&
      'title' in value &&
      typeof value.id === 'string' &&
      value.id === expectedId &&
      typeof value.title === 'string' &&
      value.title.trim().length > 0
    );
  }

  let { ruleId, items }: { ruleId: string; items: readonly RuleDetail[] } = $props();

  let detail = $state<RuleDetail | null>(null);
  let loading = $state(true);
  let attempt = $state(0);
  let errorMessage = $state<string | null>(null);
  let containerEl = $state<HTMLElement | null>(null);
  let containerWidth = $state(0);

  // 合规一：纯派生直接用 $derived，绝不放进 $effect
  const totalCount = $derived(items.length);

  // 合规二：外部 ResizeObserver 同步并返回对称 teardown 清理函数
  $effect(() => {
    if (!containerEl || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        containerWidth = Math.round(entry.contentRect.width);
      }
    });
    observer.observe(containerEl);

    return () => {
      observer.disconnect();
    };
  });

  // 合规三：在同步主体顶部读取依赖 ruleId，并通过 AbortController + cancelled 标志返回清理函数
  $effect(() => {
    const targetId = ruleId;
    void attempt; // 同步订阅重试次数，目标不变也能重新加载
    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => controller.abort(), 8_000);

    detail = null;
    loading = true;
    errorMessage = null;

    (async () => {
      try {
        const res = await fetch(`/api/rules/${encodeURIComponent(targetId)}`, {
          signal: controller.signal
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw: unknown = await res.json();
        if (cancelled) return;
        if (!isRuleDetail(raw, targetId)) {
          throw new Error('规则详情返回结构无效或与目标编号不匹配');
        }
        detail = raw;
      } catch {
        if (cancelled) return;
        errorMessage = controller.signal.aborted ? '加载超时' : '详情加载失败';
      } finally {
        clearTimeout(timer);
        if (!cancelled) {
          loading = false;
        }
      }
    })().catch(() => {
      if (!cancelled) {
        loading = false;
        errorMessage = '详情加载失败';
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  });
</script>

<section bind:this={containerEl} data-width={containerWidth}>
  <p>列表总数：{totalCount}</p>
  <p role="status">{loading ? '正在加载详情' : errorMessage ?? detail?.title}</p>
  <button type="button" aria-disabled={loading} onclick={() => {
    if (!loading) attempt += 1;
  }}>重新加载</button>
</section>
```

#### 反例

```svelte
<script lang="ts">
  interface RuleDetail {
    readonly id: string;
    readonly title: string;
  }

  let { ruleId, items }: { ruleId: string; items: readonly RuleDetail[] } = $props();

  let totalCount = $state(0);
  let detail = $state<RuleDetail | null>(null);

  // 违规一：用 $effect 同步本可直接由 $derived 表达的派生状态
  $effect(() => {
    totalCount = items.length;
  });

  // 违规二：缺少清理函数导致监听与定时器不断叠加泄漏
  $effect(() => {
    const targetId = ruleId;
    window.addEventListener('resize', () => {
      console.info('resized', targetId);
    });
    window.setInterval(() => {
      console.info('poll', targetId);
    }, 3000);
  });

  // 违规三：在异步 await 之后才读取 ruleId（依赖丢失），且无取消与过期保护
  $effect(() => {
    void (async () => {
      await Promise.resolve();
      const res = await fetch(`/api/rules/${ruleId}`);
      detail = (await res.json()) as RuleDetail;
    })();
  });
</script>

<p>{totalCount} / {detail?.title}</p>
```

#### 例外与检查边界

- **DOM 提交前测量场景（`$effect.pre`）**：当必须在 DOM 更新前读取滚动偏移或元素高度时（例如消息流自动保持底部锚定），可使用 `$effect.pre`，但仍须遵守不用于派生状态与对称清理约束。
- **服务端渲染阶段**：`$effect` 仅在浏览器执行，在 SSR 阶段完全跳过；首屏 HTML 所需数据必须通过服务端加载层（如 SvelteKit `load`）准备，不能依赖 `$effect` 补救。

- 挂载后切换两次目标，每次等该轮 Effect 执行完再切换。触发一次外部事件，核对仅当前实例响应一次，卸载后响应零次。把目标读取移入事件回调再对照，此时目标变化本身不再触发该 Effect 重跑。额外验证请求失败后用键盘重试，加载期间保留按钮焦点，成功后不残留错误。
- **当前校验状态（`manual-only`）**：本仓库在隔离依赖子项目 `examples/svelte-kit/`（Svelte `5.61.1` + SvelteKit `3.5.2`）中通过 `svelte-check`、`eslint-plugin-svelte` 与 Chromium 实测验证 `$effect` 外部事件监听与清理返回函数；全仓基线仍以人工代码评审与行为测试验收为主。
- **下游工程补充手段与覆盖边界**：下游 Svelte 5 工程应结合组件测试与真实浏览器 Playwright 测试验证依赖快速切换时的过期请求阻断、无重复监听器注册以及组件卸载后的清理执行；静态规则难以全面识别间接派生赋值和异步依赖盲区，必须辅以人工评审。

#### 人工评审要点

- 核对所有 $effect 是否确实在同步外部系统，不存在“在 $effect 中读取状态 A 再写入可由 $derived 直接计算的状态 B”的反模式
- 核对每个创建监听器、定时器、Observer、第三方实例或发起请求的 $effect 是否均返回对称清理函数（teardown）
- 核对异步请求型 $effect 是否在同步主体顶部读取了所有依赖 Rune（未把首次读取藏在 await 或 setTimeout 之后导致依赖丢失）
- 核对异步 $effect 的清理函数是否同时执行 controller.abort() 与局部失效标记置位，保护数据与加载态不被过期响应覆盖

---
