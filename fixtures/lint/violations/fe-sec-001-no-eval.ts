// 故意违规夹具：eval 执行动态字符串，注入面与 CSP 冲突（FE-SEC-001）
declare const dynamicCode: string;

export function runDynamic(): unknown {
  return eval(dynamicCode) as unknown;
}
