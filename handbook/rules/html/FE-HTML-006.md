---
id: FE-HTML-006
titleZh: 让鼠标、回车和外部提交按钮共用表单入口
titleEn: Route submission through the form
summaryEn: Use a shared submit handler and preserve the submitter and native validation when submitting from another control.
level: 推荐
chapter: '02'
domain: HTML
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - ssr
    - client-runtime
    - test
  languages:
    - html
    - javascript
    - typescript
  languageVersion: HTML Living Standard
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 含多个提交动作、外置页脚或快捷提交的编辑表单
sources:
  - key: whatwg-form-submit
    basis: requestSubmit 可携带关联提交按钮，submit() 直接提交会跳过交互校验及 submit 事件。
    boundary: novalidate 与 formnovalidate 仍影响校验。
  - key: whatwg-html-implicit-submission
    basis: 默认按钮按归属和树序确定，隐式提交还取决于用户代理与控件。
    boundary: 不能假定所有回车都会提交。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 已有非提交按钮测试不覆盖此处的多入口提交，需要在业务页核验。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 空值单击应被原生校验拦下。填入 A17 后分别单击、在支持隐式提交的浏览器按回车和调用带按钮的 requestSubmit，每次只发出一次含正确动作的请求。
exceptions:
  allowed: true
  summary: 保存不完整草稿时可只给草稿按钮加 formnovalidate 跳过校验。
  conditions:
    - formnovalidate 只加在草稿按钮上，核对默认按钮顺序，确保正式提交仍受完整约束；不要用 form.submit() 绕过校验。
  approvalAndVerification: 评审提交动作矩阵及校验旁路。
relatedRules:
  - FE-HTML-001
  - FE-UX-002
  - FE-API-002
keywords:
  zh:
    - 原生表单
    - 回车提交
    - 表单归属
    - 外置按钮
    - 提交者
  en:
    - form owner
    - implicit submission
    - requestSubmit
    - submitter
    - native validation
---

## 正文规定

把提交逻辑放在表单 `submit` 入口。能直接关联时优先使用原生提交按钮，放在表单外则指定 `form`。脚本确需代为提交时，优先使用 `requestSubmit(submitButton)` 保留校验、提交事件与按钮语义。传了参数，它就必须是归属本表单的提交按钮：不是提交按钮抛 `TypeError`，归属别的表单抛 `NotFoundError`。

同一表单有多个动作时核对 `event.submitter` 及其可能为空的情形。若手动组装请求，检查按钮的名称和值是否按契约送出。先决定是否接管导航，再开始异步工作。

## 原因与典型错误后果

只在按钮 `click` 上校验，会遗漏绕过该按钮的提交路径。直接调用 `form.submit()` 又会跳过表单的 `submit` 监听器，连其中的防重逻辑也一起跳过。

## 正例

```html
<form id="lookup" action="/reports">
  <label for="ref">报表编号</label>
  <input id="ref" name="ref" required />
  <button type="submit" name="action" value="lookup">查询</button>
  <!-- 草稿动作单独跳过校验，正式提交不受影响 -->
  <button type="submit" name="action" value="draft" formnovalidate>存草稿</button>
</form>
<!-- 表单外的提交按钮用 form 关联，仍走同一个 submit 入口 -->
<button type="submit" name="action" value="lookup" form="lookup">查询</button>
<script>
  document.getElementById('lookup').addEventListener('submit', (event) => {
    // 多个动作靠 submitter 区分；隐式提交时它可能是默认按钮，也可能为空
    const action = event.submitter?.value ?? 'lookup';
    // 手动组装请求时把 submitter 传给 FormData，按钮的 name/value 才会带上；
    // 不支持该参数的旧引擎要手动 body.append(submitter.name, submitter.value)
    const body = new FormData(event.currentTarget, event.submitter ?? undefined);
    void action;
    void body; // 此处接管导航或放行原生提交，二选一
  });
</script>
```

## 反例

```html
<form id="lookup" action="/reports">
  <label for="ref">报表编号</label>
  <input id="ref" name="ref" required />
  <button type="button" onclick="this.form.submit()">查询</button>
</form>
```

## 例外与不适用条件

保存不完整草稿时可以跳过校验，做法是只给草稿按钮加 `formnovalidate`。别用 `form.submit()` 绕：它连 `submit` 监听和里面的防重逻辑一起跳过。将例外限定在草稿动作，核对默认按钮顺序，确保正式提交仍受完整约束。

## 检查方式与覆盖边界

空值单击应被原生校验拦下。填入 A17 后分别单击、在支持隐式提交的浏览器按回车和调用带按钮的 requestSubmit，每次只发出一次含正确动作的请求。

已有非提交按钮测试不覆盖此处的多入口提交，需要在业务页核验。
