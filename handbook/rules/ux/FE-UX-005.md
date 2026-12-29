---
id: FE-UX-005
titleZh: 让表格选中项跟随业务记录，明确批量操作范围
titleEn: Bind selection to records and show the scope of bulk actions
summaryEn: Keep selected IDs stable through sorting. Tell users whether they selected the current page or all matches and verify the final target set before acting.
level: 强制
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
    - javascript
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 待审批表格、跨页多选与筛选后批量操作
sources:
  - key: w3c-aria-apg-sortable-table
    basis: APG 可排序表格示例使用原生表格、列头内按钮和当前排序列的 aria-sort。
    boundary: 这是演示可访问排序的一种方式，排序结果和选择策略由产品定义。
  - key: lx-engineering-policy
    basis: 选择应绑定业务标识和有效范围，实际发送对象与确认信息一致。
    boundary: 本页选择、跨页保留或服务端全量选择可以分别设计，不默认互换。
verification:
  methods:
    - browser
    - manual
  coverage: partial
  coverageSummary: Chromium 运行正文正反例，核对键盘排序前后的勾选项与清单。跨页和服务端批量执行需业务验收。
  checkers: []
  fixtures: []
  tests:
    - tests/e2e/business-examples.spec.ts
  manualReviewPoints:
    - 筛选、翻页或权限改变后，用户能否看清实际影响范围？
    - 批量执行请求中的标识是否与确认时的清单一致？
exceptions:
  allowed: true
  summary: 纯只读列表可以省略选择功能。
  conditions:
    - 无排序或批量能力的表格仅需满足实际表格语义。
  approvalAndVerification: 依据功能范围检查表头、行名称、可达性和排序结果。
relatedRules:
  - FE-CMP-003
  - FE-API-003
  - FE-API-006
  - FE-UX-006
keywords:
  zh:
    - 批量选择
    - 表格排序
    - 列表稳定身份
    - 跨页全选
    - 勾选错位
    - 批量操作
    - 勾选后翻页
    - 批量删除范围
  en:
    - bulk selection
    - sortable table
    - select all
    - row identity
    - cross-page selection
---

## 正文规定

勾选一笔记录后，无论升降序或刷新如何改变行位置，仍要选中原记录。用稳定、作用域内唯一的业务标识保存集合。让复选框名称包含可区分的对象，表头表明排序列和方向。普通数据表优先保留原生表头关联，排序动作提供键盘可达的按钮。

- 区分“选中本页 20 项”和“选中全部 327 条匹配结果”。前者只操作当前可选项，部分选中时正确表达混合状态。后者要有可核实的服务端查询范围、排除项和总数语义。
- 翻页、重筛和可见权限变化时，按约定清空或显式标出仍保留的选择数及取消入口。已失去授权的项不得作为有效目标继续提交。
- 执行前核对对象和数量。提交时冻结范围。若执行时才计算匹配集合，明确会包含之后匹配的记录。部分成功按 `FE-API-006` 处理。

## 原因与典型错误后果

用户选中第一行的订单 B，又按编号排序。若系统只记住“第一行”，确认框仍显示“一项”，真正被批量关闭的却成了订单 A。

## 正例

以下是单页、单实例的待选清单。订单号唯一，预览按当前可见顺序列出标识。两行 DOM 被移动时，复选框与记录一起移动。

```html
<table id="orders">
  <caption>
    待复核订单
  </caption>
  <thead>
    <tr>
      <th scope="col"><input type="checkbox" id="select-page" aria-label="选择本页全部订单" /></th>
      <th scope="col" aria-sort="descending"><button type="button">订单号</button></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><input type="checkbox" value="B" aria-label="选择订单 B" /></td>
      <th scope="row">B</th>
    </tr>
    <tr>
      <td><input type="checkbox" value="A" aria-label="选择订单 A" /></td>
      <th scope="row">A</th>
    </tr>
  </tbody>
</table>
<p role="status" id="selection">本页未选择</p>
```

```js
function mountSelection(table, output) {
  const selected = new Set();
  const body = table.tBodies[0];
  const header = table.querySelector('[aria-sort]');
  const boxes = () => [...body.querySelectorAll('input')];
  const selectPage = table.querySelector('#select-page');
  selectPage.onchange = () => {
    for (const box of boxes()) {
      if (selectPage.checked) selected.add(box.value);
      else selected.delete(box.value);
    }
    sync();
  };
  function sync() {
    const ids = [];
    for (const box of boxes()) {
      box.checked = selected.has(box.value);
      if (box.checked) ids.push(box.value);
    }
    // 全选框混合态：部分选中时 indeterminate，且不冒充全选
    selectPage.checked = ids.length > 0 && ids.length === boxes().length;
    selectPage.indeterminate = ids.length > 0 && ids.length < boxes().length;
    const text = ids.length ? '本页已选 ' + ids.join('、') : '本页未选择';
    // 状态文本未变化时不重写 role="status"，避免重复播报（见 FE-A11Y-002）
    if (output.textContent !== text) output.textContent = text;
  }
  body.onchange = ({ target }) => {
    if (target.checked) selected.add(target.value);
    else selected.delete(target.value);
    sync();
  };
  header.querySelector('button').onclick = () => {
    const asc = header.getAttribute('aria-sort') === 'descending';
    const rows = [...body.rows];
    // ID 排序须用业务比较器：localeCompare 默认会把 A2 排在 A17 之后，
    // 含数字的标识至少启用 numeric 排序，真实规则以业务定义为准
    rows.sort((a, b) =>
      a.cells[1].textContent.localeCompare(b.cells[1].textContent, undefined, {
        numeric: true
      })
    );
    // 程序化重排前记录焦点所在行，移动节点后恢复，避免焦点丢失
    const focusedValue =
      document.activeElement instanceof HTMLInputElement ? document.activeElement.value : null;
    body.append(...(asc ? rows : rows.reverse()));
    if (focusedValue !== null) {
      body.querySelector(`input[value="${CSS.escape(focusedValue)}"]`)?.focus();
    }
    header.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
    sync();
  };
}
```

## 反例

复用同一表格。下面的实现将勾选位置带到新的排序结果，视觉勾选与待处理对象一起换成另一笔订单。

```js
function mountSelection(table, output) {
  const body = table.tBodies[0];
  const boxes = () => [...body.querySelectorAll('input')];
  let positions = [];
  body.onchange = () => {
    positions = boxes().map((box) => box.checked);
  };
  table.querySelector('button').onclick = () => {
    body.append(...[...body.rows].reverse());
    boxes().forEach((box, i) => (box.checked = positions[i]));
    const ids = boxes()
      .filter((box) => box.checked)
      .map((box) => box.value);
    output.textContent = '本页已选 ' + ids.join('、');
  };
}
```

## 例外与不适用条件

没有批量操作的明细表不必引入复选框。支持全量选择的远程集合可使用服务端选择令牌加排除项，范围变化或令牌过期时要求重新确认。

## 检查方式与覆盖边界

`tests/e2e/business-examples.spec.ts` 在 Chromium 中用键盘勾选 B 并排序，核对行次序、表头状态、实际选中值和可见清单。反例在同样操作后错选 A。产品还须翻页、换筛选、撤权后核对最终请求与服务端受影响记录。
