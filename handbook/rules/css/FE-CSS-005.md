---
id: FE-CSS-005
titleZh: 先找浮层的层叠上下文和裁剪祖先
titleEn: Diagnose stacking contexts before raising z-index
summaryEn: Compare sibling stacking contexts and clipping ancestors. Choose an overlay host that preserves both visibility and focus ownership.
level: 推荐
chapter: '03'
domain: CSS
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - css
  languageVersion: CSS positioning / stacking contexts
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 在滚动表格、吸顶导航和模态框中放置浮层
sources:
  - key: w3c-css-stacking
    basis: 父层绘制时将子层叠上下文视作整体。
    boundary: 不能通过比较任意两个后代的 z-index 推断全局先后。该登记指向 CSS2 visuren 的绘制顺序，不覆盖现代层叠上下文的触发条件。
  - key: w3c-css-position-3
    basis: CSS Positioned Layout §2.2：z-index 为 auto 时 fixed/sticky 仍形成层叠上下文、relative/absolute 不形成，根元素恒形成。
    boundary: 该节不列 transform/filter/isolation 等属性的触发条件（在各自模块定义），本条不宣称已有完整触发清单；核对具体属性时查其所属模块。
  - key: w3c-css-top-layer
    basis: 浏览器顶层的元素脱离普通祖先的裁剪与绘制限制。
    boundary: 普通挂载节点不会自动变成浏览器顶层。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 示例仅展示绘制关系。锚点定位、碰撞避让和键盘行为需要实际页面验证。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 在首行和末行打开浮层，滚动并缩放。浮层应重新对准目标或按设计关闭。检查可见项能否点击，关闭后焦点是否回到调用点。
exceptions:
  allowed: true
  summary: 仅在局部叠放的标记可留在原容器。
  conditions:
    - 需要随滚动内容裁剪的标注，应明确跟随目标滚动和消失的条件。
  approvalAndVerification: 检查挂载位置、滚动及焦点三者的一致性。
relatedRules:
  - FE-CSS-003
  - FE-CSS-008
  - FE-A11Y-001
  - FE-HTML-005
keywords:
  zh:
    - 浮层遮挡
    - 层叠上下文
    - 弹层被裁剪
    - 定位
    - 层级
    - 被裁掉
    - 下拉被挡住
    - 菜单看不见
    - 浮层被截断
    - 菜单裁掉
    - 下拉框截断
    - 弹层被挡住
  en:
    - stacking context
    - z-index
    - top layer
    - clipping
    - overlay
---

## 正文规定

浮层被遮挡时，沿 DOM 向上找创建层叠上下文的祖先，在最近共同层级比较先后。再检查滚动与裁剪祖先、实际包含块和浮层坐标。单独调大后代 `z-index` 解决不了祖先层级落后或裁剪。

常规浮层可挂到同一视图内、裁剪区外的宿主。模态内的选择器仍要留在可交互和可聚焦的范围内：挂到 `body` 下会被模态的 inert 挡住。进浏览器顶层有两条路，语义不一样：`popover`（`showPopover()`）是非模态的，Esc 和点外部轻关闭；`dialog.showModal()` 是模态的，外部 inert、焦点困在里面。选哪条先想清楚要不要模态，再核对打开顺序、关闭行为和焦点恢复。

## 原因与典型错误后果

表格正文和工具栏分别处于第 1 和第 2 层。正文菜单即使设为 9999 也随正文一起绘制。把模态框内的菜单随意移到 `body` 下，又可能落到模态框背后。

## 正例

```css
/* DOM：.report > .report__toolbar + .report__body + .report__overlay，三个兄弟节点。
   浮层与工具栏位于滚动区之外。坐标按触发点算好后写入 top/left（或用锚点定位），
   下面的 inset 只是示意层级关系，不是贴在左上角交付。 */
.report__body {
  position: relative;
  z-index: 1;
  overflow: auto;
}
.report__toolbar {
  position: relative;
  z-index: 2;
}
.report__overlay {
  position: absolute;
  z-index: 3;
  inset: 0 auto auto 0;
}
.report {
  position: relative;
}
```

## 反例

```css
.report__body {
  position: relative;
  z-index: 1;
  overflow: hidden;
}
.report__toolbar {
  position: relative;
  z-index: 2;
}
.report__body .menu {
  position: absolute;
  z-index: 9999;
}
```

## 例外与不适用条件

仅在局部叠放的标记可留在原容器。需要随滚动内容裁剪的标注，应明确跟随目标滚动和消失的条件。

## 检查方式与覆盖边界

在首行和末行打开浮层，滚动并缩放。浮层应重新对准目标或按设计关闭。检查可见项能否点击，关闭后焦点是否回到调用点。

示例仅展示绘制关系。锚点定位、碰撞避让和键盘行为需要实际页面验证。
