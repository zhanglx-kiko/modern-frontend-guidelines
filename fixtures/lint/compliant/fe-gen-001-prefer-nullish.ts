// FE-GEN-001 合规：数值/布尔回退用 ??，有意空串回退的文案保留 ||。
export function resolvePage(pageInput: number | null): number {
  return pageInput ?? 1;
}

export function resolveLabel(labelInput: string | null): string {
  return labelInput || '未命名';
}
