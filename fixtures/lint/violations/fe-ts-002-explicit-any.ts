// 故意违规夹具：业务代码使用显式 any 逃逸 TypeScript 类型检查（FE-TS-002）
export function parseStatusUnsafe(input: any): number {
  const cached: any = input.code;
  return Number(cached);
}
