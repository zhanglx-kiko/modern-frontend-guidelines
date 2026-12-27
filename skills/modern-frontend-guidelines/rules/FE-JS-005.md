# FE-JS-005 · Respect monetary precision and safe integer limits

**执行摘要** 按约定精度处理金额，守住安全整数边界。

> v1.0.0 · 【强制】 · Agree on scale and rounding before computation. Check both inputs and results and preserve large identifiers as strings.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 交易明细、金额合计、大整数编号以及前后端精度协商

## 正文规定

先确定币种、最小计量单位、舍入方式和阶段。使用整数最小单位时，输入、中间值和结果均须在安全范围内。涉及税率、分摊或超范围金额时，按协议使用精确十进制实现或服务端计算。显示舍入后的文本不得回流计价。

不参与运算的长编号从传输开始就用字符串。禁止先转成 `Number` 再试图用字符串或 `BigInt` 找回精度。

## 验证方法

静态检查 + 人工评审（ESLint `no-loss-of-precision`） · 部分自动覆盖（需辅以测试/人工评审）

- 检查 29 分乘 3 得到 87 分，最大安全整数乘 2 被拒绝。让相邻大编号往返一次，确认字符串逐位一致。

**例外** 近似值可用于纯展示的趋势图。

**关联规则** [FE-API-001](./FE-API-001.md)、[FE-TS-002](./FE-TS-002.md)、[FE-GEN-002](./FE-GEN-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-JS-005 原条款](../references/02-javascript-typescript.md#fe-js-005)，读到下一条规则前停止。
