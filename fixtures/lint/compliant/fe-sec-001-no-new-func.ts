// FE-SEC-001 合规：逻辑写成普通函数，不用 Function 构造器拼代码。
export function makeAdder(): (value: number) => number {
  return (value) => value + 1;
}
