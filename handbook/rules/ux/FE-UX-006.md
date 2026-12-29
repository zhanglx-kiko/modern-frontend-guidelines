---
id: FE-UX-006
titleZh: 按后果设计确认、撤销和最终反馈
titleEn: Choose confirmation or undo according to the actual consequences
summaryEn: Show the affected records and irreversible effects before committing. Offer undo only when the original outcome can really be reversed and confirm the final state.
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
    - 删除数据、撤销权限、批量送审和产生法律或资金承诺的操作
sources:
  - key: w3c-wcag22
    basis: 本条仅引用 WCAG 2.2 3.3.4（法律承诺、金融交易、指定数据修改或删除、测试答案提交须满足可逆、检查或确认之一）；撤销时限另按 2.2.1 Timing Adjustable 核对。登记表 section 中其余准则不构成本条依据。
    boundary: 不要求所有按钮都弹确认框，也不意味着确认后就无需服务端权限校验。
  - key: w3c-aria-apg-dialog
    basis: APG 建议难以逆转的终局操作在模态确认时考虑先聚焦破坏性较低的选项。
    boundary: 仅适用于已选择模态交互的场景。
  - key: lx-engineering-policy
    basis: 让用户在不可逆动作前知情，且成功、撤销和未知状态均有真实依据。
    boundary: 可撤销时限、保留期限和审批权由业务系统决定。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 实际撤销、权限变化和恢复时限须由业务联调确认。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 操作对象在确认期间改变后能否被误操作？
    - 超时或撤销被拒后，原状态和正确恢复入口是否可见？
exceptions:
  allowed: true
  summary: 以真实可撤销能力替代额外确认。
  conditions:
    - 低风险、即时可逆且对象明确的动作可直接执行并提供恢复。
  approvalAndVerification: 核对撤销有效期、操作主体、服务端终态和键盘路径。
relatedRules:
  - FE-UX-005
  - FE-API-002
  - FE-A11Y-001
  - FE-UX-003
keywords:
  zh:
    - 危险操作
    - 删除确认
    - 撤销
    - 成功反馈
    - 二次确认
    - 不可逆
  en:
    - destructive action
    - undo
    - confirmation
    - delete record
    - irreversible
---

## 正文规定

不可逆或影响他人的操作在执行前必须让用户核对对象、数量和影响。显示可区分的名称及必要标识，明确是否可恢复。确认后提交核对过的对象与版本，发生范围或版本变化时停止并重新确认。禁止把点击、受理或结果未知显示为已完成。

如果承诺“撤销”，必须能在声明期限内恢复业务结果。期限长短参考 WCAG 2.2.1（时限可调整/可延长）评估——撤销窗口是否属其管辖有争议且该准则有 essential 等例外，不要把 2.2.1 当作撤销期限的直接判据；工程上不得给过短且不可延长的撤销窗口。让用户通过键盘找到入口，给出足够的操作机会，必要时在历史记录中保留入口。撤销也可能失败，失败后保留权威状态、解释原因和后续办法。无法挽回的外部通知、付款或权限后果要提前说明。

按 WCAG 2.2 AA 验收时，对 3.3.4 涵盖的提交至少提供可逆、检查并可纠正输入错误，或最终提交前复核、确认并可修改中的一种保障。

## 原因与典型错误后果

仅从本地数组移除一行再把它放回去，无法证明服务器恢复了记录。用户会因为看到了“已撤销”而停止补救。

## 正例

```html
<dialog aria-labelledby="delete-title" aria-describedby="consequence">
  <h2 id="delete-title">永久删除部门“西区”（D-17）？</h2>
  <p id="consequence">该部门的 4 条分配规则会一并删除，无法撤销。</p>
  <button type="button" autofocus>取消</button>
  <button type="button">永久删除西区</button>
</dialog>
```

此段只说明确认内容。实际模态交互按 `FE-A11Y-001` 处理。服务端再核权限及依赖数量变化，收到确认回执后才移除记录。

## 反例

```js
// 删除请求尚未完成就提示成功，撤销操作也只改本地数据。
startDeletion(row.id);
removeFromView(row);
toast('已删除', { undo: () => insertIntoView(row) });
```

## 例外与不适用条件

把条目移到可恢复的回收站时，可以直接执行并提供恢复，永久清空需另评风险。不能为每个低风险开关都增加重复确认。

## 检查方式与覆盖边界

在确认期间改变依赖数量，验证原请求不能继续删除。分别让删除成功、拒绝、结果未知，让撤销成功、超期或权限不足。刷新后核对权威记录、关联对象与页面提示是否一致。真实业务测试不能由弹框截图代替。
