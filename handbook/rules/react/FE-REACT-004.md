---
id: FE-REACT-004
titleZh: 用组件类型和同级 key 界定 React 草稿的寿命
titleEn: Tie React draft state to component type and sibling keys
summaryEn: Keep component types stable and key editable rows by persistent IDs. Decide what survives removal before resetting a subtree.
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
    - 批量调价时插入、重排商品行或切换编辑对象
sources:
  - key: react-state-position
    basis: React 按渲染树中的位置、组件类型和 key 关联状态。组件移出树后其本地状态会丢失。
    boundary: 只适用于 React 子树的状态身份，哪一层保留草稿由应用决定。
  - key: react-activity
    basis: React 19.2+ 官方参考：<Activity mode="hidden"> 以 display:none 隐藏子树、销毁其 Effects，状态与 DOM 保留，隐藏期仍以低优先级响应新 props 重渲染；恢复 visible 时还原状态并重建 Effects。
    boundary: 它不是持久化，隐藏子树仍占内存，Effects 清理仍须写对；19.2 以下没有这条路径。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 目录样板有带键列表，没有覆盖带局部草稿的插入、重排与移除。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 行组件是否在父组件外定义，键是否在显示顺序变化时保持稳定？
    - 草稿随行消失、上提还是用 Activity 保留，约定是否写明？过滤掉再恢复时按约定清空还是找回？
exceptions:
  allowed: true
  summary: 没有局部状态、焦点和行级身份的静态位置可以按位置展示。
  conditions:
    - 列表位置固定，没有插入、重排或删除，也没有行内编辑。
  approvalAndVerification: 评审时说明列表不变量，用插入行测试复核适用条件。
relatedRules:
  - FE-CMP-003
  - FE-CMP-004
  - FE-CMP-001
  - FE-REACT-003
  - FE-REACT-007
  - FE-UX-002
keywords:
  zh:
    - React列表错位
    - 行内编辑
    - 草稿丢失
    - 组件重挂载
  en:
    - react row identity
    - preserve draft
    - key reset
    - nested component
---

## 正文规定

可编辑的同级行必须使用稳定、唯一的记录标识。在父组件外定义行组件，保持组件类型稳定。行内有多个控件时，把 `key` 放在 `map` 直接返回的组件或显式 `Fragment` 上。需要在切换记录时重置的局部状态，应限定在相应子树内。

先决定草稿能否随行消失。翻页或过滤会把行从树上移除。需要找回的草稿应提前按记录标识存到仍挂载的上层，或在离开前完成保存或确认。React 19.2+ 还有一条保状态路径：`<Activity mode="hidden">` 隐藏子树时保留其状态与 DOM、卸载其 Effects，重新可见时恢复状态并重建 Effects，适合大概率会回看的标签页/步骤；它不是持久化，隐藏子树仍占内存并以低优先级渲染，Effects 的清理仍须写对。

## 原因与典型错误后果

按位置复用会把甲商品备注留给刚插入的乙。每次父组件渲染都重新声明行组件，即使键没改，类型也变了。输入时组件反复挂载，可能丢失光标和未提交值。

## 正例

此处只在当前列表内排序。SKU 是唯一且不可修改的库存编号。

```tsx
import { useState } from 'react';

function Note({ sku }: { sku: string }) {
  const [text, setText] = useState('');
  return (
    <label>
      {sku} 备注
      <input value={text} onChange={(event) => setText(event.target.value)} />
    </label>
  );
}

export function PriceNotes({ skus }: { skus: readonly string[] }) {
  // 列表容器语义由本组件提供（或注明由调用方提供），不要只返回裸数组
  return (
    <ul>
      {skus.map((sku) => (
        <li key={sku}>
          <Note sku={sku} />
        </li>
      ))}
    </ul>
  );
}
```

## 反例

相同的行组件按下标复用（`Note` 定义承接正例）。向首行之前插入新商品后，旧备注仍留在第一个位置。

```tsx
function PriceNotes({ skus }: { skus: readonly string[] }) {
  return skus.map((sku, index) => <Note key={index} sku={sku} />);
}
```

## 例外与不适用条件

固定周一到周日的七个显示位置可以用位置表示。一个记录同时出现两次且拥有独立草稿时，应使用行实例的持久标识。键只需在同级唯一，不能靠相同键在两个父节点之间转移状态。

## 检查方式与覆盖边界

在 A 行输入“待核价”，在其前插入 B，再倒序。检查 A 仍显示这句话，B 为空。改变父组件的无关设置，核对输入节点没有被替换。再过滤掉 A 后恢复，按业务事先约定判断应清空还是找回（草稿上提与版本化处理见 `FE-CMP-004`，列表身份口径见 `FE-CMP-003`）。这些操作需在业务组件验证。`react/jsx-key`、`react/no-array-index-key` 类 lint 可静态拦截一部分无键/下标键，但本仓未装 react 插件、尚未为本条登记 checker 与成对夹具，故覆盖仍标 manual-only，登记后改 partial。核查时另问两句：草稿随行消失还是上提/Activity 保留，约定写在哪；过滤掉再恢复时按约定清空还是找回。
