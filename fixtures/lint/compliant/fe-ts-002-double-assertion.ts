// FE-TS-002 合规：unknown 先经运行期收窄再使用，不靠断言跳过检查。
export function readCount(value: unknown): number {
  return typeof value === 'number' ? value : 0;
}
