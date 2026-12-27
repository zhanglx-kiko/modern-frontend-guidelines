# FE-SEC-007 · Rehearse CSP in report-only mode before enforcing it

**执行摘要** 先以报告模式演练 CSP，再分阶段切换到强制模式。

> v1.0.0 · 【推荐】 · Roll out a Content Security Policy in report-only mode with a working reporting endpoint, triage violations, then enforce the same policy and keep reporting on.

**适用** 宿主 browser/node/universal；阶段 authoring/ssr/delivery/client-runtime；语言 any

**场景信号** 存量站点首次引入 CSP，或收紧既有 script-src/connect-src 等指令；含第三方脚本、内联脚本或多模板页面的站点评估强制 CSP 的破坏面

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-SEC-007 原条款](../references/08-perf-security.md#fe-sec-007)，不要仅凭本卡摘录作出结论。

## 执行要求摘录

场景：存量站点首次引入 CSP，或要收紧既有策略。直接强制的风险是把自家脚本、字体、接口与第三方组件一起拦下，且破坏面要等用户报错才知道；因此先演练、后强制，分四步走。

## 验证方法

人工评审 · 仅人工评审

- 用 curl 或浏览器网络面板核对每个 HTML 响应同时带 Reporting-Endpoints 与报告模式头，且端点为 HTTPS、能收到测试违规报告
- 抽查违规报告的分类记录：自有漏配已修代码或补最小来源，扩展噪声未被写进策略白名单
- 切换强制后复测登录、支付/提交、第三方组件等关键链路，并演练一次回退到报告模式或上一版强制策略

**例外** 正在遭受利用中的注入攻击时可跳过完整观察期直接强制，但须接受功能破坏并保留回退。

**关联规则** [FE-SEC-001](./FE-SEC-001.md)、[FE-SEC-006](./FE-SEC-006.md)、[FE-ENG-003](./FE-ENG-003.md)、[FE-SEC-009](./FE-SEC-009.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SEC-007 原条款](../references/08-perf-security.md#fe-sec-007)，读到下一条规则前停止。
