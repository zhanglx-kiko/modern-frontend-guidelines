---
id: FE-UX-002
titleZh: 业务表单提交必须提供可理解校验、错误定位关联、提交中状态反馈与重复提交防护
titleEn: Business form submissions must provide understandable validation, field-error association, in-flight feedback, and duplicate submission protection
summaryEn: Ensure business forms pair labeled controls with actionable validation errors bound via aria-invalid and aria-describedby, surface in-flight submission status without clearing recoverable user input, guard against duplicate submissions, and never treat client-side validation as server security.
level: 强制
chapter: '13'
domain: UX
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - html
    - typescript
    - javascript
    - css
  browserBaseline: '现代桌面与移动浏览器（基于原生 HTML 表单语义与 WAI-ARIA 状态消息约定）'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 登录、注册、资料编辑、订单创建与配置保存等业务表单提交
    - 客户端即时校验、服务端字段错误回填与提交防重控制
sources:
  - key: whatwg-html-forms-label
    basis: 'WHATWG HTML 4.10.4 定义了 <label> 通过显式 for/id 或隐式包裹与表单控件建立关联的标准机制，确保控件具备清晰可访问名称且点击标签可聚焦或激活对应控件。'
    boundary: 'HTML 标准仅约束标签与控件的结构关联和激活行为；错误文案设计、提交防重锁与服务端错误回填策略属于工程体验规约，并非语言语法强制。'
  - key: w3c-wcag22-status-messages
    basis: 'WAI Understanding SC 4.1.3 界定了状态消息的适用场景：在不引发上下文切换的前提下向用户传达提交等待态、提交结果或校验错误，需通过 role="status"、role="alert" 或等效 ARIA 语义使辅助技术可编程识别。'
    boundary: 'Understanding 文档属于 WCAG 2.2 的非规范性理解指导而非独立标准；具体实现可结合字段级 aria-describedby、表单错误摘要与状态区组合完成，且不能替代真实辅助技术测试。'
  - key: w3c-wcag22
    basis: '本条仅引用 3.3.1、3.3.2 与 3.3.3（错误识别、标签或说明、已知纠正建议）；登记表 section 中其余准则不构成本条依据。'
    boundary: '安全或目的可能受损时，纠正建议存在例外。校验时机与处理结果未知的策略按业务风险确定。'
  - key: w3c-wai-form-notifications
    basis: 'WAI 表单通知教程示范字段与错误描述的关联、首个错误定位、输入时与失焦后的反馈。'
    boundary: '该教程提供可选技巧，不能据此要求所有字段逐字校验。'
  - key: lx-engineering-policy
    basis: '凌霄版将表单校验可理解性、字段与错误编程关联、提交中状态反馈、在途防重护栏及保留可修正输入列为业务表单交互的强制底线。'
    boundary: '客户端校验仅服务交互效率与防误提交，绝不能替代服务端数据校验、权限校验与非幂等写接口幂等保护（参见 FE-API-002）。'
verification:
  methods: [browser, manual]
  coverage: partial
  coverageSummary: 'Chromium 直接运行邀请表单正反例，检查字段关联、校验定位、防重入、拒绝后恢复与结果未知。实际发信、跨设备去重和读屏体验需另验。'
  checkers: []
  fixtures: []
  tests: [tests/e2e/business-examples.spec.ts]
  manualReviewPoints:
    - '核查每个输入控件是否均关联显式 <label for>（或等效可访问名称），校验失败时是否设置 aria-invalid="true" 并通过 aria-describedby 指向具体错误文案节点'
    - '核查校验错误是否明确指出错在哪一字段以及如何修正，未仅靠边框变红或笼统提示“参数错误”，且失败后未清空用户已填的非敏感内容'
    - '核查提交触发后是否立即进入受控提交态（给出可见与可编程状态反馈、拦截双击与回车连按重复提交、无论成功或失败均在 finally 释放提交锁）'
    - '核查表单是否能够承接并回显服务端返回的字段级与表单级错误，且非幂等写表单已协同服务端幂等防重机制'
exceptions:
  allowed: true
  summary: '仅对无写副作用的纯即时筛选栏，或安全策略要求校验失败后立即清零的敏感凭据字段，可按场景调整防重锁与输入保留规则。'
  conditions:
    - '无写副作用的实时搜索或筛选输入栏无需提交锁，但应按 FE-ASYNC-001 防护过期异步结果覆盖'
    - '密码、一次性验证码（OTP）、银行卡安全码等高敏感字段在校验或提交失败后，按安全要求可主动清空而非保留明文'
  approvalAndVerification: '采用例外时须在表单交互规范中注明适用字段及原因，并通过键盘与弱网模拟测试确认用户可顺利修正输入并重新提交。'
relatedRules:
  - FE-HTML-001
  - FE-HTML-002
  - FE-API-002
  - FE-UX-001
  - FE-A11Y-002
  - FE-A11Y-007
  - FE-UX-004
keywords:
  zh:
    - 表单校验
    - 错误定位
    - 提交中状态
    - 重复提交防护
    - aria-describedby
    - aria-invalid
    - 业务表单
    - 表单报错
    - 填错了不知道哪错
    - 提交按钮没反应
    - 只变红
    - 没有文字说明
  en:
    - form validation
    - error association
    - submitting state
    - duplicate submission guard
    - aria-describedby
    - aria-invalid
    - business form
---

## 正文规定

首次填写先说明格式和必填条件。邮箱、证件号等需输入完整才有意义的值，在离开字段或尝试提交时提示。修正已有错误时可即时反馈。异步校验只写回仍对应当前值的结果，提交时重新核对整组字段和跨字段约束。

1. **清晰的标签与可理解校验**：
   - 每个业务输入控件必须通过显式 `<label for="...">`（或等效可访问名称）标明字段含义，严禁仅依赖 `placeholder` 充当唯一标签；
   - 校验提示必须以明确文字指出“哪一项未通过”以及“应如何修正”（例如“请输入包含 `@` 的有效工作邮箱”），禁止仅改变边框颜色或仅弹出模糊的“格式错误 / 提交失败”。
2. **字段级错误关联与定位**：
   - 使用自定义校验时，校验未通过的控件必须设置 `aria-invalid="true"`，并通过 `aria-describedby`（或等效可访问描述）将其与对应错误文本节点建立编程关联；校验恢复有效后及时清除 `aria-invalid` 与旧错误信息；
   - 表单提交触发整体校验失败时，应将键盘焦点移至错误摘要区域或首个无效输入控件，帮助键盘与低视力用户快速定位修正。
3. **提交中状态反馈与可修正上下文保留**：
   - 提交请求发出后必须立即向用户展示明确的提交中状态（如按钮文案切换为“提交中…”并配合 `role="status"` 或 `aria-busy="true"`）；
   - 校验失败或发生可恢复的网络/服务端错误时，必须保留用户已填写的非敏感字段值，禁止整表清空迫使用户重新录入。若提交中允许继续编辑，回执须绑定提交时的快照，不能用迟到的字段错误覆盖新草稿。
4. **重复提交防护与安全释锁**：
   - 表单提交控制器必须维护受控在途状态（如 `isSubmitting` 提交锁），在请求未结束前直接拦截由快速双击或连续按 `Enter` 引发的重复提交；
   - 建议在提交中同步设置 `aria-disabled="true"`（若采用原生 `disabled` 属性，须在恢复后确保焦点未异常丢失）并在 `try ... finally` 中无条件释放提交锁，避免异常路径导致按钮永久锁死；
   - 释放在途锁后，已成功或结果未知的写入仍要阻止误重发。支付、下单等高风险操作应与服务端约定防重机制。未确认时先核实记录，再按 `FE-API-002` 决定能否重试。
5. **守住客户端与服务端校验边界**：
   - 客户端校验仅用于即时反馈与减少无效请求，**不得视作安全防线**；服务端仍须独立执行完整规则与权限校验，前端必须能够接收并渲染服务端返回的字段级及表单级校验错误。

## 原因与典型错误后果

业务表单是用户录入信息与触发数据变更的核心入口。缺少清晰的错误关联、状态反馈与防重机制时，会直接引发高发线上体验与数据事故：

- 仅靠红色边框或顶部一句“参数不合法”报错，视障、色觉障碍及长表单用户根本找不到哪一个输入框有误；
- 弱网下点击“保存”毫无加载反馈，用户误以为没点中而连续点击三四次，若前端无提交锁且后端未做幂等防护，便会产生重复订单或脏数据；
- 服务端因字段冲突返回 `422` 或网络抖动超时，前端直接调用 `form.reset()` 清空整张表单，导致用户填写数分钟的内容全部丢失；
- 提交失败时在 `catch` 分支遗漏重置 `isSubmitting`，提交按钮永久不可用，用户只能刷新页面重试。

## 正例

邀请页只有一个实例。请求适配器 `sendInvite(email)` 按 `FE-API-001`、`FE-API-002` 处理身份、超时和数据校验。确认记录已创建时返回 `{ kind: 'created' }`，服务端明确未执行时返回 `{ kind: 'rejected', emailError?, message? }`。提示只使用向用户公开的文案。其余结果一律先看邀请记录。此例在发送中冻结本次邮箱，另设永久可达的查询入口。

```html
<form id="invite" novalidate>
  <label for="email">工作邮箱（必填）</label>
  <input
    id="email"
    name="email"
    type="email"
    required
    autocomplete="email"
    aria-describedby="email-error"
  />
  <p id="email-error" hidden></p>
  <button type="submit">发送邀请</button>
</form>
<p id="feedback" role="status"></p>
<a href="/invitations">查看邀请记录</a>
```

```js
function bindInviteForm(form, sendInvite) {
  const email = form.elements.namedItem('email');
  const error = form.querySelector('#email-error');
  const submit = form.querySelector('button[type="submit"]');
  const status = document.querySelector('#feedback');
  let busy = false;
  let canSend = true;
  let active = true;

  function describe(message) {
    error.hidden = !message;
    error.textContent = message;
    if (message) email.setAttribute('aria-invalid', 'true');
    else email.removeAttribute('aria-invalid');
  }
  function edit() {
    if (busy || !canSend) return;
    describe('');
    status.textContent = '';
  }
  async function save(event) {
    event.preventDefault();
    if (busy || !canSend) return;
    if (!email.validity.valid) {
      // 空与格式错误分开说，用户才知道是没填还是填错了
      describe(
        email.value.trim() === ''
          ? '工作邮箱不能为空，请输入工作邮箱'
          : '请输入工作邮箱，例如 name@example.com'
      );
      email.focus();
      return;
    }
    describe('');
    busy = true;
    canSend = false;
    email.readOnly = true;
    form.setAttribute('aria-busy', 'true');
    submit.setAttribute('aria-disabled', 'true');
    status.textContent = '正在发送邀请…';
    const pending = '发送结果未确认，请先查看邀请记录。';
    try {
      const result = await sendInvite(email.value);
      if (!active) return;
      if (result.kind === 'created') {
        status.textContent = '邀请已创建，可查看邀请记录。';
      } else if (result.kind === 'rejected') {
        canSend = true;
        status.textContent = result.message || '未发送，请核对输入。';
        if (result.emailError) {
          describe(result.emailError);
          if (form.contains(document.activeElement)) email.focus();
        }
      } else {
        status.textContent = pending;
      }
    } catch {
      if (active) status.textContent = pending;
    } finally {
      busy = false;
      if (active) {
        form.removeAttribute('aria-busy');
        email.readOnly = !canSend;
        if (canSend) submit.removeAttribute('aria-disabled');
      }
    }
  }
  email.addEventListener('input', edit);
  form.addEventListener('submit', save);
  return () => {
    active = false;
    email.removeEventListener('input', edit);
    form.removeEventListener('submit', save);
  };
}
```

这里只演示一次邀请。收到明确拒绝才允许修改重提。成功或结果未知后提交按钮保持 `aria-disabled` 是单实例终态，状态区已说明原因（已创建/结果未确认）；可再次发送的表单须在终态确认后恢复按钮可用并说明，不要把永久禁用当模板抄走。结果不明时，调查原记录和发起下一次独立邀请属于后续流程，不能通过清空表单推断邀请未创建。

## 反例

即使沿用同一份 HTML，以下处理也会让连续提交触发多次写入。明确被拒后丢失输入，网络故障还会诱导重发。

```js
function bindInviteForm(form, sendInvite) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const status = document.querySelector('#feedback');
    try {
      const result = await sendInvite(form.elements.namedItem('email').value);
      if (result.kind === 'rejected') {
        form.reset();
        status.textContent = '参数错误';
      }
    } catch {
      status.textContent = '发送失败，请重新发送';
    }
  });
}
```

## 例外与不适用条件

- 无写副作用的即时搜索框或筛选条件栏无需设置提交防重锁，但应遵循 `FE-ASYNC-001` 防止过期查询覆盖当前筛选结果。
- 密码、短信/邮件一次性验证码（OTP）、支付安全码等安全敏感字段在校验或提交失败后，允许且通常应当遵循安全策略主动清空，而不强行保留明文输入。
- 若使用原生浏览器约束校验气泡作为极简内部工具默认方案，仍须评估其可定制性、辅助技术可读性与自定义服务端错误回显能力。

## 检查方式与覆盖边界

`tests/e2e/business-examples.spec.ts` 从本条提取表单和处理逻辑。Chromium 对照校验失败不发包、连续提交只发一次、字段拒绝后保留原值、修正后确认创建、回执丢失后禁止重发。反例出现两次写请求和输入丢失。测试使用本地 HTTP 接口，不实际投递邮件。

产品验收另查跨字段错误摘要、用户离开后的焦点归属、跨标签页防重、服务端实际记录和真实读屏体验。
