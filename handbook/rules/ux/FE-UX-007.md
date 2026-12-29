---
id: FE-UX-007
titleZh: 让翻译、方向与主题变化保留操作含义
titleEn: Preserve meaning across locales, text directions and themes
summaryEn: Use complete translated messages, isolate mixed-direction identifiers and keep values and actions intact when the locale, theme or content changes.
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
    - html
    - css
    - javascript
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 国际化后台、深浅主题、双向文本和用户生成的长内容
sources:
  - key: whatwg-html-direction
    basis: HTML 定义 dir 属性和 auto 的文本方向判定，可显式设置已知的书写方向。
    boundary: 语言与方向应分别确定，不能靠页面语言猜每个用户名称的书写方向。
  - key: w3c-wcag22
    basis: 本条仅引用 3.1.1 与 3.1.2（默认语言和局部语言的可编程判定及例外）；登记表 section 中其余准则不构成本条依据。
    boundary: 语言标签不能代替翻译校审或主题对比度检查。
  - key: lx-engineering-policy
    basis: 用完整消息和真实极端内容走查交互，切换环境时保留仍然有效的状态。
    boundary: 是否支持运行时切换与支持哪些语言由产品决定。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 需对真实翻译、文本方向、主题和输入状态组合人工走查。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 双向文本中的编号、负号和标点是否仍对应正确对象？
    - 主题或语言改变时草稿、焦点与已选项是否保留？
exceptions:
  allowed: true
  summary: 单语言项目不必增加语言切换器。
  conditions:
    - 无多语言需求时仍应核对用户生成的长内容与编号。
  approvalAndVerification: 按支持范围记录实际使用的文案样本和设备组合。
relatedRules:
  - FE-A11Y-003
  - FE-A11Y-009
  - FE-A11Y-006
  - FE-CSS-003
keywords:
  zh:
    - 国际化
    - 多语言
    - 双向文本
    - 长译文
    - 主题切换
    - 长文本
  en:
    - internationalization
    - localization
    - RTL
    - bidirectional text
    - long translation
    - theme switching
---

## 正文规定

按完整语义翻译带数量、性别或顺序变化的消息，用具名占位符保留对象与单位。数量和日期按约定地区格式显示，提交仍使用原契约值。声明页面语言，片段语言变化时按实际需要标记。语言与书写方向分别设置，方向未知的用户输入应与周围标点和编号隔离。

在支持的主题与语言之间切换时，保留同一任务的焦点、选择和未提交值。布局允许按钮和错误信息增长。不得以省略号隐藏区分两个对象的唯一后缀。若列表确需截断，键盘和触控也要能获取完整内容。深浅主题都要检查错误、选中与焦点，见 `FE-A11Y-006`。

## 原因与典型错误后果

两个供应商只在末尾的分公司名上不同。窄屏统一裁成“华东供应链管理有…”，用户无法判断正在批准哪一家。把计数、名词和动词分别翻译再拼接，也可能在其他语言中颠倒语义。

## 正例

```html
<p lang="zh-Hans" dir="ltr">
  收款方 <bdi lang="ar" dir="rtl">شركة الميناء</bdi>，编号 <bdi dir="ltr">A-019</bdi>
</p>
```

```js
// 消息目录示例：完整消息带复数形式与具名占位符，不拼接碎片
const messages = {
  'zh-Hans': {
    'orders.selected': '已选 {count} 笔订单（{store}）'
  },
  en: {
    'orders.selected': {
      one: '{count} order selected ({store})',
      other: '{count} orders selected ({store})'
    }
  }
};
// 最小 t()：按语言选复数形式，再填具名占位符；真实项目用成熟 i18n 库的同等机制。
function t(key, values, locale) {
  const entry = messages[locale][key];
  const template =
    typeof entry === 'string'
      ? entry
      : (entry[new Intl.PluralRules(locale).select(values.count)] ?? entry.other);
  return template.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
}
summary.textContent = t(
  'orders.selected',
  { count: selected.size, store: store.name },
  document.documentElement.lang
);

// 主题切换只改根节点标记，不重建表单：焦点、选择与未提交值原样保留。
// 语言切换同理只重渲染文案节点，不动输入控件本身。
function switchTheme(theme) {
  document.documentElement.dataset.theme = theme;
}
```

## 反例

```js
summary.textContent = t('selected') + selected.size + t('orders') + store.name;
// 切换主题时整体重建表单，尚未保存的输入随旧节点丢失。
switchTheme.onclick = () => root.replaceChildren(createForm(initialValues));
```

## 例外与不适用条件

若切换地区会同时改变租户、可用商品或计价规则，须先确认原草稿是否适用。专有名词、术语等按 3.1.2 的例外判断，不必机械为每个缩写标注语言。

## 检查方式与覆盖边界

准备 0、1、多项三个数量，两个同前缀长名称，一条混合方向名称和一段长错误。用键盘修改输入后切换语言和主题，按编号核对目标、焦点、可见性及实际提交值。伪本地化可暴露溢出，译义仍由熟悉目标语言的人复核。
