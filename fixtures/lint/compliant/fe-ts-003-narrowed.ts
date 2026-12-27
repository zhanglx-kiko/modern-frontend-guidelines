// 正例：先分支收窄空值，不用非空断言硬闯。
export function first(items: string[] | undefined): string | undefined {
  if (!items?.length) return undefined;
  return items[0];
}
