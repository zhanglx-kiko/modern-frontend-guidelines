# FE-SEC-009 · Never emit credential material in frontend logs, error reports, or diagnostics

**执行摘要** 前端日志、错误上报与诊断输出严禁输出凭据原文。

> v1.0.0 · 【强制】 · Redact Authorization, Cookie and other credentials from client logs, telemetry and diagnostic exports; record only allowlisted error codes, field names and public trace identifiers.

**适用** 宿主 browser/node/universal；阶段 authoring/ssr/client-runtime/delivery；语言 typescript/javascript；浏览器 所有现代桌面与移动浏览器及随前端交付的 BFF/服务端路由

**场景信号** 前端日志、全局错误拦截、埋点与排障导出脱敏

## 正文规定

本条的 Node 面只覆盖随前端交付的 BFF/服务端路由代码及其日志面；纯后端服务自身的日志治理不在本条范围，由后端规范管。

1. **前端日志、错误上报与诊断输出强制脱敏**：
   - 浏览器控制台日志、全局异常监控遥测、网络拦截器诊断日志及测试导出产物，**严禁输出或上报 `Authorization`、`Cookie`、`Set-Cookie`、`Proxy-Authorization`、私有 API Key、密码、一次性令牌原文及含凭据的完整 URL 查询串**；
   - 诊断输出仅保留脱敏后的字段名、来源位置或状态码摘要（例如将敏感请求头统一替换为 `'[REDACTED]'`）。真要保留请求头形状排障，走白名单：只有明确允许的头名保留原值，其余一律 `[REDACTED]`——黑名单迟早漏掉 `x-api-key`、`x-auth-token` 这类没列进去的凭据头。分面执行：浏览器面中 `Cookie`/`Set-Cookie` 本为禁读/禁写头，脱敏重点是 `Authorization`、API Key 与含凭据的 URL；服务端/BFF 日志面则须同时脱敏 `Cookie`、`Set-Cookie` 与上游凭据，不得把服务端日志原样转发到客户端遥测。

**故障证据也有数据边界。** 表单失败只记录允许的错误码、字段名和可公开的追踪标识。直接复制请求体、带签名的下载地址、整条异常或预览截图，可能把输入内容带入工单和持久日志。

## 验证方法

人工评审 · 仅人工评审

- 核查客户端日志工具、全局错误拦截、埋点与排障导出是否统一剔除或脱敏 Authorization、Cookie、Set-Cookie、API Key 及敏感查询参数

**例外** 前端日志与遥测禁止输出认证凭据原文，不设业务豁免。

**关联规则** [FE-SEC-002](./FE-SEC-002.md)、[FE-SEC-008](./FE-SEC-008.md)、[FE-SEC-003](./FE-SEC-003.md)、[FE-SEC-005](./FE-SEC-005.md)、[FE-SEC-007](./FE-SEC-007.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SEC-009 原条款](../references/08-perf-security.md#fe-sec-009)，读到下一条规则前停止。
