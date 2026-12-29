---
id: FE-SEC-007
titleZh: 先以报告模式演练 CSP，再分阶段切换到强制模式
titleEn: Rehearse CSP in report-only mode before enforcing it
summaryEn: Roll out a Content Security Policy in report-only mode with a working reporting endpoint, triage violations, then enforce the same policy and keep reporting on.
level: 推荐
chapter: '15'
domain: SEC
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - ssr
    - delivery
    - client-runtime
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 存量站点首次引入 CSP，或收紧既有 script-src/connect-src 等指令
    - 含第三方脚本、内联脚本或多模板页面的站点评估强制 CSP 的破坏面
sources:
  - key: mdn-csp-report-only
    basis: Content-Security-Policy-Report-Only 只监测违规而不强制执行，可在正式启用 Content-Security-Policy 前测试或修复违规；无 report-to（或旧 report-uri）时报告无处可送、基本不起作用；report-to 须先用 Reporting-Endpoints 响应头声明端点；该头不支持写在 meta 元素中，且 report-only 下 sandbox 指令被忽略。
    boundary: MDN 说明的是机制与语法，不规定观察期长短、违规分类口径与切换门槛；report-to 尚非全浏览器支持，MDN 建议过渡期同时声明已弃用的 report-uri，支持 report-to 的浏览器会忽略 report-uri。
  - key: lx-engineering-policy
    basis: 报告须按「自有资源漏配 / 第三方合法依赖 / 浏览器扩展等噪声 / 真实注入迹象」分类处置，噪声不得靠放宽策略消音；切换强制前须覆盖主要模板与登录后链路，并预备回退到上一版策略的发布路径。
    boundary: 观察期与违规清零口径由项目按流量与页面覆盖自定，本条不给统一天数；报告模式本身不提供任何拦截保护，不得对外宣称已受 CSP 保护。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓无生产站点与报告收集端点，报告到达、分类与切换效果须在目标应用以真实响应头和真实流量验收。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 用 curl 或浏览器网络面板核对每个 HTML 响应同时带 Reporting-Endpoints 与报告模式头，且端点为 HTTPS、能收到测试违规报告
    - 抽查违规报告的分类记录：自有漏配已修代码或补最小来源，扩展噪声未被写进策略白名单
    - 切换强制后复测登录、支付/提交、第三方组件等关键链路，并演练一次回退到报告模式或上一版强制策略
exceptions:
  allowed: true
  summary: 正在遭受利用中的注入攻击时可跳过完整观察期直接强制，但须接受功能破坏并保留回退。
  conditions:
    - 无法控制响应头的静态托管只能用 meta 交付强制策略时，须明示 frame-ancestors、sandbox、report-uri 与报告模式不可用；meta 中的 report-to 仍依赖响应头 Reporting-Endpoints 声明端点，缺少该响应头时无法送达报告，保护范围小于响应头方案
    - 紧急止血直接强制时，仍须同时开启报告收集并在事后补做违规分类与策略收紧
  approvalAndVerification: 切换强制须有人确认观察覆盖面与未决违规清单，回退路径须在发布前实际演练而非仅写在文档里。
relatedRules:
  - FE-SEC-001
  - FE-SEC-006
  - FE-ENG-003
  - FE-SEC-009
keywords:
  zh:
    - CSP
    - 内容安全策略
    - 报告模式
    - report-only
    - 违规报告
    - 策略上线
  en:
    - CSP
    - content security policy
    - report-only
    - violation report
    - policy rollout
---

## 正文规定

场景：存量站点首次引入 CSP，或要收紧既有策略。直接强制的风险是把自家脚本、字体、接口与第三方组件一起拦下，且破坏面要等用户报错才知道；因此先演练、后强制，分四步走。

1. **先上报告模式，且报告必须真的送得出去。** 用响应头 `Content-Security-Policy-Report-Only` 下发候选策略，并同时声明报告去向：以 `Reporting-Endpoints` 头定义端点名、策略内用 `report-to <端点名>` 引用；过渡期可再带已弃用的 `report-uri <URL>` 覆盖尚不支持 `report-to` 的浏览器（支持 `report-to` 的浏览器会忽略 `report-uri`，两个端点收到的报文格式不同，收集端须都能解析）。没有报告指令的报告模式等于没装：不拦截、也不上报。报告模式头不能写在 `<meta>` 里；`sandbox` 指令在报告模式下被忽略（连报告都不产生），不能靠它演练沙箱效果；`frame-ancestors` 在报告期只上报不拦截，切换当天才真正拦嵌入，这两条都要在切换时单独对待（见第 3 步）。报告端点本身也要治理：限流防刷，报告里的 `documentURL`/`blockedURL` 可能带敏感查询串，收集端按 `FE-SEC-009` 脱敏并设保留期，且不得据报告自动加白。报告模式不提供任何保护，对外口径不得宣称站点「已启用 CSP 防护」。
2. **观察期按覆盖面而非天数验收。** 观察须覆盖主要页面模板、登录后链路与低频但关键的流程（如支付、找回密码、文件上传），低流量站点靠自然流量凑不齐覆盖时，须用自动化巡检或人工走查补齐。报告按来源分类处置：自有资源漏配就修代码或补最小来源；第三方合法依赖按 FE-SEC-006 评审后给最小指令；浏览器扩展、注入型工具产生的噪声只登记过滤，**严禁为消音把噪声来源写进白名单，更严禁加 `'unsafe-inline'`、`'unsafe-eval'` 或 `*` 让报告清零**——那等于把策略改成不设防。疑似真实注入的报告（陌生域名脚本、异常 `blockedURL`）按安全事件处理，不等观察期结束。
3. **切换强制时策略字符串不变，只换头名。** 观察结论成立后，把同一份策略从 `Content-Security-Policy-Report-Only` 移到 `Content-Security-Policy`，报告指令保留，强制后继续收集违规（报告中 `disposition` 由 `report` 变为 `enforce`，可据此区分阶段）。切换前预备并演练回退：能在一次发布内退回报告模式或上一版强制策略。禁止在切换同一次发布里顺手改指令——出问题时将分不清是强制本身还是新指令造成的。例外是报告期演练不到的指令：含 `sandbox` 的策略不得只换头名直接全量生效——沙箱限制在报告期被忽略、从未演练，切换当天才第一次作用到页面，须先在预发以强制模式验证沙箱对预览/插件的影响，或分阶段切换（先强制不含 `sandbox` 的版本，再单独一轮加 `sandbox`）；`frame-ancestors` 同理，切换前确认合法嵌入方清单。
4. **收紧靠下一轮报告模式迭代。** 已强制的策略保持不动，把更严的候选策略（如去掉某个 CDN 来源、改 nonce + `'strict-dynamic'`）以报告模式与强制头并行下发，重复第 2、3 步。多个策略并存时浏览器逐条独立评估，强制头拦截、报告头只上报，正适合这种渐进收紧。nonce 方案中 nonce 须每响应随机生成且不可复用或写死在模板里，写死的 nonce 等同没有。

## 原因与典型错误后果

直接强制一份没演练过的策略，常见后果是登录页脚本被拦、支付组件白屏，而团队只能靠用户投诉定位；为快速恢复又把策略改成 `'unsafe-inline' *`，从此 CSP 形同虚设。反过来，只上报告模式却没配报告端点，或配了端点从不看报告，几个月后「观察期结束」切换强制，破坏面与第一天直接强制没有区别。把扩展噪声当合法来源加白，则是把攻击面亲手写进策略。

## 正例

自有资源为主的站点，候选策略先以报告模式下发（端点与策略同响应返回）：

```http
Reporting-Endpoints: csp="https://example.com/csp-reports"
Content-Security-Policy-Report-Only: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; report-to csp; report-uri https://example.com/csp-reports
```

观察覆盖主要模板与登录后链路、违规分类处置完毕后，同一字符串切换为强制头，报告保留：

```http
Reporting-Endpoints: csp="https://example.com/csp-reports"
Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; report-to csp; report-uri https://example.com/csp-reports
```

图片、字体、接口若有跨源来源，应在观察期按报告逐项补最小来源（如 `img-src 'self' https://cdn.example.com`），而不是预先放宽到 `https:` 或 `*`。预期报告量也要先有数：`base-uri 'none'` 会打掉合法的 `<base>` 元素，`default-src 'self'` 会对内联脚本/样式与 `data:` 图片逐条上报，观察期先分类处置，不要被报告量吓得直接放宽。

## 反例

```html
<!-- 报告模式写进 meta 不生效：既不拦截也不上报，团队却以为在观察 -->
<meta http-equiv="Content-Security-Policy-Report-Only" content="default-src 'self'" />
```

```http
# 未经演练直接强制，且为消音加了 unsafe-inline 与通配来源，策略不设防
Content-Security-Policy: default-src * 'unsafe-inline' 'unsafe-eval'
```

## 例外与不适用条件

正在遭受利用中的注入攻击时，可跳过完整观察期直接强制止血，但须同时开启报告收集、预备回退，并在事后补做违规分类与收紧。无法控制响应头的静态托管只能用 `<meta>` 交付强制策略：`frame-ancestors`、`report-uri`、`sandbox` 与报告模式在 meta 中均被忽略、不可用（`report-to` 在 meta 中可用，但它引用的端点须由 `Reporting-Endpoints` 响应头声明，控制不了响应头时同样送不出去），须明示保护范围小于响应头方案，不得宣称等效。新站若资源来源完全自控且已在预发环境以强制模式完整走查，可缩短生产观察期，但报告收集仍应保留。

## 检查方式与覆盖边界

在预发或生产抽查各模板的 HTML 响应头，确认报告端点为 HTTPS 且能收到主动触发的测试违规（如临时加载一个策略外图片）；核对违规分类记录与策略变更一一对应、无噪声加白；切换强制后走查登录、提交、第三方组件链路，并实际演练一次回退。

本仓无生产站点与报告收集端点，报告到达率、浏览器差异与切换效果须在目标应用验收；本条未实测各浏览器 `report-to` 的实际支持面，兼容口径以 MDN 核验日记载为准。
