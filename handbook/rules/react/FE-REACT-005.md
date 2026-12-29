---
id: FE-REACT-005
titleZh: React 受控输入同步回写，耗时结果单独更新
titleEn: Update controlled React inputs synchronously and defer expensive results separately
summaryEn: Keep text values defined, use checked for checkboxes and update the owner during onChange. Defer slow views without delaying the input itself.
level: 强制
chapter: '07'
domain: REACT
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
    - name: React
      version: 19.x
  metaFrameworks: []
  scenarios:
    - 异步回填的筛选栏、受控复选框和可复用输入组件
sources:
  - key: react-input-contract
    basis: 受控文本框用字符串 value，复选框用布尔 checked。同一实例不能在受控与非受控之间切换。
    boundary: React DOM 对原生 input 的要求。组件库可能另有明确的空值和事件协议。
  - key: react-use-deferred
    basis: useDeferredValue 可让慢视图稍后渲染，不减少每次输入产生的请求。
    boundary: 只有实测存在阻塞时才考虑延迟结果。
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: '选择器拦截受控 value 无 onChange 又无 readOnly 的 input/textarea/select（输入被锁死，spread 放行），覆盖 JSX 与夹具；父组件异步回填、输入模式切换与草稿寿命仍靠评审与测试，现有筛选样板未覆盖。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（受控 value 缺 onChange/readOnly；诊断消息带规则 ID，spread 放行）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - node-js-scripts
        - react-tsx
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
  fixtures:
    - fixtures/lint/compliant/fe-react-005-controlled-input.tsx
    - fixtures/lint/violations/fe-react-005-controlled-input.tsx
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 状态拥有者是否在输入事件内更新？是否从接口默认值覆盖了用户已改动的字段？
exceptions:
  allowed: true
  summary: 非受控输入交给 DOM 保存当前值，只提供初始值。
  conditions:
    - 仅提交时读取或明确只读，不需要逐键同步。
  approvalAndVerification: 给出回填、编辑和重置的顺序，按用户最后一次有效编辑验收。
relatedRules:
  - FE-CMP-004
  - FE-REACT-004
  - FE-CMP-002
  - FE-ASYNC-001
  - FE-VUE-001
keywords:
  zh:
    - React受控输入
    - 输入回跳
    - 复选框
    - 异步回填
  en:
    - controlled input
    - uncontrolled input
    - caret jump
    - checked
    - useDeferredValue
---

## 正文规定

决定谁保存当前值。可编辑的受控文本框从首帧提供字符串 `value`，复选框提供布尔 `checked`，在 `onChange` 内同步接收 DOM 的新值。封装组件要把值和变更回调交给同一个拥有者。异步回填到达前若允许编辑，应按字段判断是否仍可覆盖（草稿冲突处理见 `FE-CMP-004`）。其他控件同理：`select`/`textarea` 用字符串 `value`（`select multiple` 的 `value` 是字符串数组，`input`/`select` 的 `value` 也可为 number），单选组用 `checked` 表达选中项；`file` 输入不可受控（浏览器不允许程序设置其值），只能读 `files`，清空可把 `value` 设为空串或用 `key` 重置。IME 组字口径（与 `FE-CMP-002`、`FE-VUE-001` 一致）：父级不得逐键变换输入（如 trim/大写）再回写，变换放到失焦或提交时；确需外部同步时，组件跟踪组字状态，组字期间不回写输入框，组字结束后再同步最新外部值。

把标准化、远端查重和慢列表更新从逐键回写中拆开。需要降低渲染优先级时，可让慢子树消费 `useDeferredValue` 的结果，配合能跳过重复渲染的组件边界；多个筛选参数要作为一个对象整体延迟，不能只延迟其中一个、其余同步传入，否则慢列表会拿到从未存在过的参数组合。涉及请求次数和时序时另做去抖与过期保护。

## 原因与典型错误后果

等待接口返回才回写，React 可能把 DOM 恢复为上次渲染的值。初始 `undefined` 后又传入字符串会切换控制模式。复选框的 `value` 表示表单提交值，不能说明勾选状态。

## 正例

父级把关键字初始化为 `''`、缺货开关初始化为 `false`，将对应状态更新函数直接传给筛选栏。`useMemo` / `useDeferredValue` 与 `SlowResultList`（已用 `memo` 包裹的慢子树）由父级模块导入/定义，此处为节选；`aria-busy` 落在包住慢列表的 `section` 上，保证它真的进 DOM。

```tsx
type Filters = {
  query: string;
  setQuery: (query: string) => void;
  missing: boolean;
  setMissing: (checked: boolean) => void;
};

function StockFilters({ query, setQuery, missing, setMissing }: Filters) {
  // 筛选参数作为一个对象整体延迟：只延迟 query、同步传 missing，
  // 慢列表会用旧 query + 新 missing 渲染出从未存在过的组合
  const filters = useMemo(() => ({ query, missing }), [query, missing]);
  const deferredFilters = useDeferredValue(filters);
  const isStale = deferredFilters !== filters;
  return (
    <>
      <label>
        品名
        {/* 逐键直传不变换；trim 这类标准化放到失焦，组字期间不回写变换值 */}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onBlur={() => setQuery(query.trim())}
        />
      </label>
      <label>
        <input type="checkbox" checked={missing} onChange={(e) => setMissing(e.target.checked)} />
        只看缺货
      </label>
      <section aria-busy={isStale}>
        <SlowResultList query={deferredFilters.query} missing={deferredFilters.missing} />
      </section>
    </>
  );
}
```

## 反例

```tsx
<input
  aria-label="品名"
  value={query || undefined}
  onChange={(event) => {
    const next = event.target.value;
    setTimeout(() => setQuery(next), 300);
  }}
/>
```

## 例外与不适用条件

仅需提交时读取的文本框可用 `defaultValue` 配合表单读取。它只设置初值，不能用后来变化的默认值刷新当前编辑。只读字段可用 `readOnly` 明确表达意图。

## 检查方式与覆盖边界

延迟回填后连续输入、在中间插入字符、清空、用空格切换复选框。核对光标位置、父级值与提交内容，放行旧回填后编辑仍在。仅筛选结果变了无法证明受控输入契约正确。选择器静态拦截受控 `value` 无 `onChange` 又无 `readOnly` 的 `input`/`textarea`/`select`，正反例夹具在 `fixtures/lint/`。
