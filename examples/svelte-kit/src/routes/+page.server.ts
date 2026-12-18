import fs from 'node:fs';
import path from 'node:path';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { resolveSvelteViewer, sanitizeSvelteViewer, type SvelteRuleItem } from '../lib/filter';

const RULE_ID_FORMAT_RE = /^FE-[A-Z][A-Z0-9]{1,11}-[0-9]{3}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function loadRulesOnServer(): readonly SvelteRuleItem[] {
  const candidates = [
    path.resolve(process.cwd(), '../../generated/explorer/index.json'),
    path.resolve(process.cwd(), 'generated/explorer/index.json')
  ];
  const indexPath = candidates.find((p) => fs.existsSync(p));
  if (!indexPath) {
    throw new Error('Cannot locate generated/explorer/index.json for svelte-kit SSR load');
  }
  const parsed: unknown = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  if (!isRecord(parsed) || !Array.isArray(parsed.rules)) {
    throw new Error('Malformed explorer index JSON');
  }
  const items: SvelteRuleItem[] = [];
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
      items.push({
        id: raw.id,
        titleZh: raw.titleZh,
        titleEn: raw.titleEn,
        level: raw.level,
        chapter: raw.chapter,
        domain: raw.domain
      });
    }
  }
  return items;
}

/**
 * SvelteKit 服务端 load（FE-SSR-001 / FE-SSR-004）：
 * - 逐请求隔离解析 url 与 request.headers，绝不在模块级保存可变用户态；
 * - 仅返回客户端所需的最小公开字段。
 */
export const load: PageServerLoad = ({ url, request }) => {
  const viewer = resolveSvelteViewer(url.searchParams, request.headers);
  const rules = loadRulesOnServer();
  return {
    viewer,
    totalRules: rules.length,
    rules
  };
};

/**
 * 无状态服务端待复核清单校验 Action（FE-API-001 / FE-API-002 / FE-SSR-004）：
 * - 明确执行真实目录校验与等级统计，不伪造服务端持久化，零跨请求模块态；
 * - 拒绝空清单、非法编号格式及不存在于当前正式目录的规则编号。
 */
export const actions: Actions = {
  validate: async ({ request }) => {
    const formData = await request.formData();
    const viewer = sanitizeSvelteViewer(String(formData.get('viewer') ?? ''));
    const rawIds = formData.getAll('ruleId').map((v) => String(v));

    const uniqueIds: string[] = [];
    const seen = new Set<string>();
    const invalidFormatIds: string[] = [];
    for (const id of rawIds) {
      if (!RULE_ID_FORMAT_RE.test(id)) {
        invalidFormatIds.push(id);
        continue;
      }
      if (!seen.has(id)) {
        seen.add(id);
        uniqueIds.push(id);
      }
    }

    if (invalidFormatIds.length > 0) {
      return fail(422, {
        ok: false as const,
        viewer,
        ruleIds: rawIds,
        error: `包含格式非法的规则编号：${invalidFormatIds.join(', ')}`
      });
    }

    if (uniqueIds.length === 0) {
      return fail(422, {
        ok: false as const,
        viewer,
        ruleIds: rawIds,
        error: '待复核清单不能为空，请至少选择 1 条规则后再发起校验'
      });
    }

    const catalog = loadRulesOnServer();
    const catalogById = new Map(catalog.map((rule) => [rule.id, rule]));
    const unknownIds = uniqueIds.filter((id) => !catalogById.has(id));
    if (unknownIds.length > 0) {
      return fail(422, {
        ok: false as const,
        viewer,
        ruleIds: rawIds,
        error: `以下规则编号不在当前正式目录中：${unknownIds.join(', ')}`
      });
    }

    const sortedIds = [...uniqueIds].sort();
    const levelCounts = { 强制: 0, 推荐: 0, 参考: 0 };
    for (const id of sortedIds) {
      const rule = catalogById.get(id);
      if (rule) {
        levelCounts[rule.level] += 1;
      }
    }

    return {
      ok: true as const,
      validated: true as const,
      persistedOnServer: false as const,
      viewer,
      validatedCount: sortedIds.length,
      validatedRuleIds: sortedIds,
      levelCounts
    };
  }
};
