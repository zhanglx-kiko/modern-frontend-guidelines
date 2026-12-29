---
id: FE-UX-004
titleZh: 按草稿是否真正变化处理取消和离开
titleEn: Protect unsaved edits when users cancel or leave
summaryEn: Compare the editable values with the last confirmed snapshot. Cover in-app navigation and dismissal paths, and use browser unload prompts only as a limited fallback.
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
    - javascript
    - typescript
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 新增和编辑共用表单、路由跳转、抽屉取消及浏览器离开页面
sources:
  - key: mdn-beforeunload
    basis: MDN 说明离开提示依赖用户交互，浏览器控制提示文字，移动端事件可能不触发。
    boundary: 不承诺关闭页面时可靠保存，也不要求所有页面常驻监听。MDN 将该事件标为 Limited availability（非 Baseline），主要因为移动端触发不可靠、且需要用户先与页面交互（sticky activation）才可能提示；桌面端支持广泛，但不得据此承诺提示一定出现。
  - key: lx-engineering-policy
    basis: 以最近确认的编辑快照决定是否需要保护，统一处理取消和离开。
    boundary: 敏感字段、自动保存、离线持久化与恢复期限必须服从业务和安全约束。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 需人工结合路由、草稿存储与实际浏览器核验丢失风险。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 改回原值还会重复提醒吗？
    - 保存进行中继续编辑，旧回执会把新修改标成已保存吗？
exceptions:
  allowed: true
  summary: 已确认自动保存的内容可以直接离开。
  conditions:
    - 丢弃行为已明确且可恢复时可按产品约定省略二次提示。
  approvalAndVerification: 演练返回、刷新、断网与跨对象切换，核对可恢复范围。
relatedRules:
  - FE-CMP-004
  - FE-API-002
  - FE-UX-002
  - FE-A11Y-008
keywords:
  zh:
    - 未保存离开
    - 取消编辑
    - 草稿恢复
    - 离开提醒
    - 返回拦截
  en:
    - unsaved changes
    - dirty form
    - discard draft
    - beforeunload
    - navigation guard
---

## 正文规定

新增页用初始默认值，编辑页用已加载的权威记录，分别建立可编辑字段的比较基线。只按接口允许的等价语义比较。保存成功后用服务端确认的数据更新基线。提交后又改过的字段仍要保留。

在取消、抽屉关闭、浏览器后退、应用内跳转和切换对象时共用一套离开判断。存在可能丢失的修改时，说明将丢失哪个对象的内容，提供继续编辑和明确放弃的路径。选择继续编辑应留在原处且恢复焦点。保存结果未确认时，另行保留核对入口。

只在确有风险时注册 `beforeunload`。它可能不触发（移动端尤其不可靠，用户未与页面交互过时也可能不提示），提示文字也由浏览器控制。需要恢复的长表单应在允许时提前保存草稿，按用户和记录隔离，设置过期与清退策略。不得为方便恢复而保存口令等敏感值。

## 原因与典型错误后果

首次加载也会触发字段变更事件。按触碰次数判脏会让用户每次返回都收到警告，逐渐忽略真正的风险。无条件把迟到的保存回执设为“干净”又会丢失下一次编辑。

## 正例

以下是单个备注字段的应用内离开判断。示例按接口等价语义比较：服务端规范化（如 trim）后，若输入框仍是提交时的值则回写规范化结果，避免精确比较立刻判脏。只允许一次保存。

```js
// 片段假设页面已提供 note（输入框）、original（已加载的权威记录）与 saveNote（保存请求，
// 失败时抛错由调用方提示）。只允许一次保存，见正文说明。
let confirmed = original.note;
let saving = false;
function shouldBlockLeave() {
  return saving || note.value !== confirmed;
}
function afterSave(submitted, accepted) {
  confirmed = accepted.note;
  // 服务端做了 trim 等规范化且用户未再编辑时回写输入框；
  // 保存途中又改过的值不覆盖，仍按未保存修改处理。
  if (note.value === submitted) note.value = accepted.note;
  updateLeaveGuard(shouldBlockLeave());
}
// 注册时机：开始编辑、保存开始与结束时都要刷新守卫，不能只在保存成功后才调用，
// 否则编辑中/保存进行中离开时根本没人注册过 beforeunload。
note.addEventListener('input', () => updateLeaveGuard(shouldBlockLeave()));
async function onSave() {
  if (saving) return;
  saving = true;
  updateLeaveGuard(true); // 保存进行中离开同样有丢失风险
  const submitted = note.value;
  try {
    afterSave(submitted, await saveNote(submitted));
  } finally {
    saving = false;
    updateLeaveGuard(shouldBlockLeave()); // 保存失败且仍有修改时守卫保持注册
  }
}
// beforeunload 最小写法：仅确有丢失风险时注册，提示文字由浏览器控制。
// 同一函数重复 addEventListener 会被浏览器去重，不会叠加。
function updateLeaveGuard(block) {
  if (block) {
    window.addEventListener('beforeunload', preventLeave);
  } else {
    window.removeEventListener('beforeunload', preventLeave);
  }
}
function preventLeave(event) {
  event.preventDefault(); // 现代浏览器靠 preventDefault 触发离开提示
  event.returnValue = 'unsaved'; // legacy 触发靠非空真值，空串不触发；提示文字仍由浏览器控制
}
```

## 反例

```js
// 用户在保存过程中已经改了第二次，第一次回执却清掉了离开保护。
await save(draft);
dirty = false;
window.onbeforeunload = null;
```

## 例外与不适用条件

无写副作用的即时筛选通常可以直接关闭。已确认自动保存、可从历史版本恢复的编辑器可以省略重复确认，但应显示保存进度和失败状态。

## 检查方式与覆盖边界

分别执行未编辑、改后还原、修改后取消、提交途中再修改、保存失败及换账号。对照实际保存记录、当前输入和离开提示。移动端另验切后台后恢复，不把弹出一次提示当作草稿已持久化。
