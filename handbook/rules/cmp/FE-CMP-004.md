---
id: FE-CMP-004
titleZh: 区分受控值、初始值和带版本的编辑草稿
titleEn: Separate controlled values from versioned drafts
summaryEn: Choose an owner for each field. Initialize a draft once per editing session and reconcile background changes without overwriting dirty input.
level: 推荐
chapter: '06'
domain: CMP
status: active
introducedIn: '1.0.0'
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
  coverageSummary: 本例只处理一条刷新通知：冲突状态包含在返回类型中（kind 为 conflict 并携带新版），调用方保存该结果直至用户明确选择保留草稿或采用新版；dirty 为保守标记，是否报冲突以草稿与基准快照 baseName 的内容比较为准，改回原值不报冲突。版本冲突机制为凌霄版工程约定，React 来源只支撑受控/非受控区分。本仓未自动验证业务表单生命周期。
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
  - FE-CMP-007
  - FE-VUE-004
keywords:
  zh:
    - 受控组件
    - 非受控
    - 未保存草稿
    - 表单回填
    - 编辑冲突
    - 属性更新覆盖草稿
    - 草稿
    - 刷新覆盖输入
    - 未保存的输入
    - 没保存的输入
    - 草稿被覆盖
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

进入编辑时记下对象、基准版本和基准内容快照，新增时单独建立空草稿。是否真有分歧以草稿与基准快照比较为准：改了又改回原值等于没改，后台推新版时应直接采用，不得因保守的 dirty 标记误报冲突。后台刷新可以更新未改动的表单。已修改时保留草稿并提示冲突，不得偷偷把基准版本替换为新版本。切换记录前决定保存、暂存还是放弃。

## 原因与典型错误后果

用户编辑甲的地址时，后台收到新版甲。直接覆盖会丢字。只更新版本却保留旧草稿，提交时又会绕过原本可发现冲突的版本检查。

## 正例

```ts
type Entry = { id: string; version: number; name: string };
// baseName 是进入编辑时的基准快照：判分歧拿草稿和它比，不拿和新版比
type Draft = Entry & { dirty: boolean; baseName: string };

export type RefreshOutcome =
  | { readonly kind: 'switch-required'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'stale'; readonly draft: Draft }
  | { readonly kind: 'version-conflict'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'conflict'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'adopted'; readonly draft: Draft };

export function onRefresh(draft: Draft, next: Entry): RefreshOutcome {
  // 切换到另一条记录：返回显式信号，调用方必须先决定保存/暂存/放弃，
  // 禁止静默返回旧草稿让界面继续显示上一条记录
  if (draft.id !== next.id) return { kind: 'switch-required', draft, next };
  if (next.version < draft.version) return { kind: 'stale', draft };
  if (next.version === draft.version) {
    // 同版本但内容与基准不一致：服务端数据自相矛盾，显式信号上报，不静默吞掉
    return next.name === draft.baseName
      ? { kind: 'stale', draft }
      : { kind: 'version-conflict', draft, next };
  }
  // 真实分歧 = 草稿内容偏离基准快照；改回原值时 dirty 仍为真，但无分歧，直接采用新版。
  // 后台新版内容与草稿相同也不报冲突
  const diverged = draft.name !== draft.baseName;
  if (diverged && draft.name !== next.name) return { kind: 'conflict', draft, next };
  return { kind: 'adopted', draft: { ...next, dirty: false, baseName: next.name } };
}

// 冲突解决动作示例：保留草稿内容、把基准推进到新版，提交时仍带新版 version 做乐观锁校验。
// 参数不匹配（传错记录或版本未推进）是编程错误，显式抛错，不把草稿基准推进到别人的版本
export function keepDraftOnConflict(draft: Draft, next: Entry): Draft {
  if (draft.id !== next.id || next.version <= draft.version) {
    throw new Error(
      `冲突解决参数不匹配: draft=${draft.id}@${draft.version} next=${next.id}@${next.version}`
    );
  }
  return { ...draft, version: next.version, baseName: next.name, dirty: draft.name !== next.name };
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

本例只处理一条刷新通知：冲突状态包含在返回类型中（kind 为 conflict 并携带新版），调用方保存该结果直至用户明确选择保留草稿或采用新版；dirty 为保守标记，是否报冲突以草稿与基准快照 `baseName` 的内容比较为准。调用方须穷尽处理返回的每个 `kind`：`switch-required` 时先决定保存/暂存/放弃，不得只取 `draft` 字段继续显示旧记录；`version-conflict` 表示同版本内容不一致（服务端数据异常），须显式上报诊断，不得静默采用或丢弃。版本冲突机制为凌霄版工程约定，React 来源只支撑受控/非受控区分。本仓未自动验证业务表单生命周期。
