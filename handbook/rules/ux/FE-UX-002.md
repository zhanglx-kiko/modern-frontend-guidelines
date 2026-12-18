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
  - key: lx-engineering-policy
    basis: '凌霄版将表单校验可理解性、字段与错误编程关联、提交中状态反馈、在途防重护栏及保留可修正输入列为业务表单交互的强制底线。'
    boundary: '客户端校验仅服务交互效率与防误提交，绝不能替代服务端数据校验、权限校验与非幂等写接口幂等保护（参见 FE-API-002）。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '业务表单的错误文案清晰度、字段错误关联、首个错误焦点定位、提交防重锁及前后端校验协同强依赖具体业务流程，本仓未针对泛化业务表单配置静态检查器，须由人工评审与各业务工程的浏览器交互测试验收。'
  checkers: []
  fixtures: []
  tests: []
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
keywords:
  zh:
    - 表单校验
    - 错误定位
    - 提交中状态
    - 重复提交防护
    - aria-describedby
    - aria-invalid
    - 业务表单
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

1. **清晰的标签与可理解校验**：
   - 每个业务输入控件必须通过显式 `<label for="...">`（或等效可访问名称）标明字段含义，严禁仅依赖 `placeholder` 充当唯一标签；
   - 校验提示必须以明确文字指出“哪一项未通过”以及“应如何修正”（例如“请输入包含 `@` 的有效工作邮箱”），禁止仅改变边框颜色或仅弹出模糊的“格式错误 / 提交失败”。
2. **字段级错误关联与定位**：
   - 校验未通过的控件必须设置 `aria-invalid="true"`，并通过 `aria-describedby`（或等效可访问描述）将其与对应错误文本节点建立编程关联；校验恢复有效后及时清除 `aria-invalid` 与旧错误信息；
   - 表单提交触发整体校验失败时，应将键盘焦点移至错误摘要区域或首个无效输入控件，帮助键盘与低视力用户快速定位修正。
3. **提交中状态反馈与可修正上下文保留**：
   - 提交请求发出后必须立即向用户展示明确的提交中状态（如按钮文案切换为“提交中…”并配合 `role="status"` 或 `aria-busy="true"`）；
   - 校验失败或发生可恢复的网络/服务端错误时，必须保留用户已填写的非敏感字段值，禁止整表清空迫使用户重新录入。
4. **重复提交防护与安全释锁**：
   - 表单提交控制器必须维护受控在途状态（如 `isSubmitting` 提交锁），在请求未结束前直接拦截由快速双击或连续按 `Enter` 引发的重复提交；
   - 建议在提交中同步设置 `aria-disabled="true"`（若采用原生 `disabled` 属性，须在恢复后确保焦点未异常丢失）并在 `try ... finally` 中无条件释放提交锁，避免异常路径导致按钮永久锁死；
   - 对于支付、下单、创建资源等非幂等写操作，前端提交锁仅作为交互层护栏，必须配合服务端幂等键与防重机制（参见 `FE-API-002`）。
5. **守住客户端与服务端校验边界**：
   - 客户端校验仅用于即时反馈与减少无效请求，**不得视作安全防线**；服务端仍须独立执行完整规则与权限校验，前端必须能够接收并渲染服务端返回的字段级及表单级校验错误。

## 原因与典型错误后果

业务表单是用户录入信息与触发数据变更的核心入口。缺少清晰的错误关联、状态反馈与防重机制时，会直接引发高发线上体验与数据事故：

- 仅靠红色边框或顶部一句“参数不合法”报错，视障、色觉障碍及长表单用户根本找不到哪一个输入框有误；
- 弱网下点击“保存”毫无加载反馈，用户误以为没点中而连续点击三四次，若前端无提交锁且后端未做幂等防护，便会产生重复订单或脏数据；
- 服务端因某个字段业务冲突返回 `422` 或网络抖动超时，前端直接调用 `form.reset()` 清空整张表单，导致用户填写数分钟的内容全部丢失；
- 提交失败时在 `catch` 分支遗漏重置 `isSubmitting`，提交按钮永久不可用，用户只能刷新页面重试。

## 正例

```html
<form id="member-invite-form" novalidate>
  <div class="field">
    <label for="invite-email">工作邮箱（必填）</label>
    <input
      id="invite-email"
      name="email"
      type="email"
      autocomplete="email"
      aria-describedby="invite-email-error"
      aria-invalid="false"
    />
    <p id="invite-email-error" class="field-error" role="alert" hidden></p>
  </div>

  <div class="actions">
    <button id="invite-submit-btn" type="submit">发送邀请</button>
    <button id="invite-cancel-btn" type="button">取消</button>
  </div>

  <p id="invite-status" role="status" aria-live="polite" aria-atomic="true"></p>
</form>
```

```ts
export interface InviteSubmitResult {
  ok: boolean;
  fieldErrors?: { email?: string };
  message?: string;
}

export function bindInviteForm(
  form: HTMLFormElement,
  emailInput: HTMLInputElement,
  emailErrorEl: HTMLElement,
  submitBtn: HTMLButtonElement,
  statusEl: HTMLElement,
  sendInvite: (email: string) => Promise<InviteSubmitResult>
): () => void {
  let isSubmitting = false;

  const setEmailError = (message: string | null): void => {
    if (message === null) {
      emailInput.setAttribute('aria-invalid', 'false');
      emailErrorEl.textContent = '';
      emailErrorEl.hidden = true;
      return;
    }
    emailInput.setAttribute('aria-invalid', 'true');
    emailErrorEl.textContent = message;
    emailErrorEl.hidden = false;
  };

  const handleSubmit = async (event: SubmitEvent): Promise<void> => {
    event.preventDefault();
    if (isSubmitting) return;

    const email = emailInput.value.trim();
    if (email.length === 0 || !email.includes('@')) {
      setEmailError('请输入包含 @ 的有效工作邮箱，例如 name@example.com');
      statusEl.textContent = '表单存在 1 处校验错误，请修正工作邮箱后再提交。';
      emailInput.focus();
      return;
    }

    setEmailError(null);
    isSubmitting = true;
    form.setAttribute('aria-busy', 'true');
    submitBtn.setAttribute('aria-disabled', 'true');
    submitBtn.textContent = '正在发送…';
    statusEl.textContent = '正在发送邀请，请稍候…';

    try {
      const result = await sendInvite(email);
      if (!result.ok) {
        if (result.fieldErrors?.email) {
          setEmailError(result.fieldErrors.email);
          emailInput.focus();
        }
        statusEl.textContent = result.message ?? '提交未成功，请核对输入后重试。';
        return;
      }
      statusEl.textContent = '邀请已发送。';
    } catch {
      statusEl.textContent = '网络连接异常，已保留您的输入，请稍后重试。';
    } finally {
      isSubmitting = false;
      form.removeAttribute('aria-busy');
      submitBtn.removeAttribute('aria-disabled');
      submitBtn.textContent = '发送邀请';
    }
  };

  const onSubmit = (event: SubmitEvent): void => {
    void handleSubmit(event);
  };
  form.addEventListener('submit', onSubmit);
  return () => {
    form.removeEventListener('submit', onSubmit);
  };
}
```

## 反例

```html
<!-- 违规：缺少 <label> 与错误关联属性，按钮未显式声明 type，且无状态播报区 -->
<form id="unsafe-invite-form">
  <input id="unsafe-email" placeholder="请输入邮箱" />
  <button>发送邀请</button>
</form>
```

```ts
// 违规：无提交防重锁、仅靠红框与泛泛提示报错、失败时清空用户输入
function bindUnsafeForm(
  form: HTMLFormElement,
  emailInput: HTMLInputElement,
  postInvite: (email: string) => Promise<Response>
): void {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!emailInput.value.includes('@')) {
      emailInput.style.borderColor = 'red';
      window.alert('参数不合法');
      return;
    }

    try {
      const res = await postInvite(emailInput.value);
      if (!res.ok) {
        form.reset();
      }
    } catch {
      form.reset();
    }
  });
}
```

## 例外与不适用条件

- 无写副作用的即时搜索框或筛选条件栏无需设置提交防重锁，但应遵循 `FE-ASYNC-001` 防止过期查询覆盖当前筛选结果。
- 密码、短信/邮件一次性验证码（OTP）、支付安全码等安全敏感字段在校验或提交失败后，允许且通常应当遵循安全策略主动清空，而不强行保留明文输入。
- 若使用原生浏览器约束校验气泡作为极简内部工具默认方案，仍须评估其可定制性、辅助技术可读性与自定义服务端错误回显能力。

## 检查方式与覆盖边界

- **仅人工评审与业务级交互验收（`manual-only`）**：本仓未针对通用业务表单配置静态检查器，也未在示例工程中包含多字段写提交表单。
- **落地验收建议**：在业务项目中应结合组件/E2E 浏览器测试覆盖“空值或非法值提交定位首个错误并核对 `aria-invalid`/`aria-describedby`”“提交中连续双击仅发出 1 次请求”“服务端返回字段错误保留用户输入且释放提交锁”四条核心链路；涉及读屏器听觉播报时须补充真实辅助技术实测。
