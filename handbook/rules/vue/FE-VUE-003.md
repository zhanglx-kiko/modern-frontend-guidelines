---
id: FE-VUE-003
titleZh: 为 Vue 的整组行节点设置键，按行传递变化的属性
titleEn: Key Vue row groups and pass stable row props
summaryEn: Key the template when a record renders multiple siblings. Derive row-specific flags in the parent before optimizing large lists.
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
    - 一条发货记录渲染标题与包裹编辑器，支持排序、插入与展开
sources:
  - key: vue-for-state
    basis: 无键列表默认就地更新。有多个并列节点时，键放在承载 v-for 的 template 上。
    boundary: 稳定键解决同级关联，无法恢复已经卸载的草稿。
  - key: vue-props-stability
    basis: 子组件接收的 props 尽量稳定可以减少不相关更新。
    boundary: 按行派生布尔值适用于只关心自身选中态的子组件。
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: 'vue/require-v-for-key 已在 eslint 配置启用（与 FE-CMP-003 同一切片），只查模板 v-for 缺 key；键用得对不对、多节点重排与焦点保留仍靠评审与测试，样板使用单节点列表、尚未自动验证。'
  checkers:
    - tool: eslint-plugin-vue
      ruleKey: vue/require-v-for-key
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.vue 与 examples/vue-nuxt/**/*.vue；只查 key 存在）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - vue-sfc
      targetPaths:
        - examples/vue-nuxt/app/app.vue
  fixtures:
    - fixtures/lint/compliant/fe-vue-003-template-v-for-key.vue
    - fixtures/lint/violations/fe-vue-003-template-v-for-key.vue
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 一个记录对应几个兄弟节点？用户编辑的值和展开按钮能否跟着记录一起移动？
exceptions:
  allowed: true
  summary: 无状态、无焦点的简单显示列表可按位置就地更新。
  conditions:
    - 更新无需保留子组件或临时 DOM 状态。
  approvalAndVerification: 用插入、倒序和移除操作验证行内数据与焦点。
relatedRules:
  - FE-VUE-001
  - FE-CMP-001
  - FE-PERF-002
  - FE-CMP-003
keywords:
  zh:
    - Vue列表错位
    - 分组行
    - 列表重排
    - 属性稳定
  en:
    - template v-for
    - keyed fragments
    - Vue props stability
---

## 正文规定

一条记录渲染多个兄弟节点时，给 `<template v-for>` 自身设置稳定、唯一的 `:key`，键取 string 或 number（不要用 boolean/symbol 充当身份）。列表稳定身份的跨框架口径见 `FE-CMP-003`，本条是其 Vue 落地。单节点循环则给该节点设键。不要把响应式行对象或会随排序改变的下标当成记录身份。

先用纯 `computed` 准备可见记录，再交给模板。频繁切换选中项时，若子组件只需知道自己是否被选中，可在父级逐行派生布尔值，减少不相关行接收的属性变化。

## 原因与典型错误后果

列表按位置更新时，标题可以正确变成另一单号，浏览器保留的输入内容却还属于上一单。用整行对象作键又会在刷新重新构造对象时丢掉所有行实例。

## 正例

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

## 反例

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

## 例外与不适用条件

固定展示、不包含交互和临时状态的短文本列表可以按位置渲染。跨分页保留编辑要另存草稿。大列表若瓶颈是节点总量，稳定属性无法减少节点数，需另行评估分页或虚拟化对焦点和查找的影响。

## 检查方式与覆盖边界

为第二件包裹输入备注，再以全新对象逆序替换列表。核对这件包裹的编号、标题、备注与提交目标仍一致。在同一批数据下切换当前项，通过组件更新记录判断是否值得优化，不能仅凭总行数认定卡顿。静态检查只覆盖缺键一片：`vue/require-v-for-key` 已启用（覆盖标 `partial`），键是否稳定唯一仍靠评审。
