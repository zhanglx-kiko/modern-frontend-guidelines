import type { ChapterFilter, LevelFilter, RuleIndexItem } from './types.js';

/**
 * 归一化规则编号查询词：去首尾空白、转小写并移除连字符与空格。
 * 例如 " FE-HTML-001 " / "fe-html-001" / "FEHTML001" 均归一化为 "fehtml001"。
 */
export function normalizeRuleIdQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, '');
}

function buildSearchableText(rule: RuleIndexItem): string {
  return [
    rule.id,
    rule.compactId,
    rule.titleZh,
    rule.titleEn,
    rule.summaryEn,
    rule.chapter,
    rule.chapterTitleZh,
    rule.domain,
    rule.domainNameZh,
    ...rule.keywordsZh,
    ...rule.keywordsEn
  ]
    .join(' ')
    .toLowerCase();
}

function matchesToken(rule: RuleIndexItem, searchableText: string, token: string): boolean {
  const lower = token.toLowerCase();
  const compact = normalizeRuleIdQuery(token);
  if (compact.length > 0 && rule.compactId === compact) {
    return true;
  }
  if (compact.length >= 4 && rule.compactId.includes(compact)) {
    return true;
  }
  return searchableText.includes(lower);
}

/**
 * 组合筛选语义：
 * 1. 章节筛选（ALL 或精确等于两位章节编号）、等级筛选（ALL 或精确等于 强制 / 推荐 / 参考）与关键词查询取交集（AND）。
 * 2. 关键词按空白拆分为多个词元，全部词元均须命中规则的可检索字段（AND）。
 * 3. 若整段查询（忽略大小写与连字符）精确命中某条规则的 compactId，该条规则排在结果首位。
 */
export function filterRules(
  rules: readonly RuleIndexItem[],
  query: string,
  levelFilter: LevelFilter,
  chapterFilter: ChapterFilter = 'ALL'
): RuleIndexItem[] {
  const chapterMatched =
    chapterFilter === 'ALL' ? [...rules] : rules.filter((rule) => rule.chapter === chapterFilter);

  const scoped =
    levelFilter === 'ALL'
      ? chapterMatched
      : chapterMatched.filter((rule) => rule.level === levelFilter);

  const trimmed = query.trim();
  if (trimmed.length === 0) {
    return scoped;
  }

  const normalizedWhole = normalizeRuleIdQuery(trimmed);
  const tokens = trimmed.split(/\s+/).filter((token) => token.length > 0);

  const exactIdHits: RuleIndexItem[] = [];
  const otherHits: RuleIndexItem[] = [];

  for (const rule of scoped) {
    if (normalizedWhole.length > 0 && rule.compactId === normalizedWhole) {
      exactIdHits.push(rule);
      continue;
    }
    const searchable = buildSearchableText(rule);
    const allMatched = tokens.every((token) => matchesToken(rule, searchable, token));
    if (allMatched) {
      otherHits.push(rule);
    }
  }

  return [...exactIdHits, ...otherHits];
}
