# FE-SEC-003 · Restrict return destinations

**执行摘要** 把登录回跳和跳转参数限制在获准目标内。

> v1.0.0 · 【强制】 · Map untrusted return keys to approved destinations and reauthorize the resolved resource.

**适用** 宿主 browser/node/universal；阶段 authoring/client-runtime/ssr/delivery；语言 any

**场景信号** 登录后回跳、通知深链、跨系统导航

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-SEC-003 原条款](../references/08-perf-security.md#fe-sec-003)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-SEC-003`。

## 执行要求摘录

开放互联网书签与登录回跳分开处理：书签是用户自主选择并显式确认的站外地址，不得借书签逻辑放行登录回跳参数。

## 验证方法

人工评审 · 仅人工评审

- 核对允许集登记：协议、完整源（含端口）、路径模板、参数名与值域、fragment 策略逐项有登记，未登记即拒绝
- 用绕过样本复测：协议相对地址、反斜杠、控制字符/空白、userinfo、非默认端口、双重编码、编码穿越、javascript:/data:、嵌套跳转参数与中间转发页均被拒绝且不进入历史
- 确认解析后按通过字段重构目的地（不透传原始字符串），登录后按新身份重新鉴权，书签例外与登录回跳分开表述并显式显示站外目的地

**例外** 开放互联网书签允许用户自主选择站外地址，需明确显示目的地。

**关联规则** [FE-SEC-001](./FE-SEC-001.md)、[FE-SEC-002](./FE-SEC-002.md)、[FE-SEC-009](./FE-SEC-009.md)、[FE-API-005](./FE-API-005.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
