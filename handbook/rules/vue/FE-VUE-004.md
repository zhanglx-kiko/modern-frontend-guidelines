---
id: FE-VUE-004
titleZh: Vue 命名模型由父级初始化，保持回填、清空与提交一致
titleEn: Initialize named Vue models in the parent
summaryEn: Match the v-model argument to the prop and update event. Avoid child-only defaults when the parent can still hold an undefined value.
level: 推荐
chapter: '08'
domain: VUE
status: active
introducedIn: '1.0.0'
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
      version: 3.5.x
  metaFrameworks: []
  scenarios:
    - 新增和编辑共用的筛选栏、商品编码或邮编输入
sources:
  - key: vue-model-expansion
    basis: defineModel 从 Vue 3.4 起可用于命名模型，底层对应同名 prop 和 update 事件。只有子级默认值时可能与父级不同步。
    boundary: 同步显示和提交值是应用约定，框架不会决定空字符串的业务含义。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 样板演示显式 emits，未自动验证本条宏展开后的默认值场景。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 首次不编辑直接提交与清空后提交的父级值分别是什么？
exceptions:
  allowed: true
  summary: 组件自有的临时输入可另存，明确确认后才回传。
  conditions:
    - 取消操作不应改变父组件的数据。
  approvalAndVerification: 复核取消、确认、外部回填与未编辑提交四次父级取值。
relatedRules:
  - FE-VUE-001
  - FE-UX-002
  - FE-CMP-002
  - FE-CMP-004
keywords:
  zh:
    - Vue双向绑定
    - 首次提交为空
    - 默认值不同步
    - 命名模型
  en:
    - defineModel
    - named v-model
    - model default desync
    - update event
---

## 正文规定

希望输入和父表单逐次同步时，在父级给每个命名模型一个符合契约的初始值。子级用同名 `defineModel`，或显式声明同名 prop 与 `update:` 事件。邮编、货号等含前导零的标识按字符串编辑。清空时传回约定的空值，转换为接口表示的工作留给提交层。

需要先预览再确认的控件应独立保存临时输入，用明确的确认事件提交。不要把整条记录做双向绑定再直接改嵌套字段。受控值/初始值/草稿的跨框架口径见 `FE-CMP-004`，本条的默认值脱节是其 Vue 形态。

修饰符不要想当然：原生元素上 `.trim` / `.number` / `.lazy` 由 Vue 自动应用；写在组件上（如 `v-model:code.trim`）时，修饰符只被递交到子级——`defineModel` 的第二个返回值即修饰符对象（如 `const [code, codeModifiers] = defineModel('code', { set: (v) => (codeModifiers.trim ? v.trim() : v) })`），子级不实现就不会生效；`.lazy` 在组件上也不会自动把同步时机改成 `change`，何时 emit 由子级决定。组件契约里写明支持哪些修饰符，不支持的不要让父级误以为已生效。

## 原因与典型错误后果

子级补上默认邮编后，界面像是已填写，父级可能仍是 `undefined`。用户不触碰控件就保存，提交值与眼前文本不一致。

## 正例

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

## 反例

父级改为 `ref<string>()`，子级私自提供默认值。首次提交之前没有任何 `update:code` 事件。

```vue
<script setup lang="ts">
const code = defineModel<string>('code', { default: '00100' });
</script>

<template>
  <label>邮编<input v-model="code" /></label>
</template>
```

## 例外与不适用条件

Vue 3.4 以前用 `defineProps` 与 `defineEmits` 配对声明。父表单不读取、也不提交的纯展示型默认提示可用占位文案，不应作为已填写值。

## 检查方式与覆盖边界

新增页不输入直接提交，核对父级为空并按规则校验。编辑页回填 `00100`，确认前导零仍在。清空后检查父级收到空串，重新回填不触发额外保存。当前样板没有执行这组父子模型测试。
