---
id: FE-HTML-004
titleZh: 按图片用途和媒体内容提供等价信息
titleEn: Provide alternatives that preserve the purpose of media
summaryEn: Describe the action of an image-only link, omit redundant narration for decoration, and expose data and speech in usable alternatives.
level: 强制
chapter: '02'
domain: HTML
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
    - html
    - javascript
    - typescript
  languageVersion: HTML Living Standard
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 图标操作、订单图表、商品图片和教学媒体
sources:
  - key: wai-image-purpose
    basis: WAI 按信息、装饰、功能和复杂图像说明替代文本的选择。
    boundary: 同一图标在不同上下文中可有不同替代文本。
  - key: wai-media-alternatives
    basis: 字幕涵盖理解内容所需的语音和声音，视觉信息也可能需要描述。
    boundary: 指导材料不单独设定项目合规级别。
  - key: w3c-wcag22
    basis: 本条仅引用 1.1.1 非文本内容与 1.2 时基媒体（按目标等级取 1.2.1、1.2.2、1.2.3、1.2.4、1.2.5 中适用者）；登记表 section 中其余准则不构成本条依据。
    boundary: 需核对预录、直播、纯音频等适用条件和例外。
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: 'JSX 选择器、Vue 模板选择器（vue/no-restricted-syntax）与 Angular 模板 alt-text 查 img 缺 alt（alt="" 装饰图、:alt 与 v-bind 展开放行，只查属性存在）；alt 写得对不对、视频字幕与 Svelte 模板 img 查不到，媒体等价信息仍靠评审。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（诊断消息带规则 ID；带 spread 的元素放行）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - react-tsx
        - unit-test-ts
        - node-js-scripts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - tests/unit/contracts.test.ts
        - scripts/generate.mjs
    - tool: eslint-plugin-vue
      ruleKey: vue/no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（Vue 模板 img 缺 alt；:alt 与 v-bind 展开放行）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - vue-sfc
      targetPaths:
        - examples/vue-nuxt/app/app.vue
    - tool: angular-eslint
      ruleKey: '@angular-eslint/template/alt-text'
      configRef: examples/angular/eslint.config.mjs
      optionsSummary: "'error'（examples/angular 子项目配置，templateAccessibility 内显式登记）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - angular-ts
      targetPaths:
        - examples/angular/src/index.html
  fixtures:
    - fixtures/lint/compliant/fe-html-004-img-alt.tsx
    - fixtures/lint/violations/fe-html-004-img-alt.tsx
    - fixtures/lint/compliant/fe-html-004-img-alt.vue
    - fixtures/lint/violations/fe-html-004-img-alt.vue
    - fixtures/lint/compliant/fe-html-004-alt-text.html
    - fixtures/lint/violations/fe-html-004-alt-text.html
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 关闭图片后定位报表链接，读取各月数据。静音播放并开启字幕，再仅听音轨，确认关键操作与异常提示仍可理解。
exceptions:
  allowed: true
  summary: 装饰性插图无需口述。
  conditions:
    - 若媒体本身是已有文本的替代且明确标示，按适用成功准则核对具体豁免，不能仅因附近有文案就省略。
  approvalAndVerification: 说明可替代信息的位置，按媒体类型逐项验证。
relatedRules:
  - FE-HTML-002
  - FE-A11Y-001
keywords:
  zh:
    - 替代文本
    - 装饰图
    - 图片链接
    - 图表
    - 视频字幕
    - 音频文字稿
    - 替代文字
    - 读屏读不出
    - 读屏软件
    - 图片说明
    - 朗读文件名
    - 图片没描述
  en:
    - alt text
    - decorative image
    - chart data
    - captions
    - audio description
---

## 正文规定

图片承担信息或独立操作时，替代内容必须传达同等信息或操作目的。已有完整可见名称的链接里，纯装饰图片用 `alt=""`。图片是唯一入口时，给出链接目的。图表提供结论和可取得的底层数据，不堆砌所有坐标。alt 写结论、figcaption 写数据就行，别把同一句写两遍，读屏会连着念两遍。

按媒体类型和目标等级提供替代方式。含必要语音的预录同步视频要有同步字幕（1.2.2），包含影响理解的非语音信息；直播同步媒体按 1.2.4（AA）提供实时字幕。仅靠画面传达的步骤补充描述，预录视频画面信息音轨没讲清时按 1.2.5（AA）补音频描述或等价的媒体替代（如含画面步骤的文字版），不能只靠字幕。纯音频提供等价文字。

## 原因与典型错误后果

下载图标称为“蓝色箭头”无法说明激活后会发生什么。趋势图只写“图片”，即使读者知道此处有图，也无法确认哪个月份发生了异常。

## 正例

```html
<a href="/report/7"> <img src="/icons/report.svg" alt="" />查看七月报表 </a>
<figure>
  <img src="/charts/q3.svg" alt="七月退款最多，八月起逐月回落" />
  <figcaption>第三季度退款笔数，七月 12 笔，八月 8 笔，九月 3 笔。</figcaption>
</figure>
<video controls src="/training.mp4">
  <track kind="captions" src="/training.zh.vtt" srclang="zh" label="简体中文" default />
</video>
<!-- 文字版含画面步骤，补字幕听不到的视觉信息 -->
<p><a href="/training-transcript">培训视频文字版（含画面步骤）</a></p>
```

## 反例

```html
<a href="/report/7"><img src="/icons/report.svg" alt="" /></a>
<img src="/charts/q3.svg" alt="q3.svg" />
<!-- 本片含操作讲解，无同步字幕 -->
<video controls src="/training.mp4"></video>
```

## 例外与不适用条件

装饰性插图无需口述。若媒体本身是已有文本的替代且明确标示，按适用成功准则核对具体豁免，不能仅因附近有文案就省略。

## 检查方式与覆盖边界

关闭图片后定位报表链接，读取各月数据。静音播放并开启字幕，再仅听音轨，确认关键操作与异常提示仍可理解。

本仓不含可播放素材和字幕轨道，示例路径须换成真实资产，检查属性无法证明语义或时序正确。

- **静态检查切片（`static`，`partial`）**：JSX `img` 缺 `alt` 由选择器拦截，Vue 模板由 `vue/no-restricted-syntax` 选择器、Angular 模板由 `@angular-eslint/template/alt-text` 查（`alt=""` 装饰图、`:alt` 与 `v-bind` 展开放行），正反例夹具在 `fixtures/lint/`；`alt` 写得对不对、视频字幕、Svelte 模板 `img` 查不到，仍靠评审。
