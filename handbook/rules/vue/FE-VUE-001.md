---
id: FE-VUE-001
titleZh: 保持 Vue computed 纯净无副作用并遵循单向 Props 与显式 Emits 契约
titleEn: Keep Vue computed properties side-effect free and enforce unidirectional Props with explicit Emits
summaryEn: 'Keep Vue 3 computed getters pure without mutating external reactive state or input arrays, never mutate parent props inside child components, and emit state change intents via typed defineEmits or defineModel.'
level: 强制
chapter: '08'
domain: VUE
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - ssr
    - hydration
    - client-runtime
  languages:
    - typescript
    - javascript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: Vue
      version: '3.5+'
  metaFrameworks: []
  scenarios:
    - Vue 3 <script setup> 组件中的 computed 派生状态建模
    - 父子组件单向 Props 传入与 defineEmits / defineModel 状态变更回传
sources:
  - key: vue-computed-guide
    basis: 'Vue 3.5+ 官方 Computed Properties 指南明确规定 computed getter 必须纯净无副作用，不得在其中发起异步请求、操作 DOM 或修改其他响应式状态，也不应原地修改依赖数组。'
    boundary: '本条属于 Vue 响应式系统与单文件组件设计契约，不冒充 ECMAScript 语言标准。'
  - key: vue-style-guide
    basis: Vue 风格指南以四级优先级组织建议，但单向数据流不在其 Priority A（Essential）清单内（该清单为多词组件名、详细 prop 定义、keyed v-for、避免 v-if 与 v-for 同用、组件样式作用域、私有属性名）；本条不借风格指南优先级支撑强制等级，单向数据流契约以下面的 Props 指南 One-Way Data Flow 为准。
    boundary: 不把风格等级映射为运行时约束，也不把未列入 Priority A 的约定说成最高优先级。当前契约以下列 Props 与组件模型文档为准。
  - key: vue-props-guide
    basis: Props 单向下行，子级仍可能通过共享引用修改对象内部字段。
    boundary: 对业务组件禁止隐式改写嵌套字段是本手册的约束，框架并不深度冻结对象。
  - key: vue-model-expansion
    basis: 命名模型展开为同名 prop 和 update 事件。
    boundary: 适用于支持 defineModel 的组件，详见 FE-VUE-004。
  - key: eslint-vue-mutating-props
    basis: vue/no-mutating-props 检查可识别的 prop 修改。
    boundary: 不能证明所有外部工具函数都保持入参不变。
  - key: eslint-plugin-vue-rules
    basis: 'eslint-plugin-vue 10.x 提供 vue/no-side-effects-in-computed-properties 规则，可在 .vue 单文件组件中拦截典型静态违规。'
    boundary: '静态规则仅能识别直接赋值与常见原地变更，无法完全追踪经由工具函数间接修改深层对象 props 或隐蔽外部副作用，仍需评审与测试补充。'
verification:
  methods:
    - static
    - browser
    - manual
  coverage: partial
  coverageSummary: 'eslint-plugin-vue 10.13.0 三键（no-side-effects-in-computed-properties、no-mutating-props、no-async-in-computed-properties，均为 error）覆盖 vue-sfc 与夹具；深层嵌套对象 props 间接修改、跨函数隐蔽副作用与 async computed 之外的异步派生仍须测试与人工评审兜底。'
  checkers:
    - tool: eslint-plugin-vue
      ruleKey: vue/no-side-effects-in-computed-properties
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.vue 与 examples/vue-nuxt/**/*.vue）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - vue-sfc
      targetPaths:
        - examples/vue-nuxt/app/app.vue
        - examples/vue-nuxt/app/components/RuleFilterCard.vue
    - tool: eslint-plugin-vue
      ruleKey: vue/no-mutating-props
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.vue 与 examples/vue-nuxt/**/*.vue）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - vue-sfc
      targetPaths:
        - examples/vue-nuxt/app/components/RuleFilterCard.vue
    - tool: eslint-plugin-vue
      ruleKey: vue/no-async-in-computed-properties
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.vue 与 examples/vue-nuxt/**/*.vue）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - vue-sfc
      targetPaths:
        - examples/vue-nuxt/app/app.vue
  fixtures:
    - fixtures/lint/compliant/fe-vue-001-pure-computed.vue
    - fixtures/lint/violations/fe-vue-001-computed-side-effect.vue
    - fixtures/lint/compliant/fe-vue-001-emit-instead-of-mutate.vue
    - fixtures/lint/violations/fe-vue-001-mutating-props.vue
    - fixtures/lint/compliant/fe-vue-001-async-computed.vue
    - fixtures/lint/violations/fe-vue-001-async-computed.vue
  tests:
    - scripts/verify-fixtures.mjs
    - scripts/verify-examples.mjs
  manualReviewPoints:
    - '核对所有 computed() getter 内部是否仅做纯计算，无异步请求、DOM 操作、其他 ref/reactive 写入，也无 .sort()/.reverse()/.splice() 等原地变更'
    - '核对子组件是否修改了 props 的顶层字段或嵌套对象/数组字段（含 v-model 直接绑定到 props.xxx 属性的隐蔽违规）'
    - '核对所有子向父通信是否通过显式类型化 defineEmits<{ ... }>()（或受控表单场景下的 defineModel()）声明，无未声明事件名'
    - '核对可写 computed（含 get/set）是否仅修改其明确归属的源状态，不存在跨模块隐蔽联动写入'
exceptions:
  allowed: true
  summary: '允许使用带显式 set 的可写 computed 代理归属明确的本地/模型状态，以及使用 defineModel()（Vue 3.4+ 可用，本章样板以 3.5.x 为准）简化标准受控双向绑定，但不得借此绕过单向所有权。'
  conditions:
    - '表单输入类封装组件可使用 defineModel<T>()：它返回可写的 ModelRef，赋值经 update:modelValue 事件同步父级，底层仍是 prop 下行、事件上行，属于合规单向契约语法糖'
    - '子组件需要编辑父级传入的草稿对象时，须先在本地建立显式副本（或按字段拆分局部 ref），提交时通过 emit 回传新对象，而非直接修改 props 嵌套引用'
  approvalAndVerification: '涉及草稿副本或可写 computed 的组件须通过组件单元测试验证修改本地草稿不会在提交前意外污染父级源对象。'
relatedRules:
  - FE-CMP-001
  - FE-CMP-002
  - FE-VUE-002
  - FE-VUE-004
  - FE-REACT-005
keywords:
  zh:
    - Vue计算属性纯净
    - 禁止修改Props
    - 单向数据流
    - defineEmits
    - defineModel
    - 无副作用派生
  en:
    - vue computed purity
    - no mutating props
    - unidirectional data flow
    - defineEmits
    - defineModel
    - side-effect free getter
---

## 正文规定

1. **保持 `computed` getter 纯净无副作用**：
   - `computed()` 的计算函数必须仅根据其读取的响应式依赖返回派生值，**严禁**在其中发起网络请求、修改 DOM、触发事件或修改其他 `ref`/`reactive` 状态；
   - **严禁**在 `computed()` 内对依赖数组或对象调用原地变更方法（如 `.sort()`、`.reverse()`、`.splice()`、`.push()`）；需要排序或反转时必须先基于浅拷贝（如 `[...props.rules].sort(...)`）计算新数组。
2. **禁止在子组件中直接修改 `props`**：
   - 子组件不得对 `props.foo` 重新赋值，也**不得直接修改对象/数组类型 prop 的内部嵌套属性**（包括将 `v-model` 直接绑定到 `props.filter.keyword`）；
   - 当子组件需要编辑来自父级的对象数据时，必须将编辑态收归为受控回调上报，或在本地显式拷贝为草稿态，待确认后以新对象形式派发给父级。
3. **使用类型化 `defineEmits`（或 `defineModel`）显式声明上行契约**：所有子组件向父组件发出的状态变更意图都必须通过 `defineEmits<{ ... }>()` 声明事件名与载荷类型；受控输入组件若具备天然双向绑定语义，可使用 Vue 3.4+ 的 `defineModel()` 宏替代手写 `modelValue` + `update:modelValue` 样板代码。IME 组字口径（与 `FE-CMP-002`、`FE-REACT-005` 一致）：父级不得逐键变换输入（如 trim/大写）再回写，变换放到失焦或提交时；确需外部同步时，组件跟踪组字状态，组字期间不回写输入框，组字结束后再同步最新外部值。

## 原因与典型错误后果

Vue 的 `computed` 采用**惰性求值与依赖缓存**机制：只有当被依赖的响应式源变更且有人读取该计算属性时，getter 才会重新执行。如果在 `computed` 里埋入状态写入或异步副作用，会造成：

- **执行时机完全不可预测**：某段业务逻辑会因为模板是否渲染该字段、或开发者在调试工具中查看一次值而意外触发；
- **无限重算或视图滞后**：原地调用 `props.items.sort()` 可能修改父级响应式数组的顺序，使其他视图也跟着变动；
- **状态所有权失控**：子组件悄悄改写 `props.filter.keyword` 虽不会立刻触发 JS 报错（因为修改的是对象引用内部字段），却会导致父组件在未收到任何事件的情况下状态突变，甚至在父组件重新传入新对象引用后覆盖掉子组件未保存的修改。

## 正例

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

## 反例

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

## 例外与不适用条件

- **可写计算属性（Writable Computed）**：在需要将一个受控模型值拆分为格式化视图与反序列化写入时（例如逗号分隔标签输入），允许使用 `computed({ get, set })`，但 `get` 仍须保持纯函数，`set` 仅允许通过 `emit` 或明确归属的状态源更新。
- **`defineModel()` 宏**：`defineModel()` 自 Vue 3.4+ 可用（本章样板以 3.5.x 为准），它返回可写的 ModelRef、赋值经 `update:*` 事件同步父级；使用它声明受控双向绑定不属于违反单向数据流，因为底层依然遵循 `props` 下行、事件上行的协议（不是只读 prop）。
- **性能敏感的本地临时集合**：在 `computed` 内部新创建的局部 `Map`/`Set`/数组上做组装操作属于局部纯计算，不受禁止原地变更的限制。

## 检查方式与覆盖边界

- **静态检查（`static`）**：本仓 `eslint.config.mjs` 已接入 `eslint-plugin-vue` 10.13.0 与 `vue-eslint-parser` 10.5.1，启用 `vue/no-side-effects-in-computed-properties: 'error'`、`vue/no-mutating-props: 'error'` 与 `vue/no-async-in-computed-properties: 'error'`，并通过 `fixtures/lint/` 三对正反例 `.vue` 夹具及 `examples/vue-nuxt/` 生产路径核对持续验证。
- **真实浏览器样板与人工评审边界（`browser` / `manual`）**：`scripts/verify-examples.mjs` 在真实 Chromium 中运行 Vue 3.5 + Nuxt 4.7 样板并执行 `vue-tsc` 严格类型检查；静态插件难以追踪被传入外部工具函数后间接修改的深层对象 prop，也无法识别 `computed` 内调用带隐蔽副作用的辅助方法，仍须通过单元测试与代码评审兜底。
