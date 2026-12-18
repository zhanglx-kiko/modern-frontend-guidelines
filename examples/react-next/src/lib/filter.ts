export interface RuleSummaryItem {
  readonly id: string;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly level: '强制' | '推荐' | '参考';
  readonly chapter: string;
  readonly domain: string;
}

export type LevelFilter = 'ALL' | '强制' | '推荐' | '参考';

export interface ChecklistValidationReceipt {
  readonly ok: true;
  readonly validated: true;
  readonly viewer: string;
  readonly validatedCount: number;
  readonly validatedRuleIds: readonly string[];
  readonly levelCounts: Readonly<Record<'强制' | '推荐' | '参考', number>>;
  readonly requestId: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function normalizeLevelFilter(raw: string | undefined): LevelFilter {
  if (raw === '强制' || raw === '推荐' || raw === '参考') {
    return raw;
  }
  return 'ALL';
}

export function sanitizeViewerValue(raw: unknown): string {
  if (typeof raw !== 'string') return 'guest';
  const cleaned = raw.trim().slice(0, 32);
  return /^[A-Za-z0-9_-]+$/.test(cleaned) ? cleaned : 'guest';
}

/**
 * 统一演示身份优先级（非认证/鉴权）：
 * 1. 若 URL 显式提供 viewer 查询参数（重复参数取首个），以该查询参数为准（非法或空值回退 guest）；
 * 2. 否则回退 x-demo-viewer 请求头（非法或缺失回退 guest）。
 */
export function resolveDemoViewer(
  rawQueryViewer: string | string[] | undefined,
  rawHeaderViewer: string | null | undefined
): string {
  if (rawQueryViewer !== undefined) {
    const first = Array.isArray(rawQueryViewer) ? rawQueryViewer[0] : rawQueryViewer;
    return sanitizeViewerValue(first);
  }
  return sanitizeViewerValue(rawHeaderViewer);
}

/**
 * 纯函数派生筛选：无副作用、不修改输入数组（FE-REACT-001 / FE-CMP-001）。
 */
export function filterRuleSummaries(
  rules: readonly RuleSummaryItem[],
  query: string,
  level: LevelFilter
): readonly RuleSummaryItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  const compactQuery = normalizedQuery.replace(/-/g, '');

  return rules.filter((rule) => {
    if (level !== 'ALL' && rule.level !== level) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const compactId = rule.id.toLowerCase().replace(/-/g, '');
    return (
      rule.id.toLowerCase().includes(normalizedQuery) ||
      compactId.includes(compactQuery) ||
      rule.titleZh.toLowerCase().includes(normalizedQuery) ||
      rule.titleEn.toLowerCase().includes(normalizedQuery) ||
      rule.domain.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function toggleBookmarkId(currentIds: readonly string[], ruleId: string): readonly string[] {
  return currentIds.includes(ruleId)
    ? currentIds.filter((id) => id !== ruleId)
    : [...currentIds, ruleId];
}

export function sameSortedRuleIds(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((id, idx) => id === sortedB[idx]);
}

export function sanitizeStoredRuleIds(
  raw: unknown,
  allowedIds: ReadonlySet<string>
): readonly string[] {
  if (!Array.isArray(raw)) return [];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && allowedIds.has(item) && !seen.has(item)) {
      seen.add(item);
      unique.push(item);
    }
  }
  return unique;
}

/**
 * 严格运行期校验服务端清单校验响应（FE-API-001 / FE-TS-002：零无校验 as 断言）。
 */
export function parseChecklistValidationResponse(
  payload: unknown,
  expectedViewer: string,
  expectedRuleIds: readonly string[]
): ChecklistValidationReceipt | null {
  if (!isRecord(payload)) return null;
  if (payload.ok !== true || payload.validated !== true) return null;
  if (typeof payload.viewer !== 'string' || payload.viewer !== expectedViewer) return null;
  if (typeof payload.requestId !== 'string' || payload.requestId.trim().length < 8) return null;
  if (
    typeof payload.validatedCount !== 'number' ||
    !Number.isInteger(payload.validatedCount) ||
    !Array.isArray(payload.validatedRuleIds)
  ) {
    return null;
  }

  const ruleIds: string[] = [];
  for (const entry of payload.validatedRuleIds) {
    if (typeof entry !== 'string' || !/^FE-[A-Z][A-Z0-9]{1,11}-[0-9]{3}$/.test(entry)) {
      return null;
    }
    ruleIds.push(entry);
  }
  if (payload.validatedCount !== ruleIds.length) return null;
  if (!sameSortedRuleIds(ruleIds, expectedRuleIds)) return null;

  if (!isRecord(payload.levelCounts)) return null;
  const mandatory = payload.levelCounts['强制'];
  const recommended = payload.levelCounts['推荐'];
  const reference = payload.levelCounts['参考'];
  if (
    typeof mandatory !== 'number' ||
    !Number.isInteger(mandatory) ||
    mandatory < 0 ||
    typeof recommended !== 'number' ||
    !Number.isInteger(recommended) ||
    recommended < 0 ||
    typeof reference !== 'number' ||
    !Number.isInteger(reference) ||
    reference < 0 ||
    mandatory + recommended + reference !== ruleIds.length
  ) {
    return null;
  }

  return {
    ok: true,
    validated: true,
    viewer: payload.viewer,
    validatedCount: payload.validatedCount,
    validatedRuleIds: ruleIds,
    levelCounts: { 强制: mandatory, 推荐: recommended, 参考: reference },
    requestId: payload.requestId
  };
}
