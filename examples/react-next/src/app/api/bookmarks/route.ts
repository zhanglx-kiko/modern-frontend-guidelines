import { NextResponse } from 'next/server';
import { loadRulesOnServer, sanitizeViewerLabel } from '../../../lib/rules-server';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const RULE_ID_FORMAT_RE = /^FE-[A-Z][A-Z0-9]{1,11}-[0-9]{3}$/;

/**
 * 服务端待复核清单校验接口（FE-API-001 / FE-API-002 / FE-SSR-001）：
 * - 定位为无状态“服务端校验与规范化待复核清单”（不伪造服务端持久化，不跨请求共享可变用户状态）；
 * - 对照真实规则目录逐条校验规则 ID 格式与存在性，拒绝空清单、非法格式与未知规则编号。
 */
export async function POST(request: Request): Promise<NextResponse> {
  const requestId = request.headers.get('x-request-id')?.trim() ?? '';
  if (requestId.length < 8) {
    return NextResponse.json(
      { ok: false, error: 'Missing valid x-request-id correlation header (>= 8 chars)' },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload' }, { status: 400 });
  }

  if (!isRecord(body) || typeof body.viewer !== 'string' || !Array.isArray(body.ruleIds)) {
    return NextResponse.json({ ok: false, error: 'Invalid checklist payload' }, { status: 422 });
  }

  const uniqueInputIds: string[] = [];
  const seen = new Set<string>();
  const invalidRuleIds: string[] = [];

  for (const entry of body.ruleIds) {
    if (typeof entry !== 'string' || !RULE_ID_FORMAT_RE.test(entry)) {
      invalidRuleIds.push(String(entry));
      continue;
    }
    if (!seen.has(entry)) {
      seen.add(entry);
      uniqueInputIds.push(entry);
    }
  }

  if (invalidRuleIds.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        error: `包含格式非法的规则编号：${invalidRuleIds.join(', ')}`,
        invalidRuleIds
      },
      { status: 422 }
    );
  }

  if (uniqueInputIds.length === 0) {
    return NextResponse.json(
      { ok: false, error: '待复核清单不能为空，请至少选择 1 条规则' },
      { status: 422 }
    );
  }

  const catalog = loadRulesOnServer();
  const catalogById = new Map(catalog.map((rule) => [rule.id, rule]));
  const unknownRuleIds = uniqueInputIds.filter((id) => !catalogById.has(id));
  if (unknownRuleIds.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        error: `以下规则编号不在当前正式目录中：${unknownRuleIds.join(', ')}`,
        unknownRuleIds
      },
      { status: 422 }
    );
  }

  const sortedValidIds = [...uniqueInputIds].sort();
  const levelCounts = { 强制: 0, 推荐: 0, 参考: 0 };
  for (const id of sortedValidIds) {
    const rule = catalogById.get(id);
    if (rule) {
      levelCounts[rule.level] += 1;
    }
  }

  const viewer = sanitizeViewerLabel(body.viewer);
  return NextResponse.json({
    ok: true,
    validated: true,
    viewer,
    validatedCount: sortedValidIds.length,
    validatedRuleIds: sortedValidIds,
    levelCounts,
    requestId
  });
}
