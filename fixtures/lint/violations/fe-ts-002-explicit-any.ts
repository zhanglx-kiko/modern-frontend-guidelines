// 故意违规夹具：业务代码使用显式 any 逃逸 TypeScript 类型检查（FE-TS-002）
// 只用类型位置的 any 注解隔离本键；any 值的赋值/成员访问由 no-unsafe-* 夹具单独覆盖。
export function parseStatusUnsafe(input: any): any {
  return input;
}
