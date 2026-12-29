---
id: FE-SVELTE-004
titleZh: 只给允许父子同步编辑的 Svelte 属性声明 $bindable
titleEn: Opt into Svelte bindings only for shared editable values
summaryEn: Expose a narrow bindable value for an input. Keep cancellation separate from submitted state and send explicit commands through callbacks.
level: 推荐
chapter: '10'
domain: SVELTE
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
    - name: Svelte
      version: 5.x
  metaFrameworks: []
  scenarios:
    - 编辑收货人姓名，可取消并回到已保存版本
sources:
  - key: svelte-bindable-contract
    basis: Runes 组件用 $bindable 显式开放双向绑定，普通 props 默认单向传递。
    boundary: 开放一个值不授予组件对父级整条记录的写权限。
  - key: svelte-callback-props
    basis: Svelte 5 建议用回调属性传递组件事件。
    boundary: 动作回调与输入值是否分开由业务决定。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 现有样板使用原生 input 绑定，没有自动覆盖此处的组件绑定与取消。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 上层绑定的是草稿字段还是已保存记录？取消后谁负责恢复？
exceptions:
  allowed: true
  summary: 纯展示组件只需要普通属性。
  conditions:
    - 子组件不承担编辑或父级需逐次审批。
  approvalAndVerification: 在父组件断言编辑、取消和确认时的回调与持久值。
relatedRules:
  - FE-SVELTE-001
  - FE-CMP-002
  - FE-UX-002
keywords:
  zh:
    - Svelte表单取消
    - 双向绑定
    - 组件回调
    - 误改父级
  en:
    - $bindable
    - Svelte callback props
    - cancel edit
    - prop ownership
---

## 正文规定

在 Runes 组件中，将父级确实需要同步的字段标成 `$bindable`。父级用 `bind:` 连接可编辑的草稿值。取消、应用或发送等动作通过回调交给拥有者，避免子组件直接改写父级保存的业务对象。

## 原因与典型错误后果

子组件把普通对象属性绑定到输入框，看似只是编辑本地表单，却可能改变共享的响应式代理。关闭对话框后列表已经变更，无法从原记录恢复。

## 正例

父级传入 `<NameField bind:value={draftName} oncancel={restoreSavedName} />`（父级 `draftName` 须声明为 `$state`，绑定才能回写），`restoreSavedName` 只把已保存姓名重新赋给草稿。

```svelte
<script lang="ts">
  type Props = { value: string; oncancel: () => void };
  let { value = $bindable(), oncancel }: Props = $props();
</script>

<label>收货人<input bind:value /></label>
<button type="button" onclick={oncancel}>取消修改</button>
```

## 反例

```svelte
<script lang="ts">
  let { saved }: { saved: { name: string } } = $props();
</script>

<label>收货人<input bind:value={saved.name} /></label>
```

## 例外与不适用条件

代码示例面向 Svelte 5 Runes。若父级每次都要校验是否接受新值，使用普通属性与回调即可。共享编辑模型也应声明哪些字段由谁修改。

## 检查方式与覆盖边界

同时渲染列表与编辑框。输入新姓名后断言父级草稿改变、原姓名和列表不动。取消后框内复原且零保存请求。换另一条记录再编辑，前一条不受影响。编译无告警不能证明取消有效。
