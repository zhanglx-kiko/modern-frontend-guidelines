<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 08-10 Vue、Angular 与 Svelte 专项

> 本切片由《现代前端开发手册（凌霄版）v1.0.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **16** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-VUE-001` | 【强制】 | 08 | 保持 Vue computed 纯净无副作用并遵循单向 Props 与显式 Emits 契约 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-vue `vue/no-side-effects-in-computed-properties`、eslint-plugin-vue `vue/no-mutating-props`、eslint-plugin-vue `vue/no-async-in-computed-properties`） |
| `FE-VUE-002` | 【强制】 | 08 | 在 Vue watch 与 watchEffect 异步副作用中同步注册清理回调并守护状态提交点 | 单元测试 + 浏览器测试 + 人工评审 |
| `FE-VUE-003` | 【推荐】 | 08 | 为 Vue 的整组行节点设置键，按行传递变化的属性 | 静态检查 + 人工评审（eslint-plugin-vue `vue/require-v-for-key`） |
| `FE-VUE-004` | 【推荐】 | 08 | Vue 命名模型由父级初始化，保持回填、清空与提交一致 | 人工评审 |
| `FE-VUE-005` | 【推荐】 | 08 | 在 KeepAlive 停用时暂停仅属于可见页的工作 | 人工评审 |
| `FE-ANG-001` | 【强制】 | 09 | 使用 Angular Signals 与纯 computed() 表达派生状态并避免在 effect() 中级联写状态 | 人工评审 |
| `FE-ANG-002` | 【强制】 | 09 | 通过依赖注入与 DestroyRef 管理订阅与资源释放 | 类型检查 + 浏览器测试 + 人工评审 |
| `FE-ANG-003` | 【推荐】 | 09 | Angular 的 @for 按行身份跟踪，显式处理编辑器重置 | 人工评审 |
| `FE-ANG-004` | 【推荐】 | 09 | Angular 控件用 model 回传值，确认动作单独发出 | 人工评审 |
| `FE-ANG-005` | 【推荐】 | 09 | Angular 查询流切换到最新请求，单次失败后仍可继续 | 人工评审 |
| `FE-ANG-006` | 【强制】 | 09 | Angular 工程必须开启严格模板类型检查 | 类型检查 + 人工评审 |
| `FE-SVELTE-001` | 【强制】 | 10 | 在 Svelte 5 Runes 模式下使用 $state 与纯净 $derived 建模并禁止混用旧版 $: | 人工评审 |
| `FE-SVELTE-002` | 【强制】 | 10 | 仅在同步外部副作用时使用 $effect 并返回清理函数 | 人工评审 |
| `FE-SVELTE-003` | 【推荐】 | 10 | Svelte 用带键 each 保留行实例，用 key 块限定重建区域 | 静态检查 + 人工评审（eslint-plugin-svelte `svelte/require-each-key`） |
| `FE-SVELTE-004` | 【推荐】 | 10 | 只给允许父子同步编辑的 Svelte 属性声明 $bindable | 人工评审 |
| `FE-SVELTE-005` | 【参考】 | 10 | 大批只读数据可用 $state.raw 并整体替换 | 人工评审 |

## 第 08 章 Vue 专项

<a id="fe-vue-001"></a>

### FE-VUE-001【强制】保持 Vue computed 纯净无副作用并遵循单向 Props 与显式 Emits 契约

- **English**: Keep Vue computed properties side-effect free and enforce unidirectional Props with explicit Emits
- **Summary**: Keep Vue 3 computed getters pure without mutating external reactive state or input arrays, never mutate parent props inside child components, and emit state change intents via typed defineEmits or defineModel.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Vue 3.5+；场景：Vue 3 &lt;script setup&gt; 组件中的 computed 派生状态建模；父子组件单向 Props 传入与 defineEmits / defineModel 状态变更回传
- **验证与门禁**：静态检查 + 浏览器测试 + 人工评审（eslint-plugin-vue `vue/no-side-effects-in-computed-properties`、eslint-plugin-vue `vue/no-mutating-props`、eslint-plugin-vue `vue/no-async-in-computed-properties`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-CMP-001`、`FE-CMP-002`、`FE-VUE-002`、`FE-VUE-004`、`FE-REACT-005`

#### 正文规定

1. **保持 `computed` getter 纯净无副作用**：
   - `computed()` 的计算函数必须仅根据其读取的响应式依赖返回派生值，**严禁**在其中发起网络请求、修改 DOM、触发事件或修改其他 `ref`/`reactive` 状态；
   - **严禁**在 `computed()` 内对依赖数组或对象调用原地变更方法（如 `.sort()`、`.reverse()`、`.splice()`、`.push()`）；需要排序或反转时必须先基于浅拷贝（如 `[...props.rules].sort(...)`）计算新数组。
2. **禁止在子组件中直接修改 `props`**：
   - 子组件不得对 `props.foo` 重新赋值，也**不得直接修改对象/数组类型 prop 的内部嵌套属性**（包括将 `v-model` 直接绑定到 `props.filter.keyword`）；
   - 当子组件需要编辑来自父级的对象数据时，必须将编辑态收归为受控回调上报，或在本地显式拷贝为草稿态，待确认后以新对象形式派发给父级。
3. **使用类型化 `defineEmits`（或 `defineModel`）显式声明上行契约**：所有子组件向父组件发出的状态变更意图都必须通过 `defineEmits<{ ... }>()` 声明事件名与载荷类型；受控输入组件若具备天然双向绑定语义，可使用 Vue 3.4+ 的 `defineModel()` 宏替代手写 `modelValue` + `update:modelValue` 样板代码。IME 组字口径（与 `FE-CMP-002`、`FE-REACT-005` 一致）：父级不得逐键变换输入（如 trim/大写）再回写，变换放到失焦或提交时；确需外部同步时，组件跟踪组字状态，组字期间不回写输入框，组字结束后再同步最新外部值。

#### 原因与典型错误后果

Vue 的 `computed` 采用**惰性求值与依赖缓存**机制：只有当被依赖的响应式源变更且有人读取该计算属性时，getter 才会重新执行。如果在 `computed` 里埋入状态写入或异步副作用，会造成：

- **执行时机完全不可预测**：某段业务逻辑会因为模板是否渲染该字段、或开发者在调试工具中查看一次值而意外触发；
- **无限重算或视图滞后**：原地调用 `props.items.sort()` 可能修改父级响应式数组的顺序，使其他视图也跟着变动；
- **状态所有权失控**：子组件悄悄改写 `props.filter.keyword` 虽不会立刻触发 JS 报错（因为修改的是对象引用内部字段），却会导致父组件在未收到任何事件的情况下状态突变，甚至在父组件重新传入新对象引用后覆盖掉子组件未保存的修改。

#### 正例

```vue
<script setup lang="ts">
import { computed } from 'vue';

interface RuleItem {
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
    .sort((a, b) => a.priority - b.priority);
});

// 父级收到 update:keyword 后不得逐键变换再回写（组字期回写打断 IME）；变换放失焦/提交
function handleKeywordInput(event: Event): void {
  if (event.target instanceof HTMLInputElement) {
    emit('update:keyword', event.target.value);
  }
}
</script>

<template>
  <section>
    <label>关键字<input type="search" :value="props.keyword" @input="handleKeywordInput" /></label>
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
- **`defineModel()` 宏**：`defineModel()` 自 Vue 3.4+ 可用（本章样板以 3.5.x 为准），它返回可写的 ModelRef、赋值经 `update:*` 事件同步父级；使用它声明受控双向绑定不属于违反单向数据流，因为底层依然遵循 `props` 下行、事件上行的协议（不是只读 prop）。
- **性能敏感的本地临时集合**：在 `computed` 内部新创建的局部 `Map`/`Set`/数组上做组装操作属于局部纯计算，不受禁止原地变更的限制。

- **静态检查（`static`）**：本仓 `eslint.config.mjs` 已接入 `eslint-plugin-vue` 10.13.0 与 `vue-eslint-parser` 10.5.1，启用 `vue/no-side-effects-in-computed-properties: 'error'`、`vue/no-mutating-props: 'error'` 与 `vue/no-async-in-computed-properties: 'error'`，并通过 `fixtures/lint/` 三对正反例 `.vue` 夹具及 `examples/vue-nuxt/` 生产路径核对持续验证。
- **真实浏览器样板与人工评审边界（`browser` / `manual`）**：`scripts/verify-examples.mjs` 在真实 Chromium 中运行 Vue 3.5 + Nuxt 4.7 样板并执行 `vue-tsc` 严格类型检查；静态插件难以追踪被传入外部工具函数后间接修改的深层对象 prop，也无法识别 `computed` 内调用带隐蔽副作用的辅助方法，仍须通过单元测试与代码评审兜底。

#### 依据与边界

- FRAMEWORK · Vue.js Official Guide — Computed Properties（2026-12-27）。Vue 3.5+ 官方 Computed Properties 指南明确规定 computed getter 必须纯净无副作用，不得在其中发起异步请求、操作 DOM 或修改其他响应式状态，也不应原地修改依赖数组。 本条属于 Vue 响应式系统与单文件组件设计契约，不冒充 ECMAScript 语言标准。
- FRAMEWORK · Vue.js Official Style Guide（2026-12-27）。Vue 风格指南以四级优先级组织建议，但单向数据流不在其 Priority A（Essential）清单内（该清单为多词组件名、详细 prop 定义、keyed v-for、避免 v-if 与 v-for 同用、组件样式作用域、私有属性名）；本条不借风格指南优先级支撑强制等级，单向数据流契约以下面的 Props 指南 One-Way Data Flow 为准。 不把风格等级映射为运行时约束，也不把未列入 Priority A 的约定说成最高优先级。当前契约以下列 Props 与组件模型文档为准。
- FRAMEWORK · Vue — Props（2026-12-27）。Props 单向下行，子级仍可能通过共享引用修改对象内部字段。 对业务组件禁止隐式改写嵌套字段是本手册的约束，框架并不深度冻结对象。
- FRAMEWORK · Vue Guide — Component v-model（2026-12-27）。命名模型展开为同名 prop 和 update 事件。 适用于支持 defineModel 的组件，详见 FE-VUE-004。
- TOOL · eslint-plugin-vue — vue/no-mutating-props（2026-12-27）。vue/no-mutating-props 检查可识别的 prop 修改。 不能证明所有外部工具函数都保持入参不变。
- TOOL · eslint-plugin-vue — vue/no-side-effects-in-computed-properties（2026-12-27）。eslint-plugin-vue 10.x 提供 vue/no-side-effects-in-computed-properties 规则，可在 .vue 单文件组件中拦截典型静态违规。 静态规则仅能识别直接赋值与常见原地变更，无法完全追踪经由工具函数间接修改深层对象 props 或隐蔽外部副作用，仍需评审与测试补充。

#### 人工评审要点

- 核对所有 computed() getter 内部是否仅做纯计算，无异步请求、DOM 操作、其他 ref/reactive 写入，也无 .sort()/.reverse()/.splice() 等原地变更
- 核对子组件是否修改了 props 的顶层字段或嵌套对象/数组字段（含 v-model 直接绑定到 props.xxx 属性的隐蔽违规）
- 核对所有子向父通信是否通过显式类型化 defineEmits<{ ... }>()（或受控表单场景下的 defineModel()）声明，无未声明事件名
- 核对可写 computed（含 get/set）是否仅修改其明确归属的源状态，不存在跨模块隐蔽联动写入

---

<a id="fe-vue-002"></a>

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
   - **Vue 3.0–3.4 及跨版本复用模块**：**必须独立成模块**，禁止在同一文件中静态导入 `onWatcherCleanup`（旧版 `vue` 无此导出会导致打包或运行期失败），应改用回调参数 `onCleanup`（`watch(source, (newVal, oldVal, onCleanup) => ...)` 或 `watchEffect((onCleanup) => ...)`）；`watchEffect` 没有显式 source、首参即 `onCleanup`，依赖靠运行期自动追踪，清理注册时机与 `watch` 同理（首个 `await` 前）；
   - **官方语义与凌霄版约束界定**：Vue 官方说明 `onCleanup` 参数绑定在侦听器实例上，不受 `onWatcherCleanup` 的同步上下文技术限制；但**凌霄版工程规约要求 `onCleanup` 同样必须在第一个 `await` 之前同步注册**，否则当侦听器在首次 `await` 挂起期间重跑或卸载时，清理函数尚未登记将导致旧请求无法中止。
3. **在全部异步提交点守卫过期状态，并对外部响应执行运行期校验**：
   - 仅在 `await fetch(...)` 之后检查 `active` 是不够的——若旧请求 A 已收到响应头并进入 `await res.json()` 挂起阶段，期间用户切换至 B 且 B 率先完成，随后 A 的 `res.json()` 完成时若未再次检查 `active`，旧数据仍会覆盖当前选中 B；
   - **必须在每次 `await` 之后（含响应头与响应体读取/解析完成后的提交点）与 `catch` 分支校验 `active`；`finally` 中的状态写入（如关闭 `loading`）同样须校验 `active`，而 `clearTimeout` 等幂等资源释放可无条件执行**，且以 `unknown` 接收 JSON 载荷并通过运行期类型守卫核验字段类型与 `parsed.id === nextId`（协同遵守 `FE-ASYNC-001`、`FE-API-001` 与 `FE-TS-002`），严禁直接 `as RuleDetail`。

4. **目标不变也要有截止时间**。普通 JSON 请求从发起到读完响应体共用一个截止时间。超时中止请求并提示可重试，切换目标和卸载则只清理资源。以下两个独立模块均可调用 `retry()` 重试当前目标，示例的 8 秒是工程取值。
5. **分别核对侦听器和每次请求的寿命**。在 `setup()` 或 `<script setup>` 同步阶段创建侦听器，数据未就绪时用条件控制回调。普通定时器回调里另建的侦听器不会自动绑定原组件。确需延迟创建时，销毁逻辑要能取消尚未执行的创建任务，并对已经创建的侦听器调用其返回的停止函数。单次请求的清理回调只负责本次执行持有的资源。

#### 原因与典型错误后果

在路由详情页或联想搜索中，用户连续快速切换目标 ID 时，前一次 `watch` 触发的异步请求往往尚未完成：

- **响应体延迟阶段漏检导致旧请求覆盖当前视图**：请求 A 返回响应头后在 `res.json()` 流读取阶段滞后，用户切到 B 且 B 渲染完成后 A 才解析完 JSON；如果在 `res.json()` 后漏检 `active`，当前选中 B 却会错误展示 A；
- **旧版兼容模块混入 `onWatcherCleanup` 静态导入**：在需要支持 Vue `3.0–3.4` 的公共包中静态导入 `onWatcherCleanup`，会直接在旧版宿主构建或运行时报错；
- **无运行期校验的 `as` 断言污染响应式状态**：后端返回异常结构（如 `id: false`、`title: 47`）时，直接 `(await res.json()) as RuleDetail` 会让非法字段畅通进入组件状态并引发模板错乱；
- **清理漏配导致监听器与定时器泄漏**：`watch` / `watchEffect` 重跑或组件卸载时未释放旧句柄，持续累积内存与幽灵回调。

#### 正例

在组件初始化时同步调用下面任一组合式函数，先传入值为 `null` 的 `ruleId`。初始请求就绪后再给这个 ref 赋值。此时侦听器已经随组件登记，等待期间切走也能自动停止。

##### 正例一（独立 Vue 3.5+ 模块：使用 `onWatcherCleanup`）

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

##### 正例二（独立 Vue 3.0–3.4 / 跨小版本兼容模块：使用 `onCleanup` 参数）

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

#### 反例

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

#### 例外与检查边界

- **纯同步无资源分配的侦听器**：若 `watch` 回调内既无异步调用也不持有定时器、事件监听器或外部句柄（如同步更新 `document.title`、一次性焦点移动），无需编写空清理回调。埋点上报常是异步 `fetch`/beacon，不在此例外内：裸发即成悬空异步，须按 `FE-TS-001` 处理拒绝并登记清理。
- **独立并行后台任务**：类似“多文件并发上传”这类不因新任务到来而取消前序任务的场景，应通过显式交互事件与独立任务队列管理，而非用参数监听 `watch` 互相取消。

- 针对延迟初始化，分别在初始 ID 到达前、详情响应体读取中卸载组件。随后改变共享 ID，再放行未完成的任务。检查卸载后新增请求数为零，旧错误和旧数据都没有写入。此项需要在目标组件单独验收。
- **自动化正例实测与样板验证（`partial`）**：`tests/unit/doc-examples.test.ts` 直接从派生产物提取本条两个独立正例代码块并在本仓锁定的 **Vue `3.5.47`** 运行时下实测等头与读体超时、同目标重试、响应体延迟、`A → B`、`A → B → A` 乱序、畸形字段载荷（如 `id: false`、`title: 47`）、目标清空与 `effectScope.stop()` 销毁；同时 `examples/vue-nuxt/` 在真实 Chromium 中验证 `onWatcherCleanup` 清理定时器。
- **未实测版本边界与人工评审**：本仓库**尚未在真实 Vue `3.0–3.4` 旧版运行时中执行**正例二；需发布跨 Vue `3.0–3.4` 公共包的团队须在自身 CI 矩阵中对目标最低 Vue 版本实跑测试，并结合代码评审核对未静态引入 Vue 3.5 专属导出。另注意正例把 `err.message` 写入 `errorMessage` 的前提是这些文案由本模块受控构造（结构无效/HTTP 状态/超时）；未知异常的原文（含内部标识与解析细节）不得直达界面，应换成通用文案并把细节送诊断通道。

#### 依据与边界

- FRAMEWORK · Vue.js Guide — Watchers (Side Effect Cleanup)（2026-12-27）。Vue Watchers 指南说明同步创建的侦听器如何绑定组件，异步回调中另建的侦听器需手动停止。Vue 3.5+ 的 onWatcherCleanup() 必须在侦听器同步执行期间调用，回调参数 onCleanup 绑定到侦听器实例，兼容 Vue 3.0–3.4 且不受该同步上下文限制。 框架清理回调仅保证在重跑或停止时触发清理函数，不能自动阻止已解析但晚到的微任务写回旧状态；要求 onCleanup 亦在首个 await 前注册并校验每个异步提交点属于凌霄版工程规约。
- FRAMEWORK · Vue.js API Reference — Reactivity: Core (onWatcherCleanup)（2026-12-27）。Vue 3.5+ Reactivity Core API 参考确认 onWatcherCleanup 为 Vue 3.5 新增导出；需兼容 Vue 3.0-3.4 的模块不得与 onWatcherCleanup 共用静态导入。 本仓仅在锁定 Vue 3.5.47 环境下自动化实测两套正例写法；Vue 3.0-3.4 历史运行环境未在本仓实机执行。
- OFFICIAL · TypeScript Handbook — Narrowing（2026-12-27）。外部 fetch JSON 响应必须以 unknown 进入并经运行期类型守卫校验字段结构及目标规则 ID 一致性，禁止直接 as RuleDetail 跳过校验（协同 FE-TS-002 / FE-API-001）。 类型守卫须在每次异步等待后且确认本次请求仍有效时再提交到响应式状态。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版要求在所有异步侦听器中同步登记清理（含 Vue 3.0-3.4 的 onCleanup 参数）、在每次 await（包括响应头与 res.json() 响应体解析）之后重新检查有效性，并在 catch/finally 与目标清空/销毁时保护状态一致性。 适用于单视图参数驱动最新结果的侦听场景；并行独立任务（如多文件独立上传）应按独立任务 ID 管理，不套用“新触发即取消旧任务”。

#### 人工评审要点

- 核对侦听器创建时的归属。组件卸载后再改变共享输入，确认没有新请求，已有请求的迟到结果也不能再提交。
- 核对 Vue 3.5+ 模块中调用 onWatcherCleanup() 是否位于侦听器回调函数体的第一个 await 之前（同步阶段），未在异步恢复后或嵌套微任务中调用
- 核对需兼容 Vue 3.0-3.4 的公共包或组件是否位于独立模块且仅使用回调参数 onCleanup，未静态导入 Vue 3.5 专属 API onWatcherCleanup
- 核对异步请求类侦听器是否在 fetch 之后与 res.json() 之后等全部异步提交点均检查 active 失效标志，且对 unknown 载荷执行运行期结构及 ID 匹配校验，未使用 unchecked as 断言
- 核对 catch、finally、目标置空及组件/effectScope 销毁分支均能正确清理资源、避免过期错误覆盖新视图或提前关闭新加载态

---

<a id="fe-vue-003"></a>

### FE-VUE-003【推荐】为 Vue 的整组行节点设置键，按行传递变化的属性

- **English**: Key Vue row groups and pass stable row props
- **Summary**: Key the template when a record renders multiple siblings. Derive row-specific flags in the parent before optimizing large lists.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Vue 3.5.x；场景：一条发货记录渲染标题与包裹编辑器，支持排序、插入与展开
- **验证与门禁**：静态检查 + 人工评审（eslint-plugin-vue `vue/require-v-for-key`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-VUE-001`、`FE-CMP-001`、`FE-PERF-002`、`FE-CMP-003`

#### 正文规定

一条记录渲染多个兄弟节点时，给 `<template v-for>` 自身设置稳定、唯一的 `:key`，键取 string 或 number（不要用 boolean/symbol 充当身份）。列表稳定身份的跨框架口径见 `FE-CMP-003`，本条是其 Vue 落地。单节点循环则给该节点设键。不要把响应式行对象或会随排序改变的下标当成记录身份。

先用纯 `computed` 准备可见记录，再交给模板。频繁切换选中项时，若子组件只需知道自己是否被选中，可在父级逐行派生布尔值，减少不相关行接收的属性变化。

#### 原因与典型错误后果

列表按位置更新时，标题可以正确变成另一单号，浏览器保留的输入内容却还属于上一单。用整行对象作键又会在刷新重新构造对象时丢掉所有行实例。

#### 正例

每个包裹有固定 `parcelId`，`PackingNote` 内部维护本次装箱备注。以下为节选：`visibleParcels`、`currentId` 与 `PackingNote` 由调用方提供。

```vue
<template>
  <section aria-label="待发货">
    <template v-for="parcel in visibleParcels" :key="parcel.parcelId">
      <h3>{{ parcel.label }}</h3>
      <PackingNote :parcel-id="parcel.parcelId" :active="parcel.parcelId === currentId" />
    </template>
  </section>
</template>
```

#### 反例

```vue
<template>
  <section aria-label="待发货">
    <template v-for="(parcel, index) in visibleParcels" :key="index">
      <h3>{{ parcel.label }}</h3>
      <PackingNote :parcel-id="parcel.parcelId" :active="parcel.parcelId === currentId" />
    </template>
  </section>
</template>
```

#### 例外与检查边界

固定展示、不包含交互和临时状态的短文本列表可以按位置渲染。跨分页保留编辑要另存草稿。大列表若瓶颈是节点总量，稳定属性无法减少节点数，需另行评估分页或虚拟化对焦点和查找的影响。

为第二件包裹输入备注，再以全新对象逆序替换列表。核对这件包裹的编号、标题、备注与提交目标仍一致。在同一批数据下切换当前项，通过组件更新记录判断是否值得优化，不能仅凭总行数认定卡顿。静态检查只覆盖缺键一片：`vue/require-v-for-key` 已启用（覆盖标 `partial`），键是否稳定唯一仍靠评审。

#### 依据与边界

- FRAMEWORK · Vue Guide — List Rendering（2026-12-27）。无键列表默认就地更新。有多个并列节点时，键放在承载 v-for 的 template 上。 稳定键解决同级关联，无法恢复已经卸载的草稿。
- FRAMEWORK · Vue Guide — Performance（2026-12-27）。子组件接收的 props 尽量稳定可以减少不相关更新。 按行派生布尔值适用于只关心自身选中态的子组件。

#### 人工评审要点

- 一个记录对应几个兄弟节点？用户编辑的值和展开按钮能否跟着记录一起移动？

---

<a id="fe-vue-004"></a>

### FE-VUE-004【推荐】Vue 命名模型由父级初始化，保持回填、清空与提交一致

- **English**: Initialize named Vue models in the parent
- **Summary**: Match the v-model argument to the prop and update event. Avoid child-only defaults when the parent can still hold an undefined value.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Vue 3.5.x；场景：新增和编辑共用的筛选栏、商品编码或邮编输入
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-VUE-001`、`FE-UX-002`、`FE-CMP-002`、`FE-CMP-004`

#### 正文规定

希望输入和父表单逐次同步时，在父级给每个命名模型一个符合契约的初始值。子级用同名 `defineModel`，或显式声明同名 prop 与 `update:` 事件。邮编、货号等含前导零的标识按字符串编辑。清空时传回约定的空值，转换为接口表示的工作留给提交层。

需要先预览再确认的控件应独立保存临时输入，用明确的确认事件提交。不要把整条记录做双向绑定再直接改嵌套字段。受控值/初始值/草稿的跨框架口径见 `FE-CMP-004`，本条的默认值脱节是其 Vue 形态。

修饰符不要想当然：原生元素上 `.trim` / `.number` / `.lazy` 由 Vue 自动应用；写在组件上（如 `v-model:code.trim`）时，修饰符只被递交到子级——`defineModel` 的第二个返回值即修饰符对象（如 `const [code, codeModifiers] = defineModel('code', { set: (v) => (codeModifiers.trim ? v.trim() : v) })`），子级不实现就不会生效；`.lazy` 在组件上也不会自动把同步时机改成 `change`，何时 emit 由子级决定。组件契约里写明支持哪些修饰符，不支持的不要让父级误以为已生效。

#### 原因与典型错误后果

子级补上默认邮编后，界面像是已填写，父级可能仍是 `undefined`。用户不触碰控件就保存，提交值与眼前文本不一致。

#### 正例

父页把空串定义为尚未填写。

```vue
<!-- AddressForm.vue -->
<script setup lang="ts">
import { ref } from 'vue';
import PostalField from './PostalField.vue';

const postalCode = ref('');
</script>

<template>
  <PostalField v-model:code="postalCode" />
</template>
```

子组件 `PostalField.vue` 要求调用方传入 `code`。

```vue
<script setup lang="ts">
const code = defineModel<string>('code', { required: true });
</script>

<template>
  <label>邮编<input v-model="code" autocomplete="postal-code" /></label>
</template>
```

#### 反例

父级改为 `ref<string>()`，子级私自提供默认值。首次提交之前没有任何 `update:code` 事件。

```vue
<script setup lang="ts">
const code = defineModel<string>('code', { default: '00100' });
</script>

<template>
  <label>邮编<input v-model="code" /></label>
</template>
```

#### 例外与检查边界

Vue 3.4 以前用 `defineProps` 与 `defineEmits` 配对声明。父表单不读取、也不提交的纯展示型默认提示可用占位文案，不应作为已填写值。

新增页不输入直接提交，核对父级为空并按规则校验。编辑页回填 `00100`，确认前导零仍在。清空后检查父级收到空串，重新回填不触发额外保存。当前样板没有执行这组父子模型测试。

#### 依据与边界

- FRAMEWORK · Vue Guide — Component v-model（2026-12-27）。defineModel 从 Vue 3.4 起可用于命名模型，底层对应同名 prop 和 update 事件。只有子级默认值时可能与父级不同步。 同步显示和提交值是应用约定，框架不会决定空字符串的业务含义。

#### 人工评审要点

- 首次不编辑直接提交与清空后提交的父级值分别是什么？

---

<a id="fe-vue-005"></a>

### FE-VUE-005【推荐】在 KeepAlive 停用时暂停仅属于可见页的工作

- **English**: Pause view-owned work when a Vue KeepAlive instance deactivates
- **Summary**: Pair activation and deactivation for cached views. Start once, release on removal and guard late asynchronous results across reactivation.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Vue 3.5.x；场景：缓存监控页保留筛选条件，但切走后不应继续刷新或监听窗口
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-VUE-002`、`FE-PERF-003`、`FE-ASYNC-001`

#### 正文规定

被 `<KeepAlive>` 缓存的页面，区分组件仍在内存与页面仍可见。只服务当前可见页的监听、轮询和订阅应随 `onActivated` 启动，随 `onDeactivated` 停止。`onDeactivated` 在缓存淘汰/组件卸载时亦会调用，故同一释放逻辑同时覆盖停用与移除，无需再在卸载钩子重复释放同一资源（释放须幂等）。启动和释放都要能重复调用，不要同时在挂载和激活时各建一份。

若订阅会发起请求，停用时还要让旧批次失效：每次激活递增代次计数，响应提交前核对代次未变。再次激活后即使筛选条件相同，也不能仅凭 `active === true` 接收上次的迟到结果。

#### 原因与典型错误后果

切换到其他标签后，缓存组件可能仍未卸载。只在卸载时释放会让隐藏页继续占用资源，回到原页还可能叠加新的订阅。

#### 正例

此组件在 `<KeepAlive>` 缓存中运行，`loadWidth` 由调用方注入。重新激活时先读取当前宽度并监听变化，同时发起一次异步刷新；停用递增代次，迟到结果在提交点被代次守卫挡下。

```vue
<script setup lang="ts">
import { onActivated, onDeactivated, ref } from 'vue';

const props = defineProps<{ loadWidth: () => Promise<number> }>();
const width = ref<number>();
let events: AbortController | undefined;
let generation = 0;

onActivated(() => {
  if (events) return;
  events = new AbortController();
  const current = ++generation;
  const measure = () => {
    width.value = window.innerWidth;
  };
  measure();
  window.addEventListener('resize', measure, { signal: events.signal });
  // 异步批次带代次：停用后迟到的结果在提交点核对代次，旧批次不写回
  props
    .loadWidth()
    .then((loaded) => {
      if (current === generation) width.value = loaded;
    })
    .catch(() => {
      // 刷新失败保留当前宽度；错误呈现由调用方约定，不在此静默改状态
    });
});

onDeactivated(() => {
  generation += 1; // 让在途批次失效，再激活也不能凭 active 接收迟到结果
  events?.abort();
  events = undefined;
});
</script>

<template>
  <p>视口宽度 {{ width ?? '待测量' }}</p>
</template>
```

#### 反例

```vue
<script setup lang="ts">
import { onActivated, onUnmounted, ref } from 'vue';

const width = ref<number>();
let last: AbortController | undefined;
onActivated(() => {
  last = new AbortController();
  window.addEventListener(
    'resize',
    () => {
      width.value = window.innerWidth;
    },
    { signal: last.signal }
  );
});
onUnmounted(() => last?.abort());
</script>
```

#### 例外与检查边界

未放入缓存树的普通页面用挂载与卸载钩子。`v-show` 只切换显示状态，不能依赖激活钩子。若任务在隐藏后仍需运行，应由页面外的拥有者维护并提供退订接口。

在测试中观测宽度值与请求次数（`measure` 是激活回调内的局部闭包，外部数不了它的调用次数）。初次进入、切出、重新进入后分别改变窗口宽度并派发 `resize`：宽度应依次更新、不更新、更新；停用期放行迟到的异步刷新，宽度不得被旧批次改写。超过缓存容量后淘汰该页再派发，宽度不应再变。反例在停用期仍响应，且只能取消最后一份监听。

#### 依据与边界

- FRAMEWORK · Vue Guide — KeepAlive（2026-12-27）。缓存实例移出 DOM 时进入停用状态。激活钩子也在初次挂载时调用，停用钩子也在卸载时调用。 Vue 不会替应用自动暂停全部外部订阅，后台任务寿命按业务划分。
- STANDARD · WHATWG DOM Living Standard — AbortSignal（2026-12-27）。注册事件时传入 signal，信号中止后对应监听器被移除。 不支持该选项的目标环境需保留处理函数并显式解除监听。

#### 人工评审要点

- 重新激活会不会叠加监听，停用期间的结果能否在恢复后误写？

---

## 第 09 章 Angular 专项

<a id="fe-ang-001"></a>

### FE-ANG-001【强制】使用 Angular Signals 与纯 computed() 表达派生状态并避免在 effect() 中级联写状态

- **English**: Express derived state with Angular Signals and pure computed(), avoiding cascading signal writes inside effect()
- **Summary**: Model reactive state in Angular 22 with signal(), input(), and pure memoized computed() (or linkedSignal() when overridable), reserving effect() strictly for synchronizing with non-reactive external APIs rather than cascading signal writes.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript（TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0)）；组件框架：Angular 22.x；场景：Angular 组件、指令与服务中的响应式状态与派生值建模；将 Signals 状态同步到浏览器存储、Canvas、日志或第三方非响应式库
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-001`、`FE-ANG-002`、`FE-ANG-006`

#### 正文规定

1. **以最小权威 `signal()` 搭配纯 `computed()` 建模状态**：
   - 组件与服务应仅将无法推导的源数据存为 `signal()`（或组件 `input()`），在 Signals 模型内需要共享或缓存的同步筛选结果、聚合计数和视图映射使用纯 `computed()` 声明。简单模板表达式可以直接读取，已有表单校验状态不必再镜像一份；
   - `computed()` 的计算函数必须保持纯净无副作用，禁止在其中发起异步请求、修改 DOM、调用 `.set()`/`.update()` 写入其他 signal 或原地修改源数组（如 `.sort()`）。
2. **禁止在 `effect()` 中无保护写入状态造成级联更新**：
   - 不得为了“把信号 A 的变化同步给信号 B”而编写 `effect(() => this.b.set(derive(this.a())))`；
   - 若某状态需要随源信号变化自动重置、同时又允许用户局部修改（例如切换分类后默认选中第一条，但用户可切换选中项），应使用 `linkedSignal()` 表达，而不是在 `effect()` 中手动 `.set()`；
   - 严禁多个 `effect()` 互相读写彼此监听的信号形成循环调度。
3. **将 `effect()` 严格限定于非响应式外部世界同步并注册清理**：
   - `effect()` 仅用于把 Signals 状态同步至无法感知 Signals 的外部 API（如 `localStorage`、原生 DOM/Canvas 绘图、第三方图表/编辑器实例、受控审计日志）；
   - 若 `effect()` 创建了定时器、监听器或外部资源，必须通过 `effect((onCleanup) => { ... onCleanup(() => { ... }); })` 注册对称清理函数。
4. **封装写权限与不可变更新**：服务内维护的 `WritableSignal` 应声明为 `private readonly`，通过 `.asReadonly()` 向组件暴露只读视图；更新对象/数组信号时通过 `.set()` 或 `.update()` 返回新引用，确保变更检测与相等性判定可预测。`.asReadonly()` 隐藏写入方法，但不深度冻结对象。对含数组的服务还要限制元素的修改入口。

#### 原因与典型错误后果

Angular `computed()` 是**惰性求值且带依赖记忆化**的同步派生图节点：仅当被读取且上游依赖真正发生变化时才重新计算，读取点始终能看到一致的最新值。

反之，在 `effect()` 中写入其他可写 signal 会破坏单向派生拓扑，带来一系列隐蔽问题：

- **额外变更检测周期与中间撕裂态**：用 `effect()` 再次写入状态可能让两次读取跨越不同的更新阶段，额外触发计算，测试也容易依赖调度时机；
- **级联更新与无限循环**：信号 A 驱动 `effect` 改写信号 B，信号 B 又触发另一处 `effect` 回写信号 A，轻则性能雪崩，重则直接死循环阻塞主线程；
- **隐藏写路径难以追踪**：服务把可写 signal 直接公开给多个组件任意 `.set()`，会彻底破坏状态归属与可调试性。

#### 正例

```ts
import {
  Component,
  computed,
  effect,
  inject,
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
  template: `
    <p>匹配规则：{{ filteredRules().length }} 条，当前选中：{{ selectedRuleId() ?? '无' }}</p>
  `
})
export class RuleBoardComponent {
  private readonly store = inject(RuleFilterStore);
  public readonly rules = input.required<readonly RuleEntry[]>();
  // 只读视图来自 store，组件内不另维护公开可写 keyword；写入走 store.setKeyword()
  public readonly keyword = this.store.keyword;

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
    // 在浏览器向外部监听方通知公开的匹配数量，销毁或输入变化时取消未发送的通知
    effect((onCleanup) => {
      if (typeof window === 'undefined') return;
      const count = this.filteredRules().length;
      const timer = globalThis.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('rule-count', { detail: count }));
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
  template: `<p>{{ filteredRules().length }} / {{ brokenSorted().length }}</p>`
})
export class UnsafeRuleBoardComponent {
  public readonly rules = input.required<MutableRule[]>();
  public readonly keyword = signal('');

  // 违规一：维护可通过 computed 直接推导的冗余 writable signal
  public readonly filteredRules = signal<MutableRule[]>([]);
  public readonly auditReads = signal(0);

  // 违规二：读取 computed 时原地修改输入数组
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

- **当前校验状态（`manual-only`）**：`examples/angular/` 已运行独立 Angular 编译和 `angular-eslint`，其中的纯筛选和实际界面不等于本条正例的自动覆盖。单独验证选择第二行后刷新，若该行仍在，应保留选择。再删除该行，应选择首行，清空列表后为 `null`。
- **下游工程补充手段与覆盖边界**：下游 Angular 22 工程应结合组件单元测试验证 `computed()` 纯度、`linkedSignal()` 重置行为与 `effect()` 调用次数，不得依赖旧版 `allowSignalWrites` 兼容选项（该选项自 Angular 19 起已弃用为无操作，22 下不要再写）；静态分析难以发现通过间接服务方法在 `effect()` 内部触发的跨模块信号写入，仍须依靠架构评审与单测兜底。

#### 依据与边界

- FRAMEWORK · Angular Official Docs — Signals Overview（2026-12-27）。Angular 22 官方 Signals 指南明确说明 computed() 是惰性求值且带记忆化的纯派生信号，effect() 应仅用于向非响应式外部 API 同步副作用，而不应用于同步本可派生的状态。 本条适用于 Angular Signals 响应式模型，不替代 RxJS 在复杂异步事件流、重试/背压或防抖节流中的定位。
- FRAMEWORK · Angular — Dependent state with linkedSignal（2026-12-27）。linkedSignal 的计算函数能取得源数据与前一次的选中值。 选择失效后按本例约定回到第一行，空列表不选中。
- FRAMEWORK · Angular — Effects（2026-12-27）。需要连接非响应式 API 时可用 effect，并通过 onCleanup 释放外部资源。 数据传播优先使用派生值，不以 effect 的执行时刻保证同步顺序。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版禁止在 effect() 中无保护写入其他可写 signal 造成级联更新或循环重算，并要求服务对外以 asReadonly() 封装写边界。 属于 Angular 工程架构强制治理约束，允许在明确需要“源变更重置且局部可覆写”时使用 linkedSignal() 替代手写 effect 同步。

#### 人工评审要点

- 核对所有可由现有 signal/input 推导的展示值是否使用纯 computed()，不存在额外定义冗余 writable signal 再由 effect() 同步写入的写法
- 核对每个 computed() 计算函数是否纯净无副作用，且未原地修改源数组或源对象
- 核对所有 effect() 是否仅面向非响应式外部系统（如 localStorage、DOM/Canvas、第三方 SDK），且内部持有外部句柄时是否使用 onCleanup 注册清理函数
- 核对共享服务中的可写 signal 是否通过 .asReadonly() 对外暴露只读视图，写操作收敛在不可变更新方法中

---

<a id="fe-ang-002"></a>

### FE-ANG-002【强制】通过依赖注入与 DestroyRef 管理订阅与资源释放

- **English**: Manage subscription and resource teardown with Dependency Injection and DestroyRef
- **Summary**: Bind subscriptions to the owning Angular scope with DestroyRef and takeUntilDestroyed. Guard repeated starts separately. Strict template checking is FE-ANG-006; the Angular 22 toolchain matrix is FE-ENG-001.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build / ssr / client-runtime；语言：typescript（TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0)）；组件框架：Angular 22.x；场景：Angular 组件、指令与非根服务中的 RxJS Observable 订阅与浏览器资源释放；Angular 22 工程的依赖注入上下文与订阅生命周期管理
- **验证与门禁**：类型检查 + 浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-PERF-003`、`FE-ANG-001`、`FE-TS-002`、`FE-ANG-006`、`FE-ENG-001`

#### 正文规定

1. **绑定宿主销毁生命周期释放全部订阅与外部资源**：
   - 消费 RxJS `Observable` 时，优先在模板中使用 `AsyncPipe` 或在注入上下文中使用 `toSignal()`（由框架自动管理订阅与销毁）；
   - 确需手动调用 `.subscribe()` 时，**必须**通过 `@angular/core/rxjs-interop` 的 `takeUntilDestroyed()` 绑定组件/指令/服务销毁周期；
   - **严格区分注入上下文**：在字段初始化器或 `constructor` 等注入上下文内可直接调用无参 `takeUntilDestroyed()`；若在 `ngOnInit`、事件回调或异步回调等**非注入上下文**中订阅，**必须**预先在类字段中通过 `private readonly destroyRef = inject(DestroyRef)` 获取句柄，并显式传入 `takeUntilDestroyed(this.destroyRef)`；
   - 对于非 RxJS 资源（`ResizeObserver`、原生 `addEventListener`、`setInterval`、第三方实例），必须通过 `this.destroyRef.onDestroy(() => { ... })` 注册对称清理函数（协同遵守 `FE-PERF-003`）。
2. **优先使用 `inject()` 声明依赖**（LX 工程约定，见来源边界）：在组件、指令、守卫与服务中优先通过 `inject()` 函数在注入上下文中获取依赖，保持泛型类型完整推导并减少继承链构造器样板。
3. **按资源实际寿命选作用域**。页面离开就应停止的工作要绑定该组件的 `DestroyRef`。根服务自身的销毁时机通常晚于页面退出。对只允许一个实例的轮询，还要在启动入口检查已有订阅，按业务需要允许提前停止。

#### 原因与典型错误后果

- **遗漏取消订阅导致内存泄漏与幽灵回调**：组件销毁后，如果对共享服务 `Subject`、`Router.events` 或 `interval()` 的订阅未解除，订阅闭包会持续持有组件实例与 DOM 引用无法被 GC 回收；用户每次进出页面都会叠加一份新订阅，触发重复接口请求或操作已销毁视图。
- **在非注入上下文误用无参 `takeUntilDestroyed()`**：在 `ngOnInit` 或按钮点击事件中直接写 `takeUntilDestroyed()` 会在运行期抛出 `NG0203`（`inject() must be called from an injection context`）错误导致功能中断。

#### 正例

同一组件只持有一个轮询任务。操作按钮在启动与停止间复用，`takeUntilDestroyed` 负责离开组件时的清理，手动停止则立即取消当前订阅。

```ts
import { Component, DestroyRef, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent, interval, type Subscription } from 'rxjs';
import { throttleTime } from 'rxjs/operators';

@Component({
  selector: 'app-metrics-ticker',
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

#### 反例

每次点击都新建 `interval(5000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(...)`。这些订阅在销毁时都能结束，页面存活期间却会同时执行，连点三次就可能发出三份相同的请求。

```ts
import { Component, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-leaking-ticker',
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
- **严格模板与版本矩阵**：`strictTemplates` 基线见 `FE-ANG-006`，Angular 22.x 工具链兼容矩阵见 `FE-ENG-001`，本条不重复规定。

- 在正例的组件测试中连续调用两次 `startPolling()`，虚拟时钟推进 5 秒，计数应为 1。调用 `stopPolling()` 后再推进 5 秒，计数仍为 1。重新启动并推进 5 秒后应为 2，销毁组件后继续推进应保持 2。样板中已有的搜索去抖订阅无法代替这组轮询断言。
- **当前校验状态（`partial`）**：本仓库在隔离依赖子项目 `examples/angular/` 中实装了 Angular `22.3.3`、TypeScript `6.0.3` 与 `angular-eslint@22.8.0`，并通过 `scripts/verify-examples.mjs` 执行 `lint`、`typecheck`、`test`、`ng build` 及真实 Chromium 交互验证；根仓默认 `npm run lint` 不直接运行 `angular-eslint`。
- **下游工程补充手段与覆盖边界**：下游 Angular 22 工程应将 `ng build` / `ngc` 纳入 CI 阻断门禁，并结合组件销毁单元测试（调用 `fixture.destroy()` 后推进虚拟时钟确认无后续回调触发）；编译器无法自动拦截所有遗漏的手动 `.subscribe()` 清理，必须结合代码评审与销毁测试兜底。

#### 依据与边界

- FRAMEWORK · Angular Official Docs — DestroyRef API（2026-12-27）。Angular 22 官方 DestroyRef API 文档规定可通过 inject(DestroyRef) 与 destroyRef.onDestroy(...) 将 DOM 监听、Observer、定时器与 AbortController 等非 RxJS 资源绑定到宿主销毁周期自动清理。 适用于 Angular 依赖注入管理的组件、指令与非根服务；应用级 providedIn: root 单例仅在应用销毁时触发 DestroyRef。
- FRAMEWORK · Angular Official Docs — takeUntilDestroyed (@angular/core/rxjs-interop)（2026-12-27）。Angular takeUntilDestroyed 在对应上下文销毁时完成数据流。可在注入上下文内省略参数，普通事件回调等注入上下文之外的调用需传入已有的 DestroyRef。 仅适用于 RxJS Observable 订阅清理；模板 AsyncPipe 与 toSignal() 已内置销毁绑定。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版要求优先 inject() 声明依赖，并同时处理订阅泄漏与同一任务重复启动。是否允许多个独立任务并行由业务决定。inject() 优先为 LX 工程约定：来源登记尚无对应 Angular 官方条目（takeUntilDestroyed 来源仅支撑注入上下文区分），补登记前不得冒充官方要求。严格模板检查见 FE-ANG-006。 适用于 Angular 依赖注入管理的组件、指令与服务；应用级单例的销毁时机见例外条件。

#### 人工评审要点

- 核对所有手动 .subscribe() 是否绑定 takeUntilDestroyed()（或在非注入上下文中显式传入 this.destroyRef），且无未释放的长生命周期订阅
- 核对 DOM 事件监听、ResizeObserver、setInterval 及第三方实例是否通过 inject(DestroyRef).onDestroy(...) 对称释放

---

<a id="fe-ang-003"></a>

### FE-ANG-003【推荐】Angular 的 @for 按行身份跟踪，显式处理编辑器重置

- **English**: Track Angular @for views by row identity and reset editors explicitly
- **Summary**: Track an immutable, unique line ID. Do not rely on mutating a tracked property to recreate a child editor.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript（TypeScript 6.0 / ES2022+）；组件框架：Angular 22.x；场景：订单明细中多行属于同一商品，允许重排、复制与服务端回填
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ANG-001`、`FE-CMP-001`、`FE-UX-002`

#### 正文规定

用 `@for` 渲染动态明细时，为每条明细提供唯一且稳定的跟踪字段。同一商品可以有多条记录，不能把商品编号当作行号。新建行在加入草稿时分配一次本地键，服务端回填的持久 ID 存在另一字段，复制行则分配新键。

切换编辑目标时由父级显式提供新值，或由编辑器按行身份（`lineKey`）变化处理草稿；同 `lineKey` 换新对象引用（服务端回填、列表刷新重构）不算换行，不得重置编辑中的草稿。不要原地改变跟踪字段来强制销毁并重建组件。

#### 原因与典型错误后果

重复的键会使多行对应同一身份。按对象引用跟踪时，接口重新构造整批记录又可能导致整表重建。若指望改跟踪字段或构造器重跑来清空草稿，行视图被复用时校验错误与旧草稿可能残留，因此重置必须显式处理（见正例）。

#### 正例

`lineKey` 在创建行时确定，`lineId` 可在首次保存后回填。

```html
@for (line of lines(); track line.lineKey) {
<app-quantity [line]="line" (changed)="edit(line.lineKey, $event)" />
} @empty {
<p>尚未添加明细</p>
}
```

编辑器按行身份（`lineKey`）显式重置草稿与校验，不靠 track 字段变化或构造器重跑，也不以对象引用为源——父级同 key 换新对象时草稿保留：

```ts
// app-quantity 内部（片段）：lineKey 变化时草稿回到新行值、校验清空
readonly line = input.required<Line>();
// 以 lineKey 为源：同 key 换新对象不重置，只有真正换行才回到新行值、清校验。
// computation 里用 untracked 读当前行值，避免 line 引用变化本身触发重算。
readonly draft = linkedSignal({
  source: () => this.line().lineKey,
  computation: () => untracked(() => this.line().quantity)
});
readonly error = linkedSignal({
  source: () => this.line().lineKey,
  computation: () => null as string | null
});
```

#### 反例

```html
@for (line of lines(); track line.productId) {
<app-quantity [line]="line" (changed)="edit(line.productId, $event)" />
}
```

#### 例外与检查边界

只展示固定列名的集合可用 `$index`。若关闭编辑器应丢弃输入，应先完成离开确认，再主动清除草稿和校验结果。

同一商品按两个仓库添加两行，各输入不同数量。交换顺序后保存，记录服务端返回新 ID 时的行组件与焦点。确认第二个仓库仍获得自己的数量，再复制一行，编辑副本不改变原行。需在业务模板运行。

#### 依据与边界

- FRAMEWORK · Angular — Control flow（2026-12-27）。@for 使用 track 对应数据与视图，track 表达式决定行身份。不要依赖改 track 字段来重建视图：本条不断言对象引用不变而跟踪字段改变时的复用行为，重置一律显式处理。 用稳定的行级标识和显式重置约定是应用设计。不要把 @for 的行为套到旧 \*ngFor。

#### 人工评审要点

- 草稿行保存后是否换了键？复制行能否得到独立的行标识？
- 父级以同 lineKey 换新对象（服务端回填、列表重构）时，编辑中的草稿与校验是否被误重置？$index 例外是否只用于固定集合？

---

<a id="fe-ang-004"></a>

### FE-ANG-004【推荐】Angular 控件用 model 回传值，确认动作单独发出

- **English**: Use Angular model for editable values and a separate output for confirmation
- **Summary**: Bind a writable signal directly to a model input. Keep immediate value changes distinct from commands that require confirmation.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript（TypeScript 6.0 / ES2022+）；组件框架：Angular 22.x；场景：分页器、数量步进器和需要二次确认的操作
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ANG-001`、`FE-CMP-002`、`FE-API-002`

#### 正文规定

子组件能直接调整当前值时，可用 `model` 声明该值。父组件若持有可写信号，在双向绑定中传信号本身。普通单向输入仍读取其当前值。需要确认的写入使用明确的动作输出，避免将模型的每次变化都解释为提交。

`model` 已提供对应的 `Change` 输出，不要再定义同名事件。若父级需要否决变更，使用只读 `input` 配合表达意图的 `output`，由父级决定新值。

#### 原因与典型错误后果

把读取信号的函数调用放在双向赋值目标，模板编译可能报错。将同一写命令同时接到模型变化和确认按钮，用户仅试调一次数量就已经产生了副作用。

#### 正例

下列控件只改变草稿数量。父组件通过 `<app-count [(quantity)]="draft" (confirmed)="reserve($event)" />` 接入，`draft` 是初值为 1 的可写信号。

```ts
import { Component, model, output } from '@angular/core';

@Component({
  selector: 'app-count',
  template: `
    <button type="button" (click)="increment()">增加一件</button>
    <span>待预留 {{ quantity() }} 件</span>
    <button type="button" (click)="confirmed.emit(quantity())">确认预留</button>
  `
})
export class CountControl {
  readonly quantity = model.required<number>();
  readonly confirmed = output<number>();

  increment(): void {
    this.quantity.update((value) => value + 1);
  }
}
```

#### 反例

这段绑定可以通过模板检查，但调整后再确认会向父级发送两次预留意图。

```html
<app-count [(quantity)]="draft" (quantityChange)="reserve($event)" (confirmed)="reserve($event)" />
```

#### 例外与检查边界

自动保存型控件可以在有效值变化时发起受控保存，需另外处理防重与失败。存量 `@Input` / `@Output` 已满足契约时无需仅为语法重写。

从 1 连续调到 3，父级应为 3，预留次数仍为 0。父级把值改为 2，控件随之显示 2。点击确认一次，只收到一次参数为 2 的命令。再独立验证父级防重及服务端结果。

#### 依据与边界

- FRAMEWORK · Angular — Accepting data with input properties（2026-12-27）。model 允许子组件写入，Angular 自动生成同名加 Change 的输出。双向绑定可直接传入父组件可写信号。 示例约束独立控件契约，不代替 Angular 表单适配器。

#### 人工评审要点

- 一次增减是否引起重复请求？父级程序化重置是否也误发了确认操作？

---

<a id="fe-ang-005"></a>

### FE-ANG-005【推荐】Angular 查询流切换到最新请求，单次失败后仍可继续

- **English**: Switch Angular reads to the latest request and recover inside the inner stream
- **Summary**: Send empty input through switchMap to cancel pending reads. Handle per-request failures inside it and bind teardown to the complete subscription.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript（TypeScript 6.0 / ES2022+）；组件框架：Angular 22.x；场景：只显示最新匹配结果的库存搜索和可清空联想查询
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ANG-002`、`FE-API-001`、`FE-ASYNC-001`

#### 正文规定

当只需要最新读取时，将每次输入都交给 `switchMap`，包括清空。若产品要求输入一变就撤销旧查询，可在新内部流中延迟发起请求。在该流中处理本次失败，将等待、空、失败和已加载状态作为数据传递。把销毁绑定放在切换操作之后，以便连同在途的内部订阅一起解除。

同一个冷请求流有多个订阅者时可能多次发出请求。组件可以只订阅一次，把结果保存在信号里供模板复用。

#### 原因与典型错误后果

在切换前过滤空串，清空就无法取消旧请求。把 `catchError` 放到最外层并返回一次性结果，首次失败后整个输入订阅便结束。屏幕仍能输入，网络面板却没有新查询。

#### 正例

字段放在组件注入上下文中（片段：imports 省略，`HttpClient`/`inject`/`signal`/`Subject` 与 RxJS 操作符按项目实际导入）。`parseRows` 对 `unknown` 做运行时校验，失败时抛错。`SearchState` 区分空闲、加载、失败和已加载，已加载的空数组表示没有匹配。`startWith(loading)` 使加载态在去抖等待期间即显示，这是本例的有意行为；若产品要求去抖后再显示加载，须把 `startWith` 移到延迟之后并同步检查方式。

```ts
type SearchState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; rows: readonly unknown[] };
declare function parseRows(raw: unknown): readonly unknown[];

private readonly http = inject(HttpClient);
private readonly terms = new Subject<string>();
private readonly writableState = signal<SearchState>({ kind: 'idle' });
readonly state = this.writableState.asReadonly(); // 对外只读，写权限不外泄（协同 FE-ANG-001）

constructor() {
  this.terms.pipe(
    switchMap((text): Observable<SearchState> => {
      const q = text.trim();
      if (!q) return of({ kind: 'idle' } as const);
      return timer(200).pipe(
        switchMap(() =>
          this.http.get<unknown>('/api/stock', { params: { q } }).pipe(timeout(8000))
        ),
        map((raw) => ({ kind: 'ready', rows: parseRows(raw) } as const)),
        catchError(() => of({ kind: 'error' } as const)),
        startWith({ kind: 'loading' } as const)
      );
    }),
    takeUntilDestroyed()
  ).subscribe((next) => this.writableState.set(next));
}

search(text: string): void {
  this.terms.next(text);
}
```

#### 反例

```ts
this.terms
  .pipe(
    filter((q) => q.trim().length > 0),
    switchMap((q) => this.http.get('/api/stock', { params: { q } })),
    catchError(() => of([])),
    takeUntilDestroyed()
  )
  .subscribe((rows) => this.show(rows));
```

#### 例外与检查边界

如果产品希望用户输入时仍显示最近一次已确认的结果，应标清其对应条件。并行上传、支付和保存不可仅用切换订阅裁定操作是否完成。示例中的两个时长都要按实际服务预算确定。

用虚拟时钟触发 A 请求，清空后立即核对 A 已取消且界面空闲。触发 B 并返回 500，输入相同 B 重试后返回空数组，应能看见新请求和无匹配状态。最后在 C 读取中销毁，确认 C 被取消。只验证组件销毁后没有报错无法证明取消生效。

#### 依据与边界

- FRAMEWORK · Angular — Making HTTP requests（2026-12-27）。HttpClient 的请求 Observable 在订阅时发出，解除订阅可中止在途操作。类型参数不验证响应。 取消客户端等待不能证明服务端写操作未执行。本条截止时间统一用 RxJS timeout() 操作符实现，不依赖 HttpClient 的 timeout 选项。
- OFFICIAL · RxJS — switchMap（2026-12-27）。switchMap 收到新值后取消上一个内部订阅，只转发最新内部流。 仅适用于旧结果可丢弃的查询。
- OFFICIAL · RxJS — catchError（2026-12-27）。catchError 返回用于替换出错源的流，放置层级决定哪个流会结束。 在单次请求内部恢复属于本场景的设计选择。
- FRAMEWORK · Angular Official Docs — takeUntilDestroyed (@angular/core/rxjs-interop)（2026-12-27）。takeUntilDestroyed 将订阅绑定到指定销毁作用域。 必须选用实际拥有搜索视图的 DestroyRef。

#### 人工评审要点

- 输入清空能否立刻解除旧订阅？一次 HTTP 失败后同一输入框还能继续查吗？

---

<a id="fe-ang-006"></a>

### FE-ANG-006【强制】Angular 工程必须开启严格模板类型检查

- **English**: Enable strict template type checking in Angular projects
- **Summary**: Enable strictTemplates and strictInjectionParameters in angularCompilerOptions together with TypeScript strict mode; do not disable strict template checks to accommodate legacy template errors.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build；语言：typescript（TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0)）；组件框架：Angular 22.x；场景：Angular 22 工程的模板严格编译检查基线
- **验证与门禁**：类型检查 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-ANG-002`、`FE-TS-002`、`FE-ENG-001`

#### 正文规定

1. **强制开启严格模板类型检查**（LX 工程约定，见来源边界）：`tsconfig.json` 中的 `angularCompilerOptions` 必须开启 `strictTemplates: true` 与 `strictInjectionParameters: true`（同时配合 TypeScript `strict: true`），禁止为了迁就旧模板报错而关闭严格模板检查。`strictInputAccessModifiers` 为可选加严，不在本条强制范围内，示例中出现时须注明可选。

工具链版本矩阵（Node/TypeScript/RxJS 兼容范围）见 `FE-ENG-001`；订阅与资源释放见 `FE-ANG-002`。

#### 原因与典型错误后果

- **关闭 `strictTemplates` 放过模板类型缺陷**：若关闭严格模板检查，模板中的空值解引用、错误 `@Input` 类型传入、错写事件载荷类型将在编译期静默通过，最终在线上运行期才暴露为 `TypeError` 或错位渲染。

#### 正例

配合 `tsconfig.json` 中的严格 Angular 编译基线（其中 `strictInputAccessModifiers` 为可选加严，非本条强制项）：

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

```json
{
  "compilerOptions": {
    "strict": false
  },
  "angularCompilerOptions": {
    "strictTemplates": false
  }
}
```

上述反例为迁就旧模板报错关闭严格检查：模板空值解引用与错误输入类型全部静默通过编译。

#### 例外与检查边界

- **纯运行时动态拼接模板**：极少数定制场景下运行时拼接的模板不在编译期模板检查覆盖范围内，须以运行时校验与测试兜底，不得据此关闭全工程严格基线。
- **非 Angular 工程**：本条只约束启用 Angular 编译器（ngc）的工程。

- **当前校验状态（`partial`）**：本仓库在隔离依赖子项目 `examples/angular/` 中实装了 Angular `22.3.3`、TypeScript `6.0.3` 与 `strictTemplates: true`，并通过 `scripts/verify-examples.mjs` 执行构建验证。
- **下游工程补充手段与覆盖边界**：下游 Angular 22 工程应将 `ng build` / `ngc`（含 `strictTemplates: true`）纳入 CI 阻断门禁；核对 `tsconfig.json` 未降级关闭严格选项靠人工评审。

#### 依据与边界

- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版要求开启模板严格类型检查（strictTemplates: true 与 strictInjectionParameters: true）。strictTemplates/strictInjectionParameters 强制开启为 LX 工程约定：来源登记尚无对应 Angular 官方条目，补登记前不得冒充官方要求。 适用于所有启用 Angular 编译器（ngc）的工程；纯运行时动态拼接模板（极少数定制场景）不在编译期模板检查覆盖范围内。

#### 人工评审要点

- 核对 tsconfig.json 的 angularCompilerOptions 是否显式开启 strictTemplates: true 与 strictInjectionParameters: true，未降级关闭

---

## 第 10 章 Svelte 专项

<a id="fe-svelte-001"></a>

### FE-SVELTE-001【强制】在 Svelte 5 Runes 模式下使用 $state 与纯净 $derived 建模并禁止混用旧版 $:

- **English**: Model reactive state with $state and pure $derived in Svelte 5 Runes mode without mixing legacy $: syntax
- **Summary**: Use Svelte 5 Runes ($state, $props, and pure side-effect-free $derived/$derived.by) for reactive state and derivations, and never mix Runes with legacy Svelte 4 $: reactive statements or export let in the same component.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Svelte 5.x；场景：Svelte 5 Runes 模式组件的本地响应式状态、属性与派生值声明；跨组件共享响应式模块（.svelte.ts / .svelte.js）及从 Svelte 4 渐进迁移
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-001`、`FE-SVELTE-002`

#### 正文规定

1. **统一采用 Svelte 5 Runes 建模状态与派生**：
   - 新建与已迁移的 Svelte 5 组件用 `$props()` 声明输入。组件与 `.svelte.ts` / `.svelte.js` 响应式模块使用 `$state` 或 `$state.raw` 管理源状态，用 `$derived(expr)` 或 `$derived.by(() => { ... })` 表达派生值。普通模块不能调用组件专属的 `$props()`。
2. **保持 `$derived` / `$derived.by` 纯净无副作用**：
   - `$derived` 与 `$derived.by` 内部**严禁**修改任何其他 `$state` 变量（Svelte 5 运行期会主动抛出 `state_unsafe_mutation` 错误）、发起异步请求、修改 DOM 或原地变更上游数组/对象（如 `items.sort()`）；
   - 需要排序、反转或分组时，必须先基于副本（如 `[...items].sort(...)`）计算并返回新派生值。
3. **严格区分 Runes 模式与旧版模式边界，禁止混用**：
   - 在 Svelte 5 中，一旦组件使用了任意 Rune（`$state`、`$derived`、`$props`、`$effect` 等）或在工程配置开启 `compilerOptions: { runes: true }`（SvelteKit 3 已移除 `svelte.config.js`，写在 `vite.config` 的 `sveltekit()` 插件选项里；非 Kit 的纯 Vite 项目写在 `svelte.config.js` 或 `svelte()` 插件选项里，不要把 Kit 3 项目引向已失效的配置文件），该组件即进入 **Runes 模式**；
   - **严禁**在同一组件内混用 Runes 与 Svelte 4 旧版语法（`export let`、`$: ...` 反应式语句、`$$props`、`$$restProps`）。`createEventDispatcher` 在 Svelte 5 已弃用，凌霄版新组件使用回调属性。这项选择与编译器禁止 `$:` 的性质不同。
   - 对存量 Svelte 4 组件执行渐进迁移时，必须以**单组件完整迁移**为最小交付单位，禁止半迁移混写。

#### 原因与典型错误后果

Svelte 4 的 `$:` 依赖编译期静态语法分析，仅在 `.svelte` 文件顶层生效，容易因间接函数调用丢失依赖追踪，且在对象属性修改与条件执行时语义隐晦。Svelte 5 的 Runes（`$state` / `$derived`）改用细粒度运行期信号图，具备跨 `.svelte.ts` 文件复用、懒计算与精确追踪能力。

若混用两套模式或破坏 `$derived` 纯度，会导致：

- **编译失败与语义冲突**：在 Runes 模式组件里书写 `$:` 或 `export let` 会直接触发 Svelte 5 编译器错误，导致构建中断或团队心智分裂；
- **运行期 `state_unsafe_mutation` 崩溃**：在 `$derived` 计算过程中写入其他信号可能触发运行期异常。反例中更早发生的语法错误会阻止执行，应单独移除旧语法并读取派生值，再核查运行时错误；
- **静默污染上游数据源**：在 `$derived` 内调用 `rules.sort(...)` 原地改写 `$state` 数组会触发多余依赖失效甚至引发渲染死循环。

#### 正例

```svelte
<script lang="ts">
  interface RuleSummary {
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
    return filtered.sort((a, b) =>
      sortAsc ? a.priority - b.priority : b.priority - a.priority
    );
  });
</script>

<section>
  <label>筛选规则<input type="search" bind:value={keyword} /></label>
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
- **下游工程补充手段与覆盖边界**：下游 Svelte 5 工程应视迁移进度开启 `compilerOptions: { runes: true }`、运行 `svelte-check` 并接入 `eslint-plugin-svelte`；编译器可拦截语法混用，运行时可能拒绝派生过程中的信号写入，但难以静态识别通过外部工具函数触发的隐蔽副作用或原地数组排序，仍需结合单元测试与代码评审兜底。

#### 依据与边界

- FRAMEWORK · Svelte 5 Official Docs — $derived & Runes（2026-12-27）。Svelte 5 官方 $derived 与 Runes 文档明确要求 $derived / $derived.by 表达式保持纯净无副作用，且组件启用 Runes 模式后不再允许使用旧版 $: 反应式语句与 export let。 适用于 Svelte 5 Runes 模式组件及 .svelte.ts / .svelte.js 模块；尚未迁移的存量 Svelte 4 旧模式组件须整文件保持单一模式，不得在同一文件内混写两套响应式语义。
- FRAMEWORK · Svelte — Svelte 5 migration guide（2026-12-27）。Runes 下使用回调属性。createEventDispatcher 在 Svelte 5 中已弃用。 弃用不等于编译器禁止。是否迁移已有组件由项目确定。
- FRAMEWORK · Svelte — $state（2026-12-27）。大批只读数据可按整体赋值的方式组织。 不把 raw 当作对象冻结，取舍见 FE-SVELTE-005。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版要求新写 Svelte 5 组件统一采用 Runes 模式与纯净派生，对旧版 Svelte 4 存量代码实行按组件粒度的整体迁移策略。 属于团队渐进迁移与架构一致性约束，不强求一次性全仓重写未触及的存量旧模式组件。

#### 人工评审要点

- 核对所有新建及已迁移 Svelte 5 组件是否统一使用 $props()、$state 与 $derived/$derived.by，未与 export let、$: 或 $$props 混用
- 核对每个 $derived 与 $derived.by 回调是否纯净无副作用，无修改外部 $state、无网络请求、无 DOM 变更，也未原地排序源数组
- 核对大体积只读或整体替换型数据结构（如大列表、不可变表格快照）是否按需使用 $state.raw 避免不必要的深层代理开销
- 核对存量 Svelte 4 迁移 PR 是否做到单组件完整迁移，不存在半迁移状态或遗留失效 $: 块

---

<a id="fe-svelte-002"></a>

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
   - 界定：异步请求的加载/结果/错误状态是外部系统同步的结果，可在 `$effect` 内写入（如正例的 `detail`/`loading`/`errorMessage`）；能由现有状态同步推导的值仍必须用 `$derived`，不得借此把派生镜像塞进 `$effect`。
3. **始终返回对称清理（Teardown）函数**：凡在 `$effect` 内部注册事件监听、定时器、观察者、第三方外部实例或发起异步请求，**必须**在 `$effect` 回调末尾 `return () => { ... }` 释放对应资源并中止未完成请求。Svelte 会在依赖变更重新运行 `$effect` 之前以及组件销毁时自动调用该清理函数。
4. **在同步执行阶段显式读取全部依赖**：`$effect` 只自动追踪**同步执行期间**读取的 Rune 状态；位于 `await` 之后或 `setTimeout`/事件回调内部首次读取的 `$state` 不会被注册为依赖。异步型 `$effect` 必须在函数体顶部同步捕获所需依赖，并在清理函数与提交点结合 `AbortController` 与局部 `cancelled` 标志防乱序写回（参见 `FE-ASYNC-001`）。

#### 原因与典型错误后果

- **用 `$effect` 派生状态引发冗余调度与循环**：`$effect` 在 DOM 更新之后异步微任务阶段运行，用它把状态 A 同步给状态 B 会造成先渲染旧值再二次刷新的闪屏；一旦多个 `$effect` 互相修改彼此读取的状态，会直接触发 `effect_update_depth_exceeded` 死循环错误。
- **遗漏清理函数引发内存泄漏与旧请求覆盖**：未返回清理函数的监听器与定时器会随每次依赖更新不断叠加注册；未取消且未守卫的异步请求在用户快速切换选中项后会把过期数据写回当前视图。
- **在异步恢复后读取状态导致“依赖失灵”**：开发者将 `ruleId` 放到 `await getToken()` 之后才读取，结果当 `ruleId` 改变时 `$effect` 根本不会重新执行，页面长期停留在旧数据。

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
    })();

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
  <!-- 用 aria-disabled 而非 disabled：加载中保留按钮焦点，onclick 内再拦重复触发 -->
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

#### 依据与边界

- FRAMEWORK · Svelte 5 Official Docs — $effect（2026-12-27）。Svelte 5 的 $effect 在浏览器中执行，追踪同步读取的响应式依赖，并在重跑前及销毁时调用返回的清理函数。官方建议避免在 Effect 中同步派生状态。 本条适用于 Svelte 5 Runes 模式的 $effect / $effect.pre；$effect 在 SSR 阶段不执行，不可承担首屏服务端渲染所需数据准备。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版禁止用 $effect 镜像可直接派生的状态，要求带异步或外部句柄的 $effect 同步读取依赖、返回清理函数并守卫过期结果。 属于 Svelte 5 副作用治理强制规范；纯计算状态与用户点击交互动作应分别归入 $derived 与事件处理器。

#### 人工评审要点

- 核对所有 $effect 是否确实在同步外部系统，不存在“在 $effect 中读取状态 A 再写入可由 $derived 直接计算的状态 B”的反模式
- 核对每个创建监听器、定时器、Observer、第三方实例或发起请求的 $effect 是否均返回对称清理函数（teardown）
- 核对异步请求型 $effect 是否在同步主体顶部读取了所有依赖 Rune（未把首次读取藏在 await 或 setTimeout 之后导致依赖丢失）
- 核对异步 $effect 的清理函数是否同时执行 controller.abort() 与局部失效标记置位，保护数据与加载态不被过期响应覆盖

---

<a id="fe-svelte-003"></a>

### FE-SVELTE-003【推荐】Svelte 用带键 each 保留行实例，用 key 块限定重建区域

- **English**: Preserve Svelte rows with keyed each and scope resets with key blocks
- **Summary**: Use a stable per-row key for moves and a key block only where a changed identity should destroy and recreate local state.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Svelte 5.x；场景：多附件重排和单个预览器切换，列表与预览状态寿命不同
- **验证与门禁**：静态检查 + 人工评审（eslint-plugin-svelte `svelte/require-each-key`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-SVELTE-002`、`FE-PERF-003`、`FE-REACT-004`

#### 正文规定

对有局部编辑或焦点的集合，使用带键的 `{#each}`。刷新会创建新对象时，优先选跨刷新稳定的字符串或数字。确实需要初始化新实例的单个区域，可用 `{#key}` 限定重建范围。

切换附件预览不应清空整张单据。若预览器本身允许编辑，先按离开策略保存或确认，再更新选中标识。

#### 原因与典型错误后果

无键循环会按位置更新，删除第一项后可能把它的局部备注留给第二项。反过来，若用当前预览编号包住整个列表，每次切换都会销毁全部行实例。

#### 正例

附件备注属于行实例。预览器只在换附件时重建，并在销毁时释放由它创建的对象 URL。

```svelte
{#each files as file (file.id)}
  <AttachmentNote {file} />
{/each}

{#if selected}
  {#key selected.id}
    <Preview file={selected} />
  {/key}
{/if}
```

#### 反例

```svelte
{#key selected?.id}
  {#each files as file}
    <AttachmentNote {file} />
  {/each}
{/key}
```

#### 例外与检查边界

没有局部状态的重复占位元素可以使用无键循环。预览器能根据新属性正确更新并清理旧资源时，可直接复用实例。

编辑 A 的备注，重排后替换为相同 ID 的新对象，再从 A 切换预览到 B。核对备注仍属 A，行未重新挂载，旧预览器释放一次。若只改附件名称，预览器不应重新创建。需在实际组件中记录实例与资源。`svelte/require-each-key`（子项目配置）静态查 `each` 缺键，正反例夹具在 `fixtures/lint/`。

#### 依据与边界

- FRAMEWORK · Svelte — {#each ...}（2026-12-27）。带键 each 根据每项唯一的键移动、添加或移除节点。 重排复用实例不能保证移除后再插入仍保留状态。
- FRAMEWORK · Svelte — {#key ...}（2026-12-27）。key 块的表达式改变时销毁并重建块内内容。 需要重建的范围由组件的资源和状态决定。

#### 人工评审要点

- 预览目标改变时，哪些组件应释放资源？哪些输入必须保留？

---

<a id="fe-svelte-004"></a>

### FE-SVELTE-004【推荐】只给允许父子同步编辑的 Svelte 属性声明 $bindable

- **English**: Opt into Svelte bindings only for shared editable values
- **Summary**: Expose a narrow bindable value for an input. Keep cancellation separate from submitted state and send explicit commands through callbacks.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Svelte 5.x；场景：编辑收货人姓名，可取消并回到已保存版本
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SVELTE-001`、`FE-CMP-002`、`FE-UX-002`

#### 正文规定

在 Runes 组件中，将父级确实需要同步的字段标成 `$bindable`。父级用 `bind:` 连接可编辑的草稿值。取消、应用或发送等动作通过回调交给拥有者，避免子组件直接改写父级保存的业务对象。

#### 原因与典型错误后果

子组件把普通对象属性绑定到输入框，看似只是编辑本地表单，却可能改变共享的响应式代理。关闭对话框后列表已经变更，无法从原记录恢复。

#### 正例

父级传入 `<NameField bind:value={draftName} oncancel={restoreSavedName} />`（父级 `draftName` 须声明为 `$state`，绑定才能回写），`restoreSavedName` 只把已保存姓名重新赋给草稿。

```svelte
<script lang="ts">
  type Props = { value: string; oncancel: () => void };
  let { value = $bindable(), oncancel }: Props = $props();
</script>

<label>收货人<input bind:value /></label>
<button type="button" onclick={oncancel}>取消修改</button>
```

#### 反例

```svelte
<script lang="ts">
  let { saved }: { saved: { name: string } } = $props();
</script>

<label>收货人<input bind:value={saved.name} /></label>
```

#### 例外与检查边界

代码示例面向 Svelte 5 Runes。若父级每次都要校验是否接受新值，使用普通属性与回调即可。共享编辑模型也应声明哪些字段由谁修改。

同时渲染列表与编辑框。输入新姓名后断言父级草稿改变、原姓名和列表不动。取消后框内复原且零保存请求。换另一条记录再编辑，前一条不受影响。编译无告警不能证明取消有效。

#### 依据与边界

- FRAMEWORK · Svelte — $bindable（2026-12-27）。Runes 组件用 $bindable 显式开放双向绑定，普通 props 默认单向传递。 开放一个值不授予组件对父级整条记录的写权限。
- FRAMEWORK · Svelte — Svelte 5 migration guide（2026-12-27）。Svelte 5 建议用回调属性传递组件事件。 动作回调与输入值是否分开由业务决定。

#### 人工评审要点

- 上层绑定的是草稿字段还是已保存记录？取消后谁负责恢复？

---

<a id="fe-svelte-005"></a>

### FE-SVELTE-005【参考】大批只读数据可用 $state.raw 并整体替换

- **English**: Use $state.raw for measured bulk reads with replacement updates
- **Summary**: Use raw state for replace-only snapshots when proxy overhead matters. Keep frequently edited fields reactive and reassign the container on changes.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Svelte 5.x；场景：大型报表按批替换结果，本地只展示与筛选
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SVELTE-001`、`FE-PERF-002`、`FE-CMP-001`

#### 正文规定

经测量确认大批只读记录的代理开销明显时，可把整批快照放入 `$state.raw`。以新数组替换快照，选中、草稿等频繁编辑的数据单独管理。对外用只读类型明确快照边界，避免将原地修改当作刷新信号。

#### 原因与典型错误后果

对普通数据的 raw 容器执行 `push`，底层数组可能已经改变，依赖它的计数却没有收到重新赋值通知。其他更新偶然引起界面变化会掩盖这个问题。

#### 正例

```svelte
<script lang="ts">
  type Item = { readonly id: string };
  let rows = $state.raw<readonly Item[]>([]);
  const count = $derived(rows.length);

  export function replaceBatch(next: readonly Item[]) {
    rows = [...next];
  }
</script>

<p>共 {count} 行</p>
```

`export function replaceBatch` 是组件实例方法、不是模块导出：父级以 `bind:this` 取得实例后调用，如 `let board: BatchBoard; <BatchBoard bind:this={board} />` 后 `board.replaceBatch(next)`（实例变量要标注组件类型，严格 TS 下不要留无类型声明）。不需要父级命令式调用时，优先用回调/属性传新批次，避免引入未讲解的导出机制。

#### 反例

```svelte
<script lang="ts">
  let rows = $state.raw<string[]>([]);
  const count = $derived(rows.length);
</script>

<button type="button" onclick={() => rows.push('A')}>增加一行</button>
<p>共 {count} 行</p>
```

#### 例外与检查边界

已存在的响应式对象放入 raw 数组仍可能独立触发更新。示例假定元素是不可变的普通记录，浅复制不会隔离可变的嵌套字段。需要频繁逐格编辑时优先按行设计更新路径。

分别传入 3 行、1 行和空数组，等待每次 DOM 更新后检查计数依次为 3、1、0。对反例单击一次，确认底层长度和显示数字不一致。再以生产数据规模对照解析、首次显示和替换耗时，决定是否保留优化。

#### 依据与边界

- FRAMEWORK · Svelte — $state（2026-12-27）。$state.raw 不为普通数据创建深层响应式代理，更新容器需重新赋值。 优化是否值得取决于数据与更新方式，raw 不会冻结对象。组件导出函数经 bind:this 调用的用法来源登记尚无对应条目，补登记前按本条说明的调用方式使用，不得误作模块导出。

#### 人工评审要点

- 是否仍有代码依赖原地 push 或深层字段赋值自动刷新界面？

---
