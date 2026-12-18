export interface SvelteRuleItem {
  readonly id: string;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly level: '强制' | '推荐' | '参考';
  readonly chapter: string;
  readonly domain: string;
}

export type SvelteLevelFilter = 'ALL' | '强制' | '推荐' | '参考';

export interface SvelteValidationReceipt {
  readonly validated: true;
  readonly persistedOnServer: false;
  readonly viewer: string;
  readonly validatedCount: number;
  readonly validatedRuleIds: readonly string[];
  readonly levelCounts: {
    readonly 强制: number;
    readonly 推荐: number;
    readonly 参考: number;
  };
}

export function filterSvelteRules(
  rules: readonly SvelteRuleItem[],
  query: string,
  level: SvelteLevelFilter
): readonly SvelteRuleItem[] {
  const q = query.trim().toLowerCase();
  const compactQ = q.replace(/-/g, '');

  return rules.filter((item) => {
    if (level !== 'ALL' && item.level !== level) {
      return false;
    }
    if (!q) return true;
    return (
      item.id.toLowerCase().includes(q) ||
      item.id.toLowerCase().replace(/-/g, '').includes(compactQ) ||
      item.titleZh.toLowerCase().includes(q) ||
      item.titleEn.toLowerCase().includes(q) ||
      item.domain.toLowerCase().includes(q)
    );
  });
}

export function sanitizeSvelteViewer(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return 'guest';
  const cleaned = raw.trim().slice(0, 32);
  return /^[A-Za-z0-9_-]+$/.test(cleaned) ? cleaned : 'guest';
}

/**
 * 统一解析演示视角标签（仅用于演示请求隔离，不构成身份鉴权）：
 * - 显式出现 ?viewer= 时优先使用 query（含空值/非法值回退 guest，重复参数取首个）；
 * - 否则回退 x-demo-viewer 请求头。
 */
export function resolveSvelteViewer(searchParams: URLSearchParams, headers: Headers): string {
  if (searchParams.has('viewer')) {
    return sanitizeSvelteViewer(searchParams.get('viewer'));
  }
  return sanitizeSvelteViewer(headers.get('x-demo-viewer'));
}

export function sameSortedRuleIds(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false;
  const a = [...left].sort();
  const b = [...right].sort();
  return a.every((id, index) => id === b[index]);
}

export function sanitizeStoredRuleIds(
  raw: unknown,
  allowedIds: ReadonlySet<string>
): readonly string[] {
  if (!Array.isArray(raw)) return [];
  const next: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && allowedIds.has(item) && !seen.has(item)) {
      seen.add(item);
      next.push(item);
    }
  }
  return next;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseSvelteValidationActionData(
  raw: unknown,
  expectedViewer: string,
  expectedIds: readonly string[],
  catalog: readonly SvelteRuleItem[]
): SvelteValidationReceipt | null {
  if (!isRecord(raw)) return null;
  if (
    Object.keys(raw).length !== 7 ||
    raw.ok !== true ||
    raw.validated !== true ||
    raw.persistedOnServer !== false ||
    raw.viewer !== expectedViewer ||
    typeof raw.validatedCount !== 'number' ||
    !Number.isInteger(raw.validatedCount) ||
    !Array.isArray(raw.validatedRuleIds) ||
    !isRecord(raw.levelCounts) ||
    Object.keys(raw.levelCounts).length !== 3
  ) {
    return null;
  }

  const ids: string[] = [];
  for (const entry of raw.validatedRuleIds) {
    if (typeof entry !== 'string') return null;
    ids.push(entry);
  }
  if (ids.length !== raw.validatedCount || !sameSortedRuleIds(ids, expectedIds)) {
    return null;
  }

  const selected = new Set(ids);
  const expected = { 强制: 0, 推荐: 0, 参考: 0 };
  for (const rule of catalog) {
    if (selected.delete(rule.id)) expected[rule.level] += 1;
  }
  if (selected.size !== 0) return null;

  const mandatory = raw.levelCounts['强制'];
  const recommended = raw.levelCounts['推荐'];
  const reference = raw.levelCounts['参考'];
  if (
    mandatory !== expected.强制 ||
    recommended !== expected.推荐 ||
    reference !== expected.参考 ||
    mandatory + recommended + reference !== raw.validatedCount
  ) {
    return null;
  }

  return {
    validated: true,
    persistedOnServer: false,
    viewer: expectedViewer,
    validatedCount: raw.validatedCount,
    validatedRuleIds: ids,
    levelCounts: {
      强制: mandatory,
      推荐: recommended,
      参考: reference
    }
  };
}
