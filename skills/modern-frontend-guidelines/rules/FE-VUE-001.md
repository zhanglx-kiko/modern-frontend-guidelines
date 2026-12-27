# FE-VUE-001 · Keep Vue computed properties side-effect free and enforce unidirectional Props with explicit Emits

**执行摘要** 保持 Vue computed 纯净无副作用并遵循单向 Props 与显式 Emits 契约。

> v1.0.0 · 【强制】 · Keep Vue 3 computed getters pure without mutating external reactive state or input arrays, never mutate parent props inside child components, and emit state change intents via typed defineEmits or defineModel.

**适用** 宿主 browser/node/universal；阶段 authoring/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Vue 3.5+

**场景信号** Vue 3 &lt;script setup&gt; 组件中的 computed 派生状态建模；父子组件单向 Props 传入与 defineEmits / defineModel 状态变更回传

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-VUE-001 原条款](../references/04-vue-angular-svelte.md#fe-vue-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-VUE-001`。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（eslint-plugin-vue `vue/no-side-effects-in-computed-properties`、eslint-plugin-vue `vue/no-mutating-props`、eslint-plugin-vue `vue/no-async-in-computed-properties`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对所有 computed() getter 内部是否仅做纯计算，无异步请求、DOM 操作、其他 ref/reactive 写入，也无 .sort()/.reverse()/.splice() 等原地变更
- 核对子组件是否修改了 props 的顶层字段或嵌套对象/数组字段（含 v-model 直接绑定到 props.xxx 属性的隐蔽违规）
- 核对所有子向父通信是否通过显式类型化 defineEmits&lt;{ ... }&gt;()（或受控表单场景下的 defineModel()）声明，无未声明事件名

**例外** 按原条款逐项核对适用条件和审批要求。

**关联规则** [FE-CMP-001](./FE-CMP-001.md)、[FE-CMP-002](./FE-CMP-002.md)、[FE-VUE-002](./FE-VUE-002.md)、[FE-VUE-004](./FE-VUE-004.md)、[FE-REACT-005](./FE-REACT-005.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
