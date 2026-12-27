---
id: FE-CSS-004
titleZh: 按内容选择 Flex 或 Grid，先验证最长的那一行
titleEn: Choose layout from content constraints
summaryEn: Wrap independent controls with Flexbox and align shared tracks with Grid. Preserve distinguishing text when translations or identifiers grow.
level: 推荐
chapter: '03'
domain: CSS
status: active
introducedIn: '0.1.0'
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
  languageVersion: Flexbox 1 / Grid 2
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 工具栏、可变字段列、长译文和无空格标识符
  browserBaseline: 示例使用 CSS min() 与逻辑尺寸属性，须核对目标浏览器
sources:
  - key: w3c-flex-sizing
    basis: Flex 可换行，主轴自动最小尺寸在特定条件下受内容限制。
    boundary: 单个子项能否缩小还取决于其最小尺寸和溢出属性。
  - key: w3c-grid-layout
    basis: Grid 支持二维轨道和自动重复，放置位置不改变默认阅读顺序。
    boundary: 选择何种布局与何时换列是工程判断。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓样板的宽度断言不能证明其他页面信息完整，需要人工检查。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 并列两个只有尾号不同的文件，换成两倍长度的按钮译文。从宽屏连续缩到 320 CSS 像素，确认能分辨并打开正确文件。
exceptions:
  allowed: true
  summary: 上下顺排的简单文档可以直接使用普通流。
  conditions:
    - 需要二维关系的数据表按 FE-A11Y-003 保留局部滚动，避免强行折行破坏对应关系。
  approvalAndVerification: 用业务最长样本验证临界宽度前后状态。
relatedRules:
  - FE-CSS-002
  - FE-HTML-003
  - FE-A11Y-003
keywords:
  zh:
    - 弹性布局
    - 网格
    - 长译文
    - 长文本截断
    - 溢出
    - 文件名
  en:
    - flex wrap
    - grid tracks
    - long translation
    - ellipsis
    - overflow
---

## 正文规定

一组可独立换行的操作优先考虑 Flex。需要各行共用列宽时，考虑 Grid。用内容开始挤压的宽度决定何时换行或减少列数，确认放进窄抽屉后仍能使用。

让可伸缩子项在必要时收缩，并为连续文本提供断行机会。文件扩展名、金额单位或订单尾号决定用户选择时，保留区别。摘要需要省略时，提供可经键盘与触控到达的完整内容，不能只靠悬停。

## 原因与典型错误后果

桌面两列各占 50% 再加间距，合计就可能超出容器。两个文件前 30 个字相同，单行末尾截断会让用户在删除前无法辨认版本。

## 正例

```css
.attachments {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 1rem;
}
.attachment,
.attachment__name {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.attachment__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.attachment__actions > button {
  max-inline-size: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
}
```

## 反例

```css
.attachments {
  display: grid;
  grid-template-columns: 50% 50%;
  gap: 1rem;
  overflow: hidden;
}
.attachment__name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
} /* 缺少查看完整名称的途径 */
```

## 例外与不适用条件

上下顺排的简单文档可以直接使用普通流。需要二维关系的数据表按 FE-A11Y-003 保留局部滚动，避免强行折行破坏对应关系。

## 检查方式与覆盖边界

并列两个只有尾号不同的文件，换成两倍长度的按钮译文。从宽屏连续缩到 320 CSS 像素，确认能分辨并打开正确文件。

本仓样板的宽度断言不能证明其他页面信息完整，需要人工检查。
