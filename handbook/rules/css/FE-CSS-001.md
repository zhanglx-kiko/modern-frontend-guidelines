---
id: FE-CSS-001
titleZh: 避免无意义的重复普通属性声明
titleEn: Disallow meaningless duplicate ordinary property declarations in CSS blocks
summaryEn: Avoid redundant duplicate CSS properties within the same declaration block while explicitly permitting consecutive different-value browser fallbacks enforced via Stylelint 18.
level: 强制
chapter: '03'
domain: CSS
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - build
  languages:
    - css
  languageVersion: CSS Cascading and Inheritance Level 5
  browserBaseline: '现代浏览器；必要降级回退允许使用连续不同值声明'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 普通 CSS 声明块编写与样式重构
    - 渐进增强下的浏览器属性回退声明
sources:
  - key: w3c-css-cascade-5
    basis: 'W3C CSS Cascading and Inheritance Level 5 定义了同一声明块内优先级相同时后写的有效声明按源码顺序覆盖前写声明，以及浏览器忽略无法解析声明而保留前序有效声明的渐进增强机制。'
    boundary: 'CSS 标准本身并不禁止重复属性声明；禁止无意义重复属于工程可维护性规则，不能把工具约束误述为 CSS 语法错误。'
  - key: w3c-css-variables-1
    basis: 自定义属性替换后，声明可能在计算值阶段才变为无效。
    boundary: 这与解析时丢弃不支持的声明不同。
  - key: stylelint-no-duplicate-properties
    basis: "Stylelint 18 的 declaration-block-no-duplicate-properties 规则配合 ignore: ['consecutive-duplicates-with-different-values'] 选项，可阻断同值重复与非连续重复，同时放行相邻不同值的回退声明。"
    boundary: '静态工具无法判断连续不同值声明是否真为有效浏览器回退，也无法完整评估预处理器变量或嵌套展开后的最终重复情况。'
  - key: lx-engineering-policy
    basis: 禁止同值重复与非连续重复、回退声明紧邻且异值，为凌霄版工程约定。
    boundary: CSS 标准允许重复声明，本条是可维护性约束，不是语法要求。
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: 'Stylelint 18.2.0 在普通 CSS 声明块中自动拦截同值重复与非连续重复；连续不同值回退的合理性、CSS 自定义属性覆写意图以及预处理器编译后产物需人工核对。'
  checkers:
    - tool: Stylelint
      ruleKey: declaration-block-no-duplicate-properties
      configRef: stylelint.config.mjs
      optionsSummary: "[true, { ignore: ['consecutive-duplicates-with-different-values'] }]"
      severity: error
      requireTypeInfo: false
      requiredOptions:
        ignore:
          - consecutive-duplicates-with-different-values
      targetScopes:
        - app-css
      targetPaths:
        - examples/rule-explorer/src/styles.css
  fixtures:
    - fixtures/lint/compliant/fe-css-001-clean-and-fallback.css
    - fixtures/lint/violations/fe-css-001-duplicate-same-value.css
    - fixtures/lint/violations/fe-css-001-duplicate-nonconsecutive.css
  tests:
    - scripts/verify-fixtures.mjs
    - tests/unit/handbook-validation.test.ts
  manualReviewPoints:
    - 确认放行的连续不同值声明确实对应真实浏览器降级或新旧单位回退，而非复制粘贴遗留的废弃值
    - 核对自定义属性（--*）或预处理器（Sass/Less）变量展开后是否产生隐蔽覆盖
    - 核对简写属性覆盖长写属性的风险（由正式规则 FE-CSS-002 与 Stylelint declaration-block-no-shorthand-property-overrides 协同检查）
exceptions:
  allowed: true
  summary: '允许在同一声明块中紧邻编写不同值的普通属性以实现渐进增强回退，但回退值与现代值必须紧邻书写并具有清晰意图。'
  conditions:
    - '为兼容不支持新单位或新颜色函数的旧引擎，在同一声明块内连续书写旧值与新值（例如 height: 100vh; height: 100dvh;）'
    - 'color: red; color: var(--x) 不是回退：--x 无效时声明在计算期变 unset，不会回到 red；要回退把值写进 var(--x, red)'
  approvalAndVerification: '连续回退声明须通过 Stylelint 检查且在评审时说明目标兼容特性；严禁使用非连续重复或相同值重复充当“回退”。'
relatedRules:
  - FE-A11Y-001
  - FE-CSS-007
keywords:
  zh:
    - 重复属性
    - 样式覆盖
    - 浏览器回退
    - Stylelint
    - 声明块
  en:
    - duplicate properties
    - css fallback
    - stylelint
    - cascade
    - declaration block
---

## 正文规定

1. 在同一个普通 CSS 声明块内，**禁止出现相同值的重复属性声明**，也**禁止出现被其他属性隔开的非连续重复属性声明**。
2. 当确有必要为旧浏览器提供渐进增强回退（如不支持 `100dvh` 时回退到 `100vh`、不支持 `color-mix()` 时回退到普通色值）时，回退声明与目标声明**必须紧邻书写且取值不同**，并保持回退值在前、现代语法在后。注意 `color: red; color: var(--x)` 不是这种回退：`--x` 无效时后一条在计算期变 `unset`，不会退回 `red`，回退值要写进 `var(--x, red)`。
3. 本仓在 Stylelint 18 中通过 `declaration-block-no-duplicate-properties` 并配置 `ignore: ['consecutive-duplicates-with-different-values']` 执行自动化检查。

## 原因与典型错误后果

CSS 级联规范（CSS Cascading and Inheritance Level 5）允许同一声明块出现同名属性，并按源码先后顺序与解析有效性决定最终生效值；因此重复声明并不是 CSS 语法错误。但在真实前端工程中，无意义的重复声明通常源于合并冲突残留、复制粘贴失误或长样式块修改遗漏，会造成：

- 开发者修改块顶部属性却被块底部遗留声明静默覆盖，排障成本成倍放大；
- 相同属性重复书写增加样式体积与阅读噪音；
- 将回退声明分散在声明块不同位置，后续维护者误删其中一条或颠倒前后顺序导致降级失效。

## 正例

```css
/* 无重复声明，职责清晰 */
.rule-card {
  display: grid;
  gap: 0.5rem;
  padding: 0.875rem 1rem;
  border: 1px solid #d0d7de;
}

/* 合规回退：连续紧邻且值不同，旧引擎忽略 dvh 并保留 vh */
.rule-viewport-shell {
  min-height: 100vh;
  min-height: 100dvh;
  color: #1f2328;
}
```

## 反例

```css
/* 反例一：相同值的重复属性声明 */
.rule-badge-same {
  padding: 0.25rem 0.5rem;
  padding: 0.25rem 0.5rem;
  font-weight: 600;
}

/* 反例二：非连续重复属性声明，后写声明静默覆盖前写声明 */
.rule-panel-nonconsecutive {
  padding: 1rem;
  border: 1px solid #d0d7de;
  padding: 1.5rem;
}
```

## 例外与不适用条件

- 紧邻书写的不同值浏览器降级回退（如旧单位/新单位、静态色值/现代颜色函数）属于明确允许的例外。厂商前缀与标准属性是两个不同属性，本就不算重复，不靠本条例外放行；`var()` 回退同理不靠前后两条，回退值写进 `var(--x, red)`。
- CSS 自定义属性（`--token-name`）与普通属性同属声明块语法，若在局部通过连续不同值做降级或主题覆盖需在评审中确认意图；使用 Sass/Less 等预处理器时，条件编译或混入（mixin）展开后可能产生静态源码不可见的重复属性，需结合编译产物检查与人工评审。
- `@supports` 或媒体查询分块中的同名属性位于不同声明块内，不受本条单块重复检查限制。

## 检查方式与覆盖边界

保留连续声明后，再检查目标浏览器实际采用的计算值。两条声明都能解析时，后写值通常获胜。若自定义属性替换后才导致值无效，不能指望浏览器重新选回前一条声明。

- **静态检查（`static`）**：`stylelint.config.mjs` 在 Stylelint 18.2.0 上启用 `declaration-block-no-duplicate-properties`（`ignore: ['consecutive-duplicates-with-different-values']`），并由 `scripts/verify-fixtures.mjs` 通过 Stylelint Node API 核验合规样板（含连续回退）、同值重复反例与非连续重复反例。
- **覆盖边界与人工评审（`manual`）**：Stylelint 无法判断作者连续书写两个不同值（例如 `font-size: 14px; font-size: 16px;`）是有意兼容回退还是重构遗留错误；同时预处理器变量展开结果不在源码级 CSS 检查覆盖范围内，仍需人工代码审查确认。
