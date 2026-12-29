---
id: FE-UX-003
titleZh: 让页面层级和操作名称服务当前任务
titleEn: Make the current task, object and next action easy to identify
summaryEn: Name the object and effect of each action. Keep required conditions and consequences visible and remove decoration that obscures the decision.
level: 推荐
chapter: '13'
domain: UX
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - html
    - css
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 审批页、工作台、详情页与具有多个操作区域的编辑页
sources:
  - key: w3c-wcag22
    basis: 本条仅引用 WCAG 2.2 的 2.4.6（标题和标签描述主题或用途）；登记表 section 中其余准则不构成本条依据。
    boundary: 该准则不指定每页按钮数量、颜色、圆角或卡片样式。
  - key: lx-engineering-policy
    basis: 以当前任务、对象、条件和操作结果决定信息顺序。
    boundary: 主次操作的视觉权重和文案密度需结合用户任务及项目设计系统评审。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 人工用业务任务走查信息顺序、操作可辨识度与误操作风险。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 隐藏装饰后，用户能否说清当前对象和操作后果？
    - 不同作用域中同名的保存操作是否可区分？
exceptions:
  allowed: true
  summary: 多任务工作台可以呈现多个独立操作组。
  conditions:
    - 并列任务都有清晰对象与作用范围时，无需强行缩成唯一主按钮。
  approvalAndVerification: 让目标用户在不依赖口头解释的情况下完成各组任务。
relatedRules:
  - FE-A11Y-006
  - FE-HTML-002
  - FE-UX-006
  - FE-AGT-003
keywords:
  zh:
    - 信息层级
    - 主次操作
    - 按钮文案
    - 冗余说明
    - 卡片
    - 视觉干扰
  en:
    - visual hierarchy
    - primary action
    - button copy
    - clutter
    - dashboard
---

## 正文规定

先标出用户正在处理的对象、当前状态和下一步可做的事。把影响决策的金额、范围、限制和后果放在对应动作附近。区分页面、分组、单行三种操作范围，避免同时出现多个无法辨认目标的“确定”。

- 主操作用业务动词，例如“提交复核”。保存草稿、取消和删除分别说明后果，不让危险操作与最常用操作难以区分。
- 保留字段标签、单位、必填与失败恢复提示。删除复述按钮的句子、无状态含义的徽章和把连续内容拆散的装饰性分组。指标、卡片和徽章有比较、分组或状态识别价值时可以保留。
- 审核时区分任务缺陷、可访问性问题、设计系统约定和个人喜好。指出“两个保存按钮无法分辨会提交哪些订单”及复现路径；偏好圆角或某种配色不能单独定为缺陷。

## 原因与典型错误后果

编辑页顶部和弹窗底部都写“保存”。用户以为仅改备注，却把整单送审。补一段说明也很难让匆忙操作的人稳定分辨两个入口。

## 正例

```html
<form action="/orders/A17" method="post" aria-labelledby="review">
  <h2 id="review">订单 A17 · 待提交</h2>
  <p>提交后进入财务复核，复核期间不能修改明细。</p>
  <label>复核备注 <input type="text" name="note" /></label>
  <!-- 主提交在前：字段内按 Enter 的隐式提交触发第一个 submit 按钮，
       故默认动作是提交复核而非保存草稿；若产品要默认存草稿，须交换顺序并明示 -->
  <button type="submit" name="intent" value="review">提交复核</button>
  <button type="submit" name="intent" value="draft" formnovalidate>保存草稿</button>
</form>
```

按钮归属于同一表单。服务端按意图区分草稿与送审，分别校验允许缺失的字段和操作权限。默认提交行为已由按钮顺序决定（Enter 触发提交复核），变更顺序即变更默认动作，须同步评审。给 `form` 加 `aria-labelledby` 会使其成为 landmark 地标，多表单页须评估地标数量，避免地标泛滥。

## 反例

```html
<h2>智能操作中心</h2>
<p>请点击下方按钮完成您希望进行的操作。</p>
<button type="button">确定</button>
<button type="button">确定</button>
```

## 例外与不适用条件

并列任务可各有一个明确的行动入口。熟练用户的高密度操作台可保留紧凑布局，但不能仅靠悬停说明区分关键操作。

## 检查方式与覆盖边界

给首次使用者“只保存草稿，不要送审”和“把 A17 送交财务”两个任务。记录其能否在执行前说清对象和后果，再核对真实状态。此评估依赖业务流程，不能按卡片数量或截图风格裁决。
