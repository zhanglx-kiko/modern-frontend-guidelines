import fs from 'node:fs';
import path from 'node:path';
import { defineEventHandler, getHeader, getQuery } from 'h3';
import { resolveNuxtViewer, type NuxtRuleItem } from '../../app/utils/filter';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readHandbookRules(): readonly NuxtRuleItem[] {
  const candidates = [
    path.resolve(process.cwd(), '../../generated/explorer/index.json'),
    path.resolve(process.cwd(), 'generated/explorer/index.json')
  ];
  const indexPath = candidates.find((p) => fs.existsSync(p));
  if (!indexPath) {
    throw new Error('Cannot locate generated/explorer/index.json for vue-nuxt server API');
  }
  const parsed: unknown = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  if (!isRecord(parsed) || !Array.isArray(parsed.rules)) {
    throw new Error('Malformed generated explorer index');
  }

  const list: NuxtRuleItem[] = [];
  for (const raw of parsed.rules) {
    if (
      isRecord(raw) &&
      typeof raw.id === 'string' &&
      typeof raw.titleZh === 'string' &&
      typeof raw.titleEn === 'string' &&
      typeof raw.chapter === 'string' &&
      typeof raw.domain === 'string' &&
      (raw.level === '强制' || raw.level === '推荐' || raw.level === '参考')
    ) {
      list.push({
        id: raw.id,
        titleZh: raw.titleZh,
        titleEn: raw.titleEn,
        level: raw.level,
        chapter: raw.chapter,
        domain: raw.domain
      });
    }
  }
  return list;
}

/**
 * Nuxt Nitro 服务端接口（FE-SSR-001 / FE-SSR-003）：
 * - 逐请求解析 viewer，零模块级可变用户状态，防止跨请求串联。
 */
export default defineEventHandler((event) => {
  const query = getQuery(event);
  const viewer = resolveNuxtViewer(query.viewer, getHeader(event, 'x-demo-viewer'));
  const rules = readHandbookRules();

  return {
    viewer,
    totalRules: rules.length,
    rules
  };
});
