// 故意违规夹具：new Function 构造器等价于 eval（FE-SEC-001）
export function makeAdderUnsafe(): unknown {
  return new Function('value', 'return value + 1');
}
