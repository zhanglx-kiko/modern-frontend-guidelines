// 故意违规夹具：|| 把合法的 0 / false 一并覆盖成默认值（FE-GEN-001，warn）
export function resolvePageUnsafe(pageInput: number | null): number {
  return pageInput || 1;
}

export function resolveEnabledUnsafe(enabledInput: boolean | null): boolean {
  return enabledInput || true;
}
