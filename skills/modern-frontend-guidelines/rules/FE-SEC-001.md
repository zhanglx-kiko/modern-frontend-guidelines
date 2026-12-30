# FE-SEC-001 · Render untrusted text as plain text by default and forbid unsanitized writes to dangerous HTML sinks

**执行摘要** 不可信文本默认使用纯文本渲染，严禁未经白名单净化直接写入危险 HTML 注入点。

> v1.0.1 · 【强制】 · Default to textContent or auto-escaped template bindings for untrusted data, forbid passing unsanitized strings into innerHTML, dangerouslySetInnerHTML, v-html, or {@html}, validate dynamic link protocols against an explicit allowlist, and require audited allowlist sanitization for rich HTML.

**适用** 宿主 browser/universal；阶段 authoring/ssr/hydration/client-runtime；语言 html/javascript/typescript；浏览器 所有现代桌面与移动浏览器及主流前端模板渲染引擎（原生 DOM、React、Vue、Angular、Svelte）

**场景信号** 用户输入、URL 查询参数、API 响应文案与 Markdown 摘要渲染；受控富文本片段展示与动态外部链接 href 绑定

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-SEC-001 原条款](../references/08-perf-security.md#fe-sec-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-SEC-001`。

## 验证方法

静态检查 + 人工评审（ESLint `no-restricted-syntax`、eslint-plugin-vue `vue/no-v-html`、eslint-plugin-vue `vue/no-restricted-syntax`、ESLint `no-eval`、ESLint `no-implied-eval`、ESLint `no-new-func`、eslint-plugin-svelte `svelte/no-at-html-tags`、eslint-plugin-svelte `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 检索并逐处核查源码中所有 innerHTML、outerHTML、insertAdjacentHTML、document.write、dangerouslySetInnerHTML、v-html、{@html} 与 bypassSecurityTrustHtml/Url/ResourceUrl/Script/Style 调用点；Angular 模板与信任绕过调用须人工评审
- 核查用户输入、URL 参数、接口返回文本、错误消息与本地缓存是否默认经由 textContent 或框架默认转义插值输出，未通过拼接 HTML 字符串渲染普通文本
- 核查所有动态绑定至 &lt;a href&gt;、&lt;img src&gt; 等属性的外部地址是否通过 URL 解析执行显式协议白名单校验（如仅放行 https: / http: 或受控站内路径）

**例外** 仅当业务明确要求呈现受控富文本内容，或渲染构建期完全由受审静态源码生成且无运行期外部插值的受控片段时，才允许经白名单净化或可信通道使用 HTML 注入点。

**关联规则** [FE-SEC-003](./FE-SEC-003.md)、[FE-SEC-005](./FE-SEC-005.md)、[FE-HTML-002](./FE-HTML-002.md)、[FE-API-001](./FE-API-001.md)、[FE-SEC-002](./FE-SEC-002.md)、[FE-SEC-007](./FE-SEC-007.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
