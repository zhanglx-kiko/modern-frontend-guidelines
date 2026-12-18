export interface NuxtRuleItem {
  readonly id: string;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly level: '强制' | '推荐' | '参考';
  readonly chapter: string;
  readonly domain: string;
}

export type NuxtLevelFilter = 'ALL' | '强制' | '推荐' | '参考';

export function filterNuxtRules(
  rules: readonly NuxtRuleItem[],
  query: string,
  level: NuxtLevelFilter
): readonly NuxtRuleItem[] {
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

export function extractFirstScalar(raw: unknown): string | undefined {
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw)) {
    const first: unknown = raw[0];
    return typeof first === 'string' ? first : undefined;
  }
  return undefined;
}

export function sanitizeNuxtViewer(raw: unknown): string {
  const candidate = extractFirstScalar(raw);
  if (typeof candidate !== 'string') return 'guest';
  const cleaned = candidate.trim().slice(0, 32);
  return /^[A-Za-z0-9_-]+$/.test(cleaned) ? cleaned : 'guest';
}

/**
 * 统一解析演示视角标签（SSR 与客户端共享同一优先级）：
 * - 显式提供 query.viewer（含重复参数取首个、空串或非法字符回退 guest）优先于请求头；
 * - 仅当 query.viewer 未出现（undefined）时读取 x-demo-viewer 请求头；
 * - 该值仅用于演示请求隔离，不构成任何身份鉴权凭据。
 */
export function resolveNuxtViewer(rawQuery: unknown, rawHeader: unknown): string {
  if (rawQuery !== undefined) {
    return sanitizeNuxtViewer(rawQuery);
  }
  return sanitizeNuxtViewer(rawHeader);
}
