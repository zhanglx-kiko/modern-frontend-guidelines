# FE-REACT-004 · Tie React draft state to component type and sibling keys

**执行摘要** 用组件类型和同级 key 界定 React 草稿的寿命。

> v1.0.0 · 【强制】 · Keep component types stable and key editable rows by persistent IDs. Decide what survives removal before resetting a subtree.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x

**场景信号** 批量调价时插入、重排商品行或切换编辑对象

## 正文规定

可编辑的同级行必须使用稳定、唯一的记录标识。在父组件外定义行组件，保持组件类型稳定。行内有多个控件时，把 `key` 放在 `map` 直接返回的组件或显式 `Fragment` 上。需要在切换记录时重置的局部状态，应限定在相应子树内。

先决定草稿能否随行消失。翻页或过滤会把行从树上移除。需要找回的草稿应提前按记录标识存到仍挂载的上层，或在离开前完成保存或确认。React 19.2+ 还有一条保状态路径：`<Activity mode="hidden">` 隐藏子树时保留其状态与 DOM、卸载其 Effects，重新可见时恢复状态并重建 Effects，适合大概率会回看的标签页/步骤；它不是持久化，隐藏子树仍占内存并以低优先级渲染，Effects 的清理仍须写对。

## 验证方法

人工评审 · 仅人工评审

- 行组件是否在父组件外定义，键是否在显示顺序变化时保持稳定？
- 草稿随行消失、上提还是用 Activity 保留，约定是否写明？过滤掉再恢复时按约定清空还是找回？

**例外** 没有局部状态、焦点和行级身份的静态位置可以按位置展示。

**关联规则** [FE-CMP-003](./FE-CMP-003.md)、[FE-CMP-004](./FE-CMP-004.md)、[FE-CMP-001](./FE-CMP-001.md)、[FE-REACT-003](./FE-REACT-003.md)、[FE-REACT-007](./FE-REACT-007.md)、[FE-UX-002](./FE-UX-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-REACT-004 原条款](../references/03-components-react.md#fe-react-004)，读到下一条规则前停止。
