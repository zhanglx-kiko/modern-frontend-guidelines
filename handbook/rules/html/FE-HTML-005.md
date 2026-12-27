---
id: FE-HTML-005
titleZh: 把行导航与独立操作分开，区分事件传播和默认行为
titleEn: Keep row links separate from actions
summaryEn: Render adjacent links and buttons. Scope delegated clicks to the intended action and its row in the target list, and cancel only the default behavior you actually replace.
level: 强制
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
    - 带下载、收藏或撤销按钮的可点击行及动态列表事件委托
sources:
  - key: whatwg-anchor-content
    basis: a 的内容模型限制交互后代、嵌套 a 和指定 tabindex 的后代。
    boundary: 不能用事件拦截修复不合法的内容模型。
  - key: whatwg-html-button
    basis: button 的内容模型也排除交互后代和指定 tabindex 的后代。
    boundary: 链接和按钮可以作为同级元素。
  - key: whatwg-dom-events
    basis: stopPropagation 影响传播，preventDefault 在可取消且非被动监听时设置取消标志。
    boundary: 事件取消不等于停止其他监听器。
  - key: w3c-aria-apg-button
    basis: 切换按钮保持标签稳定，用 aria-pressed 表达状态，支持回车和空格激活。
    boundary: 本例让原生按钮产生 click。收藏动作和列表层级由业务结构确定。
verification:
  methods:
    - static
    - browser
    - manual
  coverage: partial
  coverageSummary: '选择器查 JSX 里 a/button 内嵌 button/a/input/select/textarea；事件传播与默认行为那半、跨组件嵌套查不到，仍靠浏览器测试与评审。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（诊断消息带规则 ID；带 spread 的元素放行）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - react-tsx
        - unit-test-ts
        - node-js-scripts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - tests/unit/contracts.test.ts
        - scripts/generate.mjs
  fixtures:
    - fixtures/lint/compliant/fe-html-005-nested.tsx
    - fixtures/lint/violations/fe-html-005-nested.tsx
  tests:
    - tests/e2e/business-examples.spec.ts
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 检查动作标识和所属行。点击文字、图标或用键盘激活时，只有目标按钮切换一次，焦点离开后仍能辨认状态。
exceptions:
  allowed: true
  summary: 链接可以包含非交互的图文。
  conditions:
    - 涉及 Shadow DOM 时，事件可能重新定向，应通过组件明确发出的事件或适当的事件路径核对归属。
  approvalAndVerification: 核对每个激活目标以及默认行为的处理者。
relatedRules:
  - FE-HTML-001
  - FE-HTML-002
  - FE-PERF-003
  - FE-CSS-006
  - FE-A11Y-006
keywords:
  zh:
    - 交互嵌套
    - 事件冒泡
    - 事件委托
    - 默认行为
    - 整行点击
  en:
    - nested interactive elements
    - event delegation
    - stopPropagation
    - preventDefault
---

## 正文规定

不得在链接中放独立按钮，或在按钮里嵌入其他交互控件。将标题链接和操作按钮并列。委托监听时从实际点击目标向上匹配业务动作，再核对所属行和列表。`aria-pressed` 表达状态，不能用来认定收藏动作。

只有接管浏览器默认动作时才调用 `preventDefault()`，并确认事件可取消且监听器不是被动的。`stopPropagation()` 不会取消导航，也不会阻止同一轮中同一节点余下的监听器。

## 原因与典型错误后果

把整行包成链接再嵌入“收藏”按钮，事件处理即使恰好符合鼠标预期，内容模型仍不成立。若只检查 `event.target.dataset`，点击按钮文字和内部图标还可能得到不同结果。

## 正例

本例只处理 `#reports` 直接子行里的收藏按钮，按钮外面包一层容器也没关系。点击文字或图标都能找到按钮，回车与空格由原生按钮生成 `click`。焦点轮廓由浏览器绘制；“已收藏”状态文本带 `aria-hidden="true"`，显现后也只给眼睛看，不进入按钮的可访问名称，名称前后不变，状态靠 `aria-pressed` 表达。

```html
<ul id="reports">
  <li>
    <a href="/report/7">七月报表</a>
    <button type="button" data-action="favorite" aria-pressed="false">
      <span aria-hidden="true">★</span>
      <span>收藏</span>七月报表
      <span aria-hidden="true" data-status hidden>已收藏</span>
    </button>
  </li>
</ul>
<script>
  const reports = document.getElementById('reports');
  reports.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const action = event.target.closest('button[data-action="favorite"]');
    const row = action?.closest('li');
    if (!row || row.parentElement !== reports) return; // 只认 #reports 的直接子行
    const pressed = action.getAttribute('aria-pressed') !== 'true';
    action.setAttribute('aria-pressed', String(pressed));
    action.querySelector('[data-status]').hidden = !pressed;
  });
</script>
```

## 反例

只用 `button[aria-pressed]` 会误收本行其他切换按钮。只判断 `action.closest('ul')` 也会越过内层 `ol`，把内层动作算到外层。下面的按钮还直接嵌入了链接。

```html
<a href="/report/7">
  七月报表
  <button type="button" onclick="event.stopPropagation()">收藏</button>
</a>
<script>
  // 违规委托一：只按 aria-pressed 匹配，会误收同行其他切换按钮
  reports.addEventListener('click', (event) => {
    const action = event.target.closest('button[aria-pressed]');
    // 违规委托二：只看 closest('ul')，内层 ol 里的动作也会算到外层
    if (action?.closest('ul') !== reports) return;
  });
</script>
```

## 例外与不适用条件

链接可以包含非交互的图文。涉及 Shadow DOM 时，事件可能重新定向，应通过组件明确发出的事件或适当的事件路径核对归属。

## 检查方式与覆盖边界

`tests/e2e/business-examples.spec.ts` 在 Chromium 中点击文字、图标并分别按回车和空格，核对每次只切换一次、名称不变、状态可见且 URL 不变。内层 `ul`、`ol` 和同一行的其他动作可以正常冒泡，外层不处理。回车打开标题链接只导航一次。收藏仅在本地切换，服务端写入与跨组件事件需另验。

- **静态检查切片（`static`，`partial`）**：JSX 里 `a`/`button` 内嵌 `button`/`a`/`input`/`select`/`textarea` 由选择器拦截，正反例夹具在 `fixtures/lint/`；事件传播与默认行为那半、跨组件嵌套查不到，仍靠浏览器测试与评审。
