---
id: FE-SEC-001
titleZh: 不可信文本默认使用纯文本渲染，严禁未经白名单净化直接写入危险 HTML 注入点
titleEn: Render untrusted text as plain text by default and forbid unsanitized writes to dangerous HTML sinks
summaryEn: Default to textContent or auto-escaped template bindings for untrusted data, forbid passing unsanitized strings into innerHTML, dangerouslySetInnerHTML, v-html, or {@html}, validate dynamic link protocols against an explicit allowlist, and require audited allowlist sanitization for rich HTML.
level: 强制
chapter: '15'
domain: SEC
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - ssr
    - hydration
    - client-runtime
  languages:
    - html
    - javascript
    - typescript
  browserBaseline: '所有现代桌面与移动浏览器及主流前端模板渲染引擎（原生 DOM、React、Vue、Angular、Svelte）'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 用户输入、URL 查询参数、API 响应文案与 Markdown 摘要渲染
    - 受控富文本片段展示与动态外部链接 href 绑定
sources:
  - key: owasp-html-sanitization
    basis: 'OWASP Cross Site Scripting Prevention Cheat Sheet 的 Output Encoding、HTML Sanitization 与 Safe Sinks 章节分别规定按输出上下文编码、对确需富文本执行净化以及优先使用安全接收点。'
    boundary: '仅允许明确定义的富文本子集，普通文本使用文本节点；OWASP 指南不替代框架专用 API 的额外评审。'
  - key: dompurify-readme
    basis: 'DOMPurify 官方 README 的浏览器用法、配置项与 hook 说明用于实现集中绑定的 DOM 级净化封装，并将允许标签、属性与 URI 正则显式映射到实际 API。'
    boundary: 'DOMPurify 的 API 与默认策略随锁定版本变化；项目必须将其作为直接精确版本依赖并在升级后重跑回归样本，不能把示例当作仓库已安装的运行依赖。'
  - key: mdn-element-innerhtml
    basis: 'MDN Element.innerHTML 安全说明指出：向 innerHTML 写入不可信字符串存在跨站脚本（XSS）安全风险，插入纯文本时应优先使用 textContent 或受控 DOM 节点构造 API。'
    boundary: 'MDN 文档描述浏览器 DOM API 行为与安全注意事项，不涵盖各组件框架专用 HTML 注入点（dangerouslySetInnerHTML、v-html、{@html}）的团队审批与净化治理规范。'
  - key: owasp-xss-prevention
    basis: 'OWASP XSS 概览页用于说明 XSS 的攻击类别、常见注入上下文和防护入口，并引导读者使用专门的防护指南。'
    boundary: '概览页不作为 Output Encoding、HTML Sanitization 或 Safe Sinks 具体章节的依据；这些要求以 owasp-html-sanitization 登记的防护指南为准。'
  - key: lx-engineering-policy
    basis: '凌霄版将“默认纯文本输出、禁止未净化直写 innerHTML / dangerouslySetInnerHTML / v-html / {@html}、显式校验动态链接协议白名单”确立为强制前端安全红线。'
    boundary: '仅靠通用静态 lint 无法追踪所有跨模块变量拼接与自定义富文本净化配置，必须结合安全评审与针对性测试落地。'
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: '选择器检查 innerHTML/outerHTML 赋值、insertAdjacentHTML、document.write、dangerouslySetInnerHTML 与 JSX 字面量 javascript: href；Vue 模板由 vue/no-v-html 与 vue/no-restricted-syntax 查，Svelte 模板由 svelte/no-at-html-tags 与 no-restricted-syntax 查，Vue script 段同开选择器切片；no-eval/no-implied-eval/no-new-func 查 eval 族（测试块 off，正文示例运行器属受控设施；no-script-url 与 href 选择器双报故不启用）。Angular bypassSecurityTrust* 调用须人工评审；净化后真要用须带理由 eslint-disable 登记。净化器配置、动态拼接协议与赋值形态 location.href= 查不到；消费项目须锁定 DOMPurify 与 SSR DOM 依赖，在浏览器/真实 DOM 测试中执行正文回归样本。本仓不安装 DOMPurify，也不声称已运行该样例。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（危险注入点绊线；豁免须带理由 eslint-disable 登记）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - node-js-scripts
        - react-tsx
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
    - tool: eslint-plugin-vue
      ruleKey: vue/no-v-html
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.vue 与 examples/vue-nuxt/**/*.vue）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - vue-sfc
      targetPaths:
        - examples/vue-nuxt/app/app.vue
    - tool: eslint-plugin-vue
      ruleKey: vue/no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error'（Vue 模板字面量 javascript: href 选择器）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - vue-sfc
      targetPaths:
        - examples/vue-nuxt/app/app.vue
    - tool: ESLint
      ruleKey: no-eval
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 JS/TS/TSX/Vue script 与夹具，测试块 off）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - node-js-scripts
        - react-tsx
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
    - tool: ESLint
      ruleKey: no-implied-eval
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 JS/TS/TSX/Vue script 与夹具，测试块 off）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - node-js-scripts
        - react-tsx
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
    - tool: ESLint
      ruleKey: no-new-func
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 JS/TS/TSX/Vue script 与夹具，测试块 off）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - node-js-scripts
        - react-tsx
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
    - tool: eslint-plugin-svelte
      ruleKey: svelte/no-at-html-tags
      configRef: examples/svelte-kit/eslint.config.mjs
      optionsSummary: "'error'（examples/svelte-kit 子项目配置，recommended 内显式登记）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - svelte-sfc
      targetPaths:
        - examples/svelte-kit/src/routes/+page.svelte
    - tool: eslint-plugin-svelte
      ruleKey: no-restricted-syntax
      configRef: examples/svelte-kit/eslint.config.mjs
      optionsSummary: "'error'（Svelte 模板字面量 javascript: href 选择器）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - svelte-sfc
      targetPaths:
        - examples/svelte-kit/src/routes/+page.svelte
  fixtures:
    - fixtures/lint/compliant/fe-sec-001-text-content.ts
    - fixtures/lint/violations/fe-sec-001-sinks.tsx
    - fixtures/lint/compliant/fe-sec-001-no-v-html.vue
    - fixtures/lint/violations/fe-sec-001-v-html.vue
    - fixtures/lint/compliant/fe-sec-001-javascript-href.tsx
    - fixtures/lint/violations/fe-sec-001-javascript-href.tsx
    - fixtures/lint/compliant/fe-sec-001-vue-script-sink.vue
    - fixtures/lint/violations/fe-sec-001-vue-script-sink.vue
    - fixtures/lint/compliant/fe-sec-001-no-javascript-href.vue
    - fixtures/lint/violations/fe-sec-001-javascript-href.vue
    - fixtures/lint/compliant/fe-sec-001-no-eval.ts
    - fixtures/lint/violations/fe-sec-001-no-eval.ts
    - fixtures/lint/compliant/fe-sec-001-no-implied-eval.ts
    - fixtures/lint/violations/fe-sec-001-no-implied-eval.ts
    - fixtures/lint/compliant/fe-sec-001-no-new-func.ts
    - fixtures/lint/violations/fe-sec-001-no-new-func.ts
    - fixtures/lint/compliant/fe-sec-001-no-at-html.svelte
    - fixtures/lint/violations/fe-sec-001-no-at-html.svelte
    - fixtures/lint/compliant/fe-sec-001-no-javascript-href.svelte
    - fixtures/lint/violations/fe-sec-001-javascript-href.svelte
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '检索并逐处核查源码中所有 innerHTML、outerHTML、insertAdjacentHTML、document.write、dangerouslySetInnerHTML、v-html、{@html} 与 bypassSecurityTrustHtml/Url/ResourceUrl/Script/Style 调用点；Angular 模板与信任绕过调用须人工评审'
    - '核查用户输入、URL 参数、接口返回文本、错误消息与本地缓存是否默认经由 textContent 或框架默认转义插值输出，未通过拼接 HTML 字符串渲染普通文本'
    - '核查所有动态绑定至 <a href>、<img src> 等属性的外部地址是否通过 URL 解析执行显式协议白名单校验（如仅放行 https: / http: 或受控站内路径）'
    - '核查确需渲染富文本的豁免模块是否统一经过持续维护的 DOM 级白名单净化器，未手写正则黑名单替换过滤 HTML'
    - '消费项目须锁定 DOMPurify 与 SSR DOM 依赖，并在浏览器/真实 DOM 测试中执行正文的 sanitizer 回归样本；覆盖事件属性、javascript:、userinfo、协议相对地址、反斜杠、回环 HTTP 地址、站内路径与 mailto:，确认危险链接剔除且允许链接/标签保留'
exceptions:
  allowed: true
  summary: '仅当业务明确要求呈现受控富文本内容，或渲染构建期完全由受审静态源码生成且无运行期外部插值的受控片段时，才允许经白名单净化或可信通道使用 HTML 注入点。'
  conditions:
    - '公告、文档正文、评论富文本等确需保留有限排版标签的场景：必须集中封装经持续维护的白名单 HTML 净化器，严格限定允许的标签、属性与安全协议'
    - '构建期由仓库受审代码静态生成且绝不拼接任何运行期不可信字符串的受控只读内容（如经评审的静态内联图标资源）'
  approvalAndVerification: '每处豁免须在安全评审中登记数据来源与允许标签/属性白名单，并编写单元测试验证非白名单标签、内联事件属性与危险协议会被稳定剔除或拒绝。'
relatedRules:
  - FE-SEC-003
  - FE-SEC-005
  - FE-HTML-002
  - FE-API-001
  - FE-SEC-002
  - FE-SEC-007
keywords:
  zh:
    - XSS防护
    - 纯文本渲染
    - textContent
    - innerHTML
    - dangerouslySetInnerHTML
    - v-html
    - 白名单净化
  en:
    - xss prevention
    - plain text rendering
    - textcontent
    - innerhtml
    - dangerouslysetinnerhtml
    - html sanitization
    - allowlist
---

## 正文规定

本条依据浏览器 DOM 安全语义及 **OWASP 业界安全工程参考（INDUSTRY，不冒充 W3C/WHATWG 开放标准）** 制定以下强制要求：

1. **不可信文本默认使用纯文本通道渲染**：
   - 凡来自用户输入、URL 查询参数、路由片段、服务端接口、第三方集成或本地存储的文本，默认必须视作**不可信数据**；
   - 原生 DOM 渲染必须使用 `textContent`、`document.createTextNode()` 与显式 `document.createElement()` 结构化组装节点；在 React、Vue、Angular、Svelte 等框架中使用默认文本插值，由框架自动转义。
2. **禁止未经白名单净化直接写入危险 HTML 注入点**：
   - 严禁将未经严格白名单净化的字符串写入 `innerHTML`、`outerHTML`、`insertAdjacentHTML`、`document.write`、React `dangerouslySetInnerHTML`、Vue `v-html`、Svelte `{@html}` 或 Angular `bypassSecurityTrustHtml` 及其同族 `bypassSecurityTrustUrl`、`bypassSecurityTrustResourceUrl`、`bypassSecurityTrustScript`、`bypassSecurityTrustStyle`（同族任一调用都须同等评审，不得只查 Html 一项）；
   - 即使接口数据“来自自家后端”，只要其中可能包含用户提交内容、历史导入数据或第三方同步文本，同样不得跳过净化直接注入 HTML。
3. **受控富文本必须采用集中式 DOM 级白名单净化**：
   - 业务确需渲染富文本时，必须通过经安全评审、持续维护的 DOM 解析级白名单净化器统一清洗；净化封装须登记并可审查其允许的标签集、属性集与 URL 协议配置（只暴露 `sanitize(string): string` 而配置不可见不算合规），并评估 Trusted Types（`require-trusted-types-for 'script'`）作为纵深（判据：启用后净化结果须经登记的 Trusted Types policy 产出 `TrustedHTML` 再写入注入点，普通字符串赋值会被浏览器拦截；未启用时至少保证注入点清单与净化封装一一对应，为启用留出迁移面）；净化后经 `template.innerHTML` 再解析存在上下文错配/mXSS 面，须以最终挂载上下文复测，不得把为一种上下文净化的结果拼入另一种上下文；
   - Markdown 转换、自动补链接或高亮等会改写 HTML 的步骤完成后，再按最终输出位置净化。禁止净化后重新拼入原始标签或不受控属性。库或策略升级后复测允许排版和拒绝项；
   - **严禁手写正则表达式黑名单**（例如试图用正则删除特定标签或属性）替代正规 HTML 净化器。
4. **动态链接与资源地址必须执行协议白名单校验**：
   - 动态地址清单统一为 `<a href>`、表单 `action`、`window.open` 目标、`<img src>` 及其他可导航/可加载属性，评审点与正文同此范围。赋值前必须通过 `new URL(...)` 解析并按上下文分级校验：可导航上下文（href/action/window.open）仅允许登记的 `https:`（`http:` 仅限明确登记的公开站外主页场景并记录取舍）或严格限定的站内相对路径，拒绝 `javascript:`/`data:` 等未登记协议与含 userinfo 的地址；资源加载上下文（img src 等）另核对来源域与混合内容。登录回跳等受限目标另按 FE-SEC-003 的允许集，不得借本条的公开主页口径放行内网/回跳地址。
5. **与服务端治理及安全响应头形成纵深防御**：
   - 前端输出编码与净化属于客户端关键防线，仍应与服务端校验、最小化敏感凭据暴露（如 `HttpOnly` 会话 Cookie）及内容安全策略（CSP）协同部署。

## 原因与典型错误后果

当应用程序把不可信文本直接交由浏览器 HTML 解析器解析时，数据与可执行标记之间的边界就被打破了，跨站脚本（XSS）漏洞随之而来。OWASP 业界安全参考指出，一旦攻击者能够通过未转义输出点在受害者浏览器上下文中注入可执行代码，就可能窃取前端可读会话状态、伪造用户发起敏感写请求或篡改页面关键业务展示。

常见错误实现包括：

- 为了在提示语里加粗某个关键词，顺手把整条来自接口或搜索框的文案拼进模板字符串再赋给 `element.innerHTML`；
- 在 React/Vue/Svelte 卡片中直接把外部 Markdown 转换产物或接口描述字段塞进 `dangerouslySetInnerHTML`、`v-html` 或 `{@html}`，误以为“经过 Markdown 渲染就天然安全”；
- 用几行正则替换试图过滤危险标签，却被大小写混写、嵌套实体编码或非标准属性轻易绕过；
- 未校验外部个人主页链接的 URL 协议，直接写入 `<a href>` 导致点击触发非预期协议执行。

## 正例

```ts
export interface CommentItem {
  authorName: string;
  bodyText: string;
  homepageUrl?: string;
}

const ALLOWED_LINK_PROTOCOLS = new Set(['https:', 'http:']);

// 默认拒绝内网/回环/链路本地等非公开目标。这里只判字面主机名：
// 公开域名解析到内网地址（DNS rebinding）前端查不到，若服务端会抓取该地址，须在服务端解析后另行校验。
function isNonPublicHost(hostname: string): boolean {
  const host = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.+$/, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa')
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    const c = Number(ipv4[3]);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) || // 100.64.0.0/10 运营商级 NAT 共享地址
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113) ||
      a >= 224
    );
  }
  if (host.includes(':')) {
    // IPv6 字面量（URL 解析已规范化，如 ::ffff:127.0.0.1 会变成 ::ffff:7f00:1）
    if (host === '::' || host === '::1' || host.startsWith('2001:db8:') || host === '2001:db8::') {
      return true;
    }
    // 内嵌 IPv4 的形态一律拆出内嵌地址再判：v4 映射 ::ffff:a.b.c.d、v4 兼容
    // ::a.b.c.d（规范化后如 ::7f00:1）、NAT64 64:ff9b::/96 与 64:ff9b:1::/48、
    // 6to4 2002::/16（内嵌地址在第 2、3 组）
    const embedded =
      host.match(/^::(?:ffff:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/) ??
      host.match(/^64:ff9b:.*:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (embedded) {
      const hi = parseInt(embedded[1] ?? '0', 16);
      const lo = parseInt(embedded[2] ?? '0', 16);
      return isNonPublicHost(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    if (host.startsWith('64:ff9b:')) return true; // 内嵌地址只剩一组时必为 0.x.x.x 段
    const sixToFour = host.match(/^2002:([0-9a-f]{1,4}):([0-9a-f]{1,4})(?::|$)/);
    if (sixToFour) {
      const hi = parseInt(sixToFour[1] ?? '0', 16);
      const lo = parseInt(sixToFour[2] ?? '0', 16);
      return isNonPublicHost(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    const first = parseInt(host.split(':')[0] || '0', 16);
    return (
      (first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80 || (first & 0xff00) === 0xff00
    );
  }
  // 无点单标签名（如 http://intranet/）只能靠内网 DNS 解析，公开主页场景按非公开处理
  return !host.includes('.');
}

/**
 * 显式协议白名单校验：评论区公开站外主页允许 https:/http:，但默认拒绝内网/回环等非公开目标
 * （确需内网主页的部署须单独登记并改判据，不得删掉检查放行全部）；登录回跳另按 FE-SEC-003
 * 限定目标，拒绝未知或不可信协议与含 userinfo 的地址。
 */
export function normalizeSafeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (
      parsed.username ||
      parsed.password ||
      !ALLOWED_LINK_PROTOCOLS.has(parsed.protocol) ||
      isNonPublicHost(parsed.hostname)
    ) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * 默认纯文本通道：使用 DOM 节点 API 与 textContent 组装视图，不向 innerHTML 写入不可信文本。
 */
export function renderCommentCard(item: CommentItem): HTMLElement {
  const article = document.createElement('article');
  article.className = 'comment-card';

  const authorEl = document.createElement('strong');
  authorEl.textContent = item.authorName;

  const bodyEl = document.createElement('p');
  bodyEl.textContent = item.bodyText;

  article.append(authorEl, bodyEl);

  if (typeof item.homepageUrl === 'string' && item.homepageUrl.trim().length > 0) {
    const safeHref = normalizeSafeExternalUrl(item.homepageUrl);
    if (safeHref !== null) {
      const link = document.createElement('a');
      link.href = safeHref;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = '访问作者主页';
      article.append(link);
    }
  }

  return article;
}

export interface AllowlistSanitizerConfig {
  readonly allowedTags: readonly string[];
  readonly allowedAttributes: Readonly<Record<string, readonly string[]>>;
  readonly allowedProtocols: readonly string[];
}

/**
 * 净化配置与封装一起登记评审：改配置须走安全评审，并复测非白名单标签、
 * 内联事件属性与危险协议的拒绝样本。只暴露 sanitize(string) 而配置不可见不算合规。
 */
export const RICH_TEXT_SANITIZER_CONFIG: AllowlistSanitizerConfig = Object.freeze({
  allowedTags: Object.freeze([
    'p',
    'strong',
    'em',
    'ul',
    'ol',
    'li',
    'a',
    'code',
    'pre',
    'blockquote'
  ]),
  allowedAttributes: Object.freeze({ a: Object.freeze(['href', 'title']) }),
  // 富文本内链接可含 mailto:；评论主页链接走 normalizeSafeExternalUrl，不放行 mailto:
  allowedProtocols: Object.freeze(['https:', 'http:', 'mailto:'])
});

// 浏览器与 SSR 共用封装示例；消费项目须锁定并审计 DOMPurify 直接依赖及服务端 DOM 实现。
// 每个 DOM Window 使用独立实例，不修改库导出的共享单例；业务调用方不能注入替代实现。
// 升级依赖后，消费项目须在真实 DOM 环境运行下方回归样本。
import createDOMPurify from 'dompurify';

type RichTextSanitizer = ReturnType<typeof createDOMPurify>;
type DomWindow = Window & typeof globalThis;
const sanitizerInstances = new WeakMap<DomWindow, RichTextSanitizer>();
const allowedAttributesByTag = new Map(
  Object.entries(RICH_TEXT_SANITIZER_CONFIG.allowedAttributes).map(([tagName, attributes]) => [
    tagName.toLowerCase(),
    new Set(attributes.map((attribute) => attribute.toLowerCase()))
  ])
);
const allowedProtocolPattern = RICH_TEXT_SANITIZER_CONFIG.allowedProtocols
  .map((protocol) => protocol.replace(/:$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|');
const allowedUriRegexp = new RegExp(
  `^(?:(?:${allowedProtocolPattern}):[^\\s]*|(?!(?:[A-Za-z][A-Za-z0-9+.-]*:|[/\\\\]{2}))[^\\s]*)$`,
  'i'
);

function normalizeSafeRichHref(raw: string, domWindow: DomWindow): string | null {
  const value = raw.trim();
  if (!value || /[\u0000-\u001F\u007F\\]/.test(value)) return null;
  if (/^mailto:/i.test(value)) {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'mailto:' ? parsed.href : null;
    } catch {
      return null;
    }
  }
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(value)) {
    return normalizeSafeExternalUrl(value);
  }
  if (value.startsWith('//')) return null;
  try {
    const page = new URL(domWindow.location.href);
    if (
      page.origin === 'null' ||
      (page.protocol !== 'http:' && page.protocol !== 'https:') ||
      page.username ||
      page.password
    ) {
      return null;
    }
    const parsed = new URL(value, page);
    return parsed.origin === page.origin && !parsed.username && !parsed.password
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

function createRichTextSanitizer(domWindow: DomWindow): RichTextSanitizer {
  const sanitizer = createDOMPurify(domWindow);
  if (!sanitizer.isSupported) throw new Error('当前 DOM 环境不支持富文本净化');
  sanitizer.addHook('uponSanitizeAttribute', (node, data) => {
    const allowedAttributes = allowedAttributesByTag.get(node.nodeName.toLowerCase());
    if (!allowedAttributes?.has(data.attrName.toLowerCase())) {
      data.keepAttr = false;
      return;
    }
    if (
      node.nodeName.toLowerCase() === 'a' &&
      data.attrName.toLowerCase() === 'href' &&
      normalizeSafeRichHref(data.attrValue, domWindow) === null
    ) {
      data.keepAttr = false;
      return;
    }
    if (node.nodeName.toLowerCase() === 'a' && data.attrName.toLowerCase() === 'href') {
      data.attrValue = normalizeSafeRichHref(data.attrValue, domWindow) ?? '';
    }
  });
  return sanitizer;
}

function sanitizeRichHtml(dirtyHtml: string, domWindow: DomWindow): DocumentFragment {
  let sanitizer = sanitizerInstances.get(domWindow);
  if (!sanitizer) {
    sanitizer = createRichTextSanitizer(domWindow);
    sanitizerInstances.set(domWindow, sanitizer);
  }
  return sanitizer.sanitize(dirtyHtml, {
    ALLOWED_TAGS: [...RICH_TEXT_SANITIZER_CONFIG.allowedTags],
    ALLOWED_ATTR: [...new Set(Object.values(RICH_TEXT_SANITIZER_CONFIG.allowedAttributes).flat())],
    ALLOWED_URI_REGEXP: allowedUriRegexp,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    CUSTOM_ELEMENT_HANDLING: {
      tagNameCheck: null,
      attributeNameCheck: null,
      allowCustomizedBuiltInElements: false
    },
    FORBID_TAGS: ['style', 'script', 'iframe', 'object', 'embed', 'svg', 'math'],
    FORBID_ATTR: ['style'],
    RETURN_TRUSTED_TYPE: false,
    RETURN_DOM_FRAGMENT: true
  }) as DocumentFragment;
}
/** 受控富文本唯一封装入口，不接受调用方传入净化器或配置。 */
export function renderSanitizedRichFragment(
  container: HTMLElement,
  untrustedRichHtml: string
): void {
  const domWindow = container.ownerDocument.defaultView;
  if (!domWindow) throw new Error('富文本容器缺少受支持的 DOM Window');
  const cleanFragment = sanitizeRichHtml(untrustedRichHtml, domWindow);
  container.replaceChildren(cleanFragment.cloneNode(true));
}

// 消费项目须在锁定 DOMPurify 依赖的浏览器/DOM 测试中实际调用此回归样本。
export function assertRichTextSanitizerRegression(domWindow: DomWindow): void {
  const head = domWindow.document.head;
  const page = new URL(domWindow.location.href);
  if (
    !head ||
    (page.protocol !== 'http:' && page.protocol !== 'https:') ||
    page.origin === 'null'
  ) {
    throw new Error('回归样本需要带 head 和 HTTP(S) 地址的 DOM 环境');
  }
  const dirty =
    '<img src=x onerror=alert(1)><a href="javascript:alert(1)">恶意脚本</a>' +
    '<a href="https://trusted.example@evil.example/x">userinfo</a>' +
    '<a href="//evil.example/x">protocol-relative</a><a href="\\evil.example/x">backslash</a>' +
    '<a href="http://127.0.0.1/">loopback</a><a href="/docs">站内</a>' +
    '<a href="mailto:help@example.test">邮件</a><strong>保留</strong>';
  const base = head.querySelector('base') ?? domWindow.document.createElement('base');
  const insertedBase = !base.isConnected;
  const previousBaseHref = base.getAttribute('href');
  if (insertedBase) head.prepend(base);
  base.setAttribute('href', 'https://evil.example/');
  try {
    const clean = sanitizeRichHtml(dirty, domWindow);
    const hrefs = [...clean.querySelectorAll('a[href]')].map(
      (link) => link.getAttribute('href') ?? ''
    );
    const expectedLocalHref = new URL('/docs', `${domWindow.location.origin}/`).href;
    if (
      clean.querySelector('img, [onerror]') ||
      hrefs.length !== 2 ||
      hrefs.some(
        (href) =>
          /^javascript:/i.test(href) ||
          href.includes('trusted.example@evil.example') ||
          href.startsWith('//') ||
          href.startsWith(String.fromCharCode(92)) ||
          /^http:\/\/127\.0\.0\.1(?:\/|$)/i.test(href)
      ) ||
      !hrefs.includes(expectedLocalHref) ||
      !hrefs.some((href) => /^mailto:/i.test(href)) ||
      !clean.querySelector('strong')?.textContent?.includes('保留')
    ) {
      throw new Error('富文本净化回归失败');
    }
  } finally {
    if (insertedBase) base.remove();
    else if (previousBaseHref === null) base.removeAttribute('href');
    else base.setAttribute('href', previousBaseHref);
  }
}
```

## 反例

```ts
interface UnsafeCommentItem {
  authorName: string;
  bodyHtml: string;
  homepageUrl: string;
}

// 违规一：将不可信用户/接口文本直接拼接到 HTML 字符串并写入 innerHTML（同理禁止直写 dangerouslySetInnerHTML / v-html / {@html}）
export function renderUnsafeComment(container: HTMLElement, item: UnsafeCommentItem): void {
  container.innerHTML =
    `<article>` +
    `<strong>${item.authorName}</strong>` +
    `<p>${item.bodyHtml}</p>` +
    `<a href="${item.homepageUrl}">访问作者主页</a>` +
    `</article>`;
}

// 违规二：依赖脆弱正则黑名单充当“净化器”，仍直接写入 HTML 注入点
export function renderWithBrokenRegexFilter(container: HTMLElement, rawHtml: string): void {
  const superficiallyStripped = rawHtml.replace(/<iframe[\s\S]*?<\/iframe>/gi, '');
  container.innerHTML = superficiallyStripped;
}
```

## 例外与不适用条件

- 仅当业务明确需要保留有限富文本排版（如受控帮助中心正文、公告编辑器输出）时，允许通过集中封装、经安全评审的 DOM 级白名单净化器渲染受控 HTML，并须同步收敛允许标签、属性与安全协议。
- 完全由仓库内受审源代码在构建期静态生成、且不包含任何运行期外部输入插值的静态只读片段（如内置静态图标模板），经评审确认无外部数据流入后可按静态资源管理。

## 检查方式与覆盖边界

- **静态检查切片（`static`，`partial`）**：危险注入点是绊线式拦截——`innerHTML`/`outerHTML` 赋值、`insertAdjacentHTML`、`document.write`、`dangerouslySetInnerHTML` 由选择器查，Vue 模板 `v-html` 由 `vue/no-v-html` 查，JSX 和 Vue、Svelte 模板中的字面量 `javascript:` href 由模板 AST 选择器查，正反例夹具在 `fixtures/lint/`。净化后真要用，带理由 `eslint-disable` 登记豁免，正好对上本条“每处豁免登记”的要求。
- **人工评审边界（`manual`）**：Angular 模板和 `bypassSecurityTrust*` 调用须人工核对。净化器配置、动态拼接的链接协议、赋值形态 `location.href = 'javascript:...'` 查不到，仍应结合安全评审以及针对净化封装和协议白名单的单元测试落实防线。`javascript:` 字面量 `href`、Vue script 段注入点与 Svelte `{@html}` 已由选择器/`svelte/no-at-html-tags` 切片拦截，eval 族由 `no-eval`/`no-implied-eval`/`no-new-func` 拦截（测试块关掉）。
- **纵深边界说明**：客户端纯文本输出与净化策略不能替代服务端安全编码、权限校验与 HTTP 安全头（如 CSP）治理。
