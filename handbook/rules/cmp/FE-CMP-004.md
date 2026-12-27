---
id: FE-CMP-004
titleZh: 区分受控值、初始值和带版本的编辑草稿
titleEn: Separate controlled values from versioned drafts
summaryEn: Choose an owner for each field. Initialize a draft once per editing session and reconcile background changes without overwriting dirty input.
level: 推荐
chapter: '06'
domain: CMP
status: active
introducedIn: 0.1.0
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
    - javascript
    - typescript
  languageVersion: ES2022+ / TypeScript 6.0
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 新增编辑共用表单、后台刷新和切换记录
sources:
  - key: react-controlled-state
    basis: React 文档按某一信息由父级输入还是内部状态驱动来讨论受控与非受控。
    boundary: 具体表单控件的受控协议以所用框架为准。
  - key: lx-engineering-policy
    basis: 以编辑会话区分初始快照与未保存修改。
    boundary: 版本冲突检测依赖服务端提供并核验版本。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本例只处理一条刷新通知，调用方保存已发现的冲突，直至明确解决。本仓未自动验证业务表单生命周期。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 编辑甲的版本 3 并输入新名称，再推送版本 4。检查名称和基准版本 3 都保留，同时提示冲突。未修改的对照组应显示版本 4。
exceptions:
  allowed: true
  summary: 只读详情可始终跟随权威数据。
  conditions:
    - 示例假定同一对象版本单调递增，若服务只返回不透明标签，应按协议比较并单独防护读取乱序。
  approvalAndVerification: 核对编辑会话切换、保存失败和冲突解决动作。
relatedRules:
  - FE-CMP-001
  - FE-CMP-002
  - FE-UX-002
  - FE-API-002
keywords:
  zh:
    - 受控组件
    - 非受控
    - 未保存草稿
    - 表单回填
    - 编辑冲突
    - 属性更新覆盖草稿
    - 草稿
  en:
    - controlled input
    - uncontrolled
    - default value
    - dirty draft
    - prop refresh overwrites draft
    - background refresh
---

## 正文规定

同一个字段只选一个当前值所有者。受控模式读取上游 `value` 并报告变更意图。非受控模式只在初始化或明确重置时采用 `defaultValue`，不要每次收到新属性都重置用户输入。不同字段可采用不同模式。

进入编辑时记下对象和基准版本，新增时单独建立空草稿。后台刷新可以更新未改动的表单。已修改时保留草稿并提示冲突，不得偷偷把基准版本替换为新版本。切换记录前决定保存、暂存还是放弃。

## 原因与典型错误后果

用户编辑甲的地址时，后台收到新版甲。直接覆盖会丢字。只更新版本却保留旧草稿，提交时又会绕过原本可发现冲突的版本检查。

## 正例

```ts
type Entry = { id: string; version: number; name: string };
type Draft = Entry & { dirty: boolean };

export function onRefresh(draft: Draft, next: Entry) {
  if (draft.id !== next.id || next.version <= draft.version) {
    return { draft, conflict: false };
  }
  if (draft.dirty) return { draft, conflict: true };
  return { draft: { ...next, dirty: false }, conflict: false };
}
```

## 反例

```ts
function overwriteDraft(draft: { name: string; dirty: boolean }, refreshedName: string) {
  draft.name = refreshedName;
  draft.dirty = false;
}
```

## 例外与不适用条件

只读详情可始终跟随权威数据。示例假定同一对象版本单调递增，若服务只返回不透明标签，应按协议比较并单独防护读取乱序。

## 检查方式与覆盖边界

编辑甲的版本 3 并输入新名称，再推送版本 4。检查名称和基准版本 3 都保留，同时提示冲突。未修改的对照组应显示版本 4。

本例只处理一条刷新通知，调用方保存已发现的冲突，直至明确解决。本仓未自动验证业务表单生命周期。
