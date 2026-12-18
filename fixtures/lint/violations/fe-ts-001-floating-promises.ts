/**
 * FE-TS-001 教学违规样例：
 * 1) 裸调用返回 Promise 的异步函数未做任何处理；
 * 2) 仅用 void 丢弃 Promise（本仓显式配置 ignoreVoid: false，必须检出）。
 * 预期由 `@typescript-eslint/no-floating-promises` 精准报出 2 条 error 诊断，且无 TS 编译错误。
 */
async function loadRuleSummary(ruleId: string): Promise<string> {
  return Promise.resolve(`Summary:${ruleId}`);
}

export function triggerUnhandledPromiseCalls(ruleId: string): void {
  loadRuleSummary(ruleId);
  void loadRuleSummary(ruleId);
}
