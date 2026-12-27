// 故意违规夹具：await 非 thenable 值，多半是漏了括号或误把同步值当异步（FE-TS-001）
export async function loadTitleUnsafe(): Promise<number> {
  const count = await 42;
  const label = await '标题';
  return count + label.length;
}
