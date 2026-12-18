export interface AngularRuleItem {
  readonly id: string;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly level: '强制' | '推荐' | '参考';
  readonly chapter: string;
  readonly domain: string;
}

export type AngularLevelFilter = 'ALL' | '强制' | '推荐' | '参考';

export function filterAngularRules(
  rules: readonly AngularRuleItem[],
  query: string,
  level: AngularLevelFilter
): readonly AngularRuleItem[] {
  const q = query.trim().toLowerCase();
  const compactQ = q.replace(/-/g, '');

  return rules.filter((item) => {
    if (level !== 'ALL' && item.level !== level) {
      return false;
    }
    if (!q) {
      return true;
    }
    return (
      item.id.toLowerCase().includes(q) ||
      item.id.toLowerCase().replace(/-/g, '').includes(compactQ) ||
      item.titleZh.toLowerCase().includes(q) ||
      item.titleEn.toLowerCase().includes(q) ||
      item.domain.toLowerCase().includes(q)
    );
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseAngularRulesPayload(payload: unknown): readonly AngularRuleItem[] {
  if (!isRecord(payload) || !Array.isArray(payload['rules'])) {
    throw new Error('规则索引响应格式无效：缺少 rules 数组');
  }
  const parsed: AngularRuleItem[] = [];
  for (const raw of payload['rules']) {
    if (
      !isRecord(raw) ||
      typeof raw['id'] !== 'string' ||
      typeof raw['titleZh'] !== 'string' ||
      typeof raw['titleEn'] !== 'string' ||
      typeof raw['chapter'] !== 'string' ||
      typeof raw['domain'] !== 'string' ||
      (raw['level'] !== '强制' && raw['level'] !== '推荐' && raw['level'] !== '参考')
    ) {
      throw new Error('规则索引包含结构无效的条目');
    }
    parsed.push({
      id: raw['id'],
      titleZh: raw['titleZh'],
      titleEn: raw['titleEn'],
      level: raw['level'],
      chapter: raw['chapter'],
      domain: raw['domain']
    });
  }
  return parsed;
}
