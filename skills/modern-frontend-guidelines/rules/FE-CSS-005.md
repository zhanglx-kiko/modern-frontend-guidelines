# FE-CSS-005 · Diagnose stacking contexts before raising z-index

**执行摘要** 先找浮层的层叠上下文和裁剪祖先。

> v1.0.0 · 【推荐】 · Compare sibling stacking contexts and clipping ancestors. Choose an overlay host that preserves both visibility and focus ownership.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime/test；语言 css (CSS positioning / stacking contexts)

**场景信号** 在滚动表格、吸顶导航和模态框中放置浮层

## 正文规定

浮层被遮挡时，沿 DOM 向上找创建层叠上下文的祖先，在最近共同层级比较先后。再检查滚动与裁剪祖先、实际包含块和浮层坐标。单独调大后代 `z-index` 解决不了祖先层级落后或裁剪。

常规浮层可挂到同一视图内、裁剪区外的宿主。模态内的选择器仍要留在可交互和可聚焦的范围内：挂到 `body` 下会被模态的 inert 挡住。进浏览器顶层有两条路，语义不一样：`popover`（`showPopover()`）是非模态的，Esc 和点外部轻关闭；`dialog.showModal()` 是模态的，外部 inert、焦点困在里面。选哪条先想清楚要不要模态，再核对打开顺序、关闭行为和焦点恢复。

## 验证方法

人工评审 · 仅人工评审

- 在首行和末行打开浮层，滚动并缩放。浮层应重新对准目标或按设计关闭。检查可见项能否点击，关闭后焦点是否回到调用点。

**例外** 仅在局部叠放的标记可留在原容器。

**关联规则** [FE-CSS-003](./FE-CSS-003.md)、[FE-CSS-008](./FE-CSS-008.md)、[FE-A11Y-001](./FE-A11Y-001.md)、[FE-HTML-005](./FE-HTML-005.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CSS-005 原条款](../references/01-foundations-html-css.md#fe-css-005)，读到下一条规则前停止。
