import fs from 'node:fs';
import path from 'node:path';
import { type RuleSummaryItem } from './filter';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseRuleSummaryItem(raw: unknown): RuleSummaryItem | null {
  if (!isRecord(raw)) return null;
  if (
    typeof raw.id !== 'string' ||
    typeof raw.titleZh !== 'string' ||
    typeof raw.titleEn !== 'string' ||
    typeof raw.chapter !== 'string' ||
    typeof raw.domain !== 'string'
  ) {
    return null;
  }
  if (raw.level !== '强制' && raw.level !== '推荐' && raw.level !== '参考') {
    return null;
  }
  return {
    id: raw.id,
    titleZh: raw.titleZh,
    titleEn: raw.titleEn,
    level: raw.level,
    chapter: raw.chapter,
    domain: raw.domain
  };
}

/**
 * 服务端只读读取规则索引（FE-SSR-001 / FE-API-001）：
 * - 不保存任何用户/请求级可变模块单例；
 * - 每次校验 unknown 载荷后再构造不可变规则列表。
 */
export function loadRulesOnServer(): readonly RuleSummaryItem[] {
  const indexPath = path.resolve(process.cwd(), '../../generated/explorer/index.json');
  const rawText = fs.readFileSync(indexPath, 'utf8');
  const parsed: unknown = JSON.parse(rawText);

  if (!isRecord(parsed) || !Array.isArray(parsed.rules)) {
    throw new Error('Invalid generated explorer index structure for react-next example');
  }

  const items: RuleSummaryItem[] = [];
  for (const entry of parsed.rules) {
    const item = parseRuleSummaryItem(entry);
    if (!item) {
      throw new Error('Encountered malformed rule entry in explorer index');
    }
    items.push(item);
  }
  return items;
}

export function sanitizeViewerLabel(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return 'guest';
  const cleaned = raw.trim().slice(0, 32);
  return /^[A-Za-z0-9_-]+$/.test(cleaned) ? cleaned : 'guest';
}
