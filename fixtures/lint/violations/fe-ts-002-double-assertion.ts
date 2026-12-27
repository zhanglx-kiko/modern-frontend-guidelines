// 故意违规夹具：双重断言把 unknown 直接冒充 number，绕过全部类型检查（FE-TS-002）
export function readCountUnsafe(value: unknown): number {
  return value as unknown as number;
}
