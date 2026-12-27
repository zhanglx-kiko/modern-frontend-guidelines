import {
  RuleDataError,
  type FrameworkScopeItem,
  type RuleCheckerBinding,
  type RuleDetailDocument,
  type RuleDetailSections,
  type RuleExceptions,
  type RuleIndexDocument,
  type RuleIndexItem,
  type RuleLevel,
  type RuleScope,
  type RuleSourceEntry,
  type RuleStatus,
  type RuleVerification,
  type TargetScopeId,
  type VerificationCoverage,
  type VerificationMethod
} from './types.js';

export const EXPECTED_GENERATED_BY = 'scripts/generate.mjs';
export const RULE_ID_RE = /^FE-([A-Z][A-Z0-9]{1,11})-([0-9]{3})$/;
export const CONTRACT_MIN_LENGTHS = {
  titleZh: 4,
  titleEn: 4,
  summaryEn: 12,
  chapterTitleZh: 2,
  domainNameZh: 2,
  section: 10
} as const;
const SEMVER_RE = /^[0-9]+\.[0-9]+\.[0-9]+$/;
const CHAPTER_CODE_RE = /^[0-9]{2}$/;
const DOMAIN_CODE_RE = /^[A-Z][A-Z0-9]{1,11}$/;

const VALID_LEVELS: ReadonlySet<string> = new Set<RuleLevel>(['强制', '推荐', '参考']);
const VALID_STATUSES: ReadonlySet<string> = new Set<RuleStatus>([
  'active',
  'deprecated',
  'replaced'
]);
const VALID_METHODS: ReadonlySet<string> = new Set<VerificationMethod>([
  'static',
  'type',
  'unit',
  'browser',
  'manual'
]);
const VALID_COVERAGES: ReadonlySet<string> = new Set<VerificationCoverage>([
  'full-for-scoped-condition',
  'partial',
  'manual-only'
]);
const VALID_SOURCE_TYPES: ReadonlySet<string> = new Set([
  'STANDARD',
  'FRAMEWORK',
  'OFFICIAL',
  'INDUSTRY',
  'TOOL',
  'LX'
]);
const VALID_HOSTS: ReadonlySet<string> = new Set(['browser', 'node', 'worker', 'universal']);
const VALID_PHASES: ReadonlySet<string> = new Set([
  'authoring',
  'build',
  'ssr',
  'hydration',
  'client-runtime',
  'test',
  'delivery'
]);
const VALID_LANGUAGES: ReadonlySet<string> = new Set([
  'html',
  'css',
  'javascript',
  'typescript',
  'markdown',
  'any'
]);
const VALID_TARGET_SCOPES: ReadonlySet<string> = new Set<TargetScopeId>([
  'app-ts',
  'unit-test-ts',
  'e2e-test-ts',
  'node-js-scripts',
  'app-css',
  'react-tsx',
  'vue-sfc',
  'angular-ts',
  'svelte-sfc',
  'repo-root'
]);

// 与 schemas/rule-index.schema.json 和 schemas/rule-detail.schema.json 的 additionalProperties: false 严格对齐
const ALLOWED_INDEX_ROOT_KEYS: ReadonlySet<string> = new Set([
  'generatedBy',
  'handbookVersion',
  'totalRules',
  'levelCounts',
  'rules'
]);
const ALLOWED_INDEX_ITEM_KEYS: ReadonlySet<string> = new Set([
  'id',
  'compactId',
  'titleZh',
  'titleEn',
  'summaryEn',
  'level',
  'chapter',
  'chapterTitleZh',
  'domain',
  'domainNameZh',
  'status',
  'verificationMethods',
  'coverage',
  'keywordsZh',
  'keywordsEn',
  'detailPath'
]);
const ALLOWED_DETAIL_ROOT_KEYS: ReadonlySet<string> = new Set([
  'generatedBy',
  'handbookVersion',
  'id',
  'titleZh',
  'titleEn',
  'summaryEn',
  'level',
  'chapter',
  'chapterTitleZh',
  'domain',
  'domainNameZh',
  'status',
  'introducedIn',
  'scope',
  'sections',
  'exceptions',
  'verification',
  'sources',
  'relatedRules'
]);
const ALLOWED_FRAMEWORK_KEYS: ReadonlySet<string> = new Set(['name', 'version']);
const ALLOWED_SCOPE_KEYS: ReadonlySet<string> = new Set([
  'hosts',
  'phases',
  'languages',
  'languageVersion',
  'browserBaseline',
  'frameworks',
  'metaFrameworks',
  'scenarios'
]);
const ALLOWED_SECTION_KEYS: ReadonlySet<string> = new Set([
  'specification',
  'rationale',
  'compliantExamples',
  'nonCompliantExamples',
  'exceptionsDetail',
  'verificationBoundary'
]);
const ALLOWED_EXCEPTION_KEYS: ReadonlySet<string> = new Set([
  'allowed',
  'summary',
  'conditions',
  'approvalAndVerification'
]);
const ALLOWED_VERIFICATION_KEYS: ReadonlySet<string> = new Set([
  'methods',
  'coverage',
  'coverageSummary',
  'checkers',
  'fixtures',
  'tests',
  'manualReviewPoints'
]);
const ALLOWED_CHECKER_KEYS: ReadonlySet<string> = new Set([
  'tool',
  'ruleKey',
  'configRef',
  'optionsSummary',
  'severity',
  'requireTypeInfo',
  'requiredOptions',
  'targetScopes',
  'targetPaths',
  'excludedScopes'
]);
const ALLOWED_SOURCE_KEYS: ReadonlySet<string> = new Set([
  'key',
  'type',
  'name',
  'url',
  'section',
  'appliesToVersion',
  'verifiedAt',
  'basis',
  'boundary'
]);

export function toCompactRuleId(ruleId: string): string {
  return ruleId.toLowerCase().replace(/-/g, '');
}

/**
 * 按 Unicode 码点（code points）统计字符串长度，与仓库锁定的 Ajv 8.20.0 默认 ucs2length
 * 及 JSON Schema Draft-07 minLength 语义一致：
 * - 合法 UTF-16 代理对（高代理 0xD800..0xDBFF + 低代理 0xDC00..0xDFFF，如“𠮷”“😀”）计为 1；
 * - BMP 字符与孤立代理码元各计为 1；
 * - 不按字素簇合并，组合附加符号序列（如 "e\u0301"）与多码点 emoji（如 "👨‍👩‍👧‍👦"）按各自码点数统计；
 * - 不对字符串执行 Unicode 归一化或删除/改写原始文本。
 */
export function countUnicodeCodePoints(value: string): number {
  const len = value.length;
  let count = 0;
  let pos = 0;
  while (pos < len) {
    count += 1;
    const code = value.charCodeAt(pos);
    pos += 1;
    if (code >= 0xd800 && code <= 0xdbff && pos < len) {
      const next = value.charCodeAt(pos);
      if ((next & 0xfc00) === 0xdc00) {
        pos += 1;
      }
    }
  }
  return count;
}

export type StringLengthCheckResult =
  | { readonly ok: true; readonly rawCodePoints: number; readonly trimmedCodePoints: number }
  | {
      readonly ok: false;
      readonly reason: 'schema-min-length' | 'blank-only' | 'trimmed-min-length';
      readonly rawCodePoints: number;
      readonly trimmedCodePoints: number;
    };

/**
 * 分层校验字符串长度（均以 Unicode 码点计数，不修改原始文本）：
 * 1. Schema 层：原字符串 Unicode 码点数须 >= minLength（与 Ajv 8.20.0 minLength 一致）；
 * 2. 凌霄版业务层：拒绝纯空白字符串，且 trim() 后的非空白内容码点数亦须 >= minLength。
 */
export function checkContractStringLength(
  value: string,
  minLength: number
): StringLengthCheckResult {
  const rawCodePoints = countUnicodeCodePoints(value);
  const trimmedCodePoints = countUnicodeCodePoints(value.trim());

  if (rawCodePoints < minLength) {
    return { ok: false, reason: 'schema-min-length', rawCodePoints, trimmedCodePoints };
  }
  if (trimmedCodePoints === 0) {
    return { ok: false, reason: 'blank-only', rawCodePoints, trimmedCodePoints };
  }
  if (trimmedCodePoints < minLength) {
    return { ok: false, reason: 'trimmed-min-length', rawCodePoints, trimmedCodePoints };
  }
  return { ok: true, rawCodePoints, trimmedCodePoints };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertAllowedKeys(
  record: Record<string, unknown>,
  allowedKeys: ReadonlySet<string>,
  objectPath: string,
  targetId?: string
): void {
  for (const key of Object.keys(record)) {
    if (!allowedKeys.has(key)) {
      throw new RuleDataError(
        'invalid-contract',
        `对象 ${objectPath} 包含契约未声明的额外字段：${key}`,
        { targetId }
      );
    }
  }
}

function assertStringWithMinLength(
  value: unknown,
  minLength: number,
  fieldPath: string,
  targetId?: string
): string {
  if (typeof value !== 'string') {
    throw new RuleDataError('invalid-contract', `字段 ${fieldPath} 必须为字符串`, {
      targetId
    });
  }
  const check = checkContractStringLength(value, minLength);
  if (!check.ok) {
    if (check.reason === 'schema-min-length') {
      throw new RuleDataError(
        'invalid-contract',
        `字段 ${fieldPath} 的 Unicode 码点长度（${check.rawCodePoints}）小于 Schema 最小长度要求（${minLength}）`,
        { targetId }
      );
    }
    if (check.reason === 'blank-only') {
      throw new RuleDataError('invalid-contract', `字段 ${fieldPath} 不能为纯空白字符串`, {
        targetId
      });
    }
    throw new RuleDataError(
      'invalid-contract',
      `字段 ${fieldPath} 去除首尾空白后的非空白 Unicode 码点长度（${check.trimmedCodePoints}）小于业务最小要求（${minLength}）`,
      { targetId }
    );
  }
  return value;
}

function assertNonEmptyString(value: unknown, fieldPath: string, targetId?: string): string {
  return assertStringWithMinLength(value, 1, fieldPath, targetId);
}

function assertPatternString(
  value: unknown,
  pattern: RegExp,
  fieldPath: string,
  description: string,
  targetId?: string
): string {
  const str = assertNonEmptyString(value, fieldPath, targetId);
  if (!pattern.test(str)) {
    throw new RuleDataError('invalid-contract', `字段 ${fieldPath} 不满足${description}：${str}`, {
      targetId
    });
  }
  return str;
}

function assertNonNegativeInteger(value: unknown, fieldPath: string, targetId?: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new RuleDataError('invalid-contract', `字段 ${fieldPath} 必须为非负整数`, {
      targetId
    });
  }
  return value;
}

function assertStringArray(
  value: unknown,
  fieldPath: string,
  {
    minLength = 0,
    allowedValues,
    unique = false,
    targetId
  }: {
    minLength?: number;
    allowedValues?: ReadonlySet<string>;
    unique?: boolean;
    targetId?: string | undefined;
  } = {}
): string[] {
  if (!Array.isArray(value) || value.length < minLength) {
    throw new RuleDataError(
      'invalid-contract',
      `字段 ${fieldPath} 必须为数组且至少包含 ${minLength} 项`,
      { targetId }
    );
  }
  const result: string[] = [];
  const seen = unique ? new Set<string>() : null;
  for (let i = 0; i < value.length; i += 1) {
    const item = assertNonEmptyString(value[i], `${fieldPath}[${i}]`, targetId);
    if (allowedValues && !allowedValues.has(item)) {
      throw new RuleDataError(
        'invalid-contract',
        `字段 ${fieldPath}[${i}] 包含非法枚举值：${item}`,
        { targetId }
      );
    }
    if (seen) {
      if (seen.has(item)) {
        throw new RuleDataError('invalid-contract', `字段 ${fieldPath} 包含重复项：${item}`, {
          targetId
        });
      }
      seen.add(item);
    }
    result.push(item);
  }
  return result;
}

function assertRuleLevel(value: unknown, fieldPath: string, targetId?: string): RuleLevel {
  if (typeof value !== 'string' || !VALID_LEVELS.has(value)) {
    throw new RuleDataError('invalid-contract', `字段 ${fieldPath} 包含非法约束等级`, {
      targetId
    });
  }
  return value as RuleLevel;
}

function assertRuleStatus(value: unknown, fieldPath: string, targetId?: string): RuleStatus {
  if (typeof value !== 'string' || !VALID_STATUSES.has(value)) {
    throw new RuleDataError('invalid-contract', `字段 ${fieldPath} 包含非法规则状态`, {
      targetId
    });
  }
  return value as RuleStatus;
}

function assertVerificationMethods(
  value: unknown,
  fieldPath: string,
  targetId?: string
): VerificationMethod[] {
  const rawList = assertStringArray(value, fieldPath, {
    minLength: 1,
    allowedValues: VALID_METHODS,
    targetId
  });
  return rawList as VerificationMethod[];
}

function assertCoverage(
  value: unknown,
  fieldPath: string,
  targetId?: string
): VerificationCoverage {
  if (typeof value !== 'string' || !VALID_COVERAGES.has(value)) {
    throw new RuleDataError('invalid-contract', `字段 ${fieldPath} 包含非法覆盖程度`, {
      targetId
    });
  }
  return value as VerificationCoverage;
}

function parseIndexItem(value: unknown, index: number): RuleIndexItem {
  const prefix = `rules[${index}]`;
  if (!isRecord(value)) {
    throw new RuleDataError('invalid-contract', `${prefix} 必须为对象`);
  }
  assertAllowedKeys(value, ALLOWED_INDEX_ITEM_KEYS, prefix);

  const id = assertNonEmptyString(value.id, `${prefix}.id`);
  const idMatch = id.match(RULE_ID_RE);
  if (!idMatch) {
    throw new RuleDataError('invalid-contract', `${prefix}.id 格式不合法：${id}`);
  }
  const idDomain = idMatch[1];

  const compactId = assertNonEmptyString(value.compactId, `${prefix}.compactId`, id);
  const expectedCompactId = toCompactRuleId(id);
  if (compactId !== expectedCompactId) {
    throw new RuleDataError(
      'invalid-contract',
      `${prefix}.compactId（${compactId}）与规则编号 ${id} 归一化结果（${expectedCompactId}）不一致`,
      { targetId: id }
    );
  }

  const chapter = assertPatternString(
    value.chapter,
    CHAPTER_CODE_RE,
    `${prefix}.chapter`,
    '两位章节编号',
    id
  );
  const domain = assertPatternString(
    value.domain,
    DOMAIN_CODE_RE,
    `${prefix}.domain`,
    '受控领域代码',
    id
  );
  if (domain !== idDomain) {
    throw new RuleDataError(
      'invalid-contract',
      `${prefix}.domain（${domain}）与规则编号领域段（${idDomain}）不一致`,
      { targetId: id }
    );
  }

  const detailPath = assertNonEmptyString(value.detailPath, `${prefix}.detailPath`, id);
  const expectedDetailPath = `rules/${id}.json`;
  if (detailPath !== expectedDetailPath) {
    throw new RuleDataError(
      'invalid-contract',
      `${prefix}.detailPath（${detailPath}）与预期路径 ${expectedDetailPath} 不一致`,
      { targetId: id }
    );
  }

  return {
    id,
    compactId,
    titleZh: assertStringWithMinLength(
      value.titleZh,
      CONTRACT_MIN_LENGTHS.titleZh,
      `${prefix}.titleZh`,
      id
    ),
    titleEn: assertStringWithMinLength(
      value.titleEn,
      CONTRACT_MIN_LENGTHS.titleEn,
      `${prefix}.titleEn`,
      id
    ),
    summaryEn: assertStringWithMinLength(
      value.summaryEn,
      CONTRACT_MIN_LENGTHS.summaryEn,
      `${prefix}.summaryEn`,
      id
    ),
    level: assertRuleLevel(value.level, `${prefix}.level`, id),
    chapter,
    chapterTitleZh: assertStringWithMinLength(
      value.chapterTitleZh,
      CONTRACT_MIN_LENGTHS.chapterTitleZh,
      `${prefix}.chapterTitleZh`,
      id
    ),
    domain,
    domainNameZh: assertStringWithMinLength(
      value.domainNameZh,
      CONTRACT_MIN_LENGTHS.domainNameZh,
      `${prefix}.domainNameZh`,
      id
    ),
    status: assertRuleStatus(value.status, `${prefix}.status`, id),
    verificationMethods: assertVerificationMethods(
      value.verificationMethods,
      `${prefix}.verificationMethods`,
      id
    ),
    coverage: assertCoverage(value.coverage, `${prefix}.coverage`, id),
    keywordsZh: assertStringArray(value.keywordsZh, `${prefix}.keywordsZh`, { targetId: id }),
    keywordsEn: assertStringArray(value.keywordsEn, `${prefix}.keywordsEn`, { targetId: id }),
    detailPath
  };
}

/**
 * FE-API-001：使用外部索引 JSON 前分层执行：
 * 1. schemas/rule-index.schema.json 全部字段、Unicode 码点 minLength 与 additionalProperties: false；
 * 2. 凌霄版额外业务约束（trim 后非空白码点下限、ID 唯一性、compactId/detailPath 一致、非负整数等级统计及实际分布对齐）。
 */
export function parseRuleIndexDocument(payload: unknown): RuleIndexDocument {
  if (!isRecord(payload)) {
    throw new RuleDataError('invalid-contract', '规则索引响应根节点必须为 JSON 对象');
  }
  assertAllowedKeys(payload, ALLOWED_INDEX_ROOT_KEYS, 'index');

  const generatedBy = assertNonEmptyString(payload.generatedBy, 'generatedBy');
  if (generatedBy !== EXPECTED_GENERATED_BY) {
    throw new RuleDataError(
      'invalid-contract',
      `字段 generatedBy 必须为 ${EXPECTED_GENERATED_BY}，收到 ${generatedBy}`
    );
  }

  const handbookVersion = assertPatternString(
    payload.handbookVersion,
    SEMVER_RE,
    'handbookVersion',
    '语义版本号'
  );

  const totalRules = assertNonNegativeInteger(payload.totalRules, 'totalRules');
  if (totalRules < 1) {
    throw new RuleDataError('invalid-contract', '字段 totalRules 必须为正整数');
  }

  if (!isRecord(payload.levelCounts)) {
    throw new RuleDataError('invalid-contract', '字段 levelCounts 必须为对象');
  }
  assertAllowedKeys(payload.levelCounts, VALID_LEVELS, 'levelCounts');

  const mandatoryCount = assertNonNegativeInteger(payload.levelCounts['强制'], 'levelCounts.强制');
  const recommendedCount = assertNonNegativeInteger(
    payload.levelCounts['推荐'],
    'levelCounts.推荐'
  );
  const referenceCount = assertNonNegativeInteger(payload.levelCounts['参考'], 'levelCounts.参考');

  if (!Array.isArray(payload.rules) || payload.rules.length === 0) {
    throw new RuleDataError('invalid-contract', '字段 rules 必须为非空数组');
  }

  const seenIds = new Set<string>();
  const actualCounts: Record<RuleLevel, number> = { 强制: 0, 推荐: 0, 参考: 0 };
  const rules: RuleIndexItem[] = [];

  for (let idx = 0; idx < payload.rules.length; idx += 1) {
    const item = parseIndexItem(payload.rules[idx], idx);
    if (seenIds.has(item.id)) {
      throw new RuleDataError('invalid-contract', `规则索引中存在重复规则 ID：${item.id}`, {
        targetId: item.id
      });
    }
    seenIds.add(item.id);
    actualCounts[item.level] += 1;
    rules.push(item);
  }

  if (rules.length !== totalRules) {
    throw new RuleDataError(
      'invalid-contract',
      `索引条目数（${rules.length}）与 totalRules（${totalRules}）不一致`
    );
  }

  const declaredSum = mandatoryCount + recommendedCount + referenceCount;
  if (declaredSum !== totalRules) {
    throw new RuleDataError(
      'invalid-contract',
      `levelCounts 总和（${declaredSum}）与 totalRules（${totalRules}）不一致`
    );
  }

  if (
    actualCounts['强制'] !== mandatoryCount ||
    actualCounts['推荐'] !== recommendedCount ||
    actualCounts['参考'] !== referenceCount
  ) {
    throw new RuleDataError(
      'invalid-contract',
      `levelCounts 分布（强制=${mandatoryCount}, 推荐=${recommendedCount}, 参考=${referenceCount}）与实际列表统计（强制=${actualCounts['强制']}, 推荐=${actualCounts['推荐']}, 参考=${actualCounts['参考']}）不一致`
    );
  }

  return {
    generatedBy,
    handbookVersion,
    totalRules,
    levelCounts: {
      强制: mandatoryCount,
      推荐: recommendedCount,
      参考: referenceCount
    },
    rules
  };
}

function parseFrameworkList(
  value: unknown,
  fieldPath: string,
  targetId: string
): FrameworkScopeItem[] {
  if (!Array.isArray(value)) {
    throw new RuleDataError('invalid-contract', `字段 ${fieldPath} 必须为数组`, { targetId });
  }
  const items: FrameworkScopeItem[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const raw: unknown = value[i];
    if (!isRecord(raw)) {
      throw new RuleDataError('invalid-contract', `字段 ${fieldPath}[${i}] 必须为对象`, {
        targetId
      });
    }
    assertAllowedKeys(raw, ALLOWED_FRAMEWORK_KEYS, `${fieldPath}[${i}]`, targetId);
    const name = assertNonEmptyString(raw.name, `${fieldPath}[${i}].name`, targetId);
    const version =
      raw.version === undefined
        ? undefined
        : assertNonEmptyString(raw.version, `${fieldPath}[${i}].version`, targetId);
    items.push(version !== undefined ? { name, version } : { name });
  }
  return items;
}

function parseScope(value: unknown, targetId: string): RuleScope {
  if (!isRecord(value)) {
    throw new RuleDataError('invalid-contract', '字段 scope 必须为对象', { targetId });
  }
  assertAllowedKeys(value, ALLOWED_SCOPE_KEYS, 'scope', targetId);
  return {
    hosts: assertStringArray(value.hosts, 'scope.hosts', {
      minLength: 1,
      allowedValues: VALID_HOSTS,
      targetId
    }),
    phases: assertStringArray(value.phases, 'scope.phases', {
      minLength: 1,
      allowedValues: VALID_PHASES,
      targetId
    }),
    languages: assertStringArray(value.languages, 'scope.languages', {
      minLength: 1,
      allowedValues: VALID_LANGUAGES,
      targetId
    }),
    languageVersion:
      value.languageVersion === undefined
        ? undefined
        : assertNonEmptyString(value.languageVersion, 'scope.languageVersion', targetId),
    browserBaseline:
      value.browserBaseline === undefined
        ? undefined
        : assertNonEmptyString(value.browserBaseline, 'scope.browserBaseline', targetId),
    frameworks: parseFrameworkList(value.frameworks, 'scope.frameworks', targetId),
    metaFrameworks: parseFrameworkList(value.metaFrameworks, 'scope.metaFrameworks', targetId),
    scenarios: assertStringArray(value.scenarios, 'scope.scenarios', { minLength: 1, targetId })
  };
}

function parseSections(value: unknown, targetId: string): RuleDetailSections {
  if (!isRecord(value)) {
    throw new RuleDataError('invalid-contract', '字段 sections 必须为对象', { targetId });
  }
  assertAllowedKeys(value, ALLOWED_SECTION_KEYS, 'sections', targetId);
  return {
    specification: assertStringWithMinLength(
      value.specification,
      CONTRACT_MIN_LENGTHS.section,
      'sections.specification',
      targetId
    ),
    rationale: assertStringWithMinLength(
      value.rationale,
      CONTRACT_MIN_LENGTHS.section,
      'sections.rationale',
      targetId
    ),
    compliantExamples: assertStringWithMinLength(
      value.compliantExamples,
      CONTRACT_MIN_LENGTHS.section,
      'sections.compliantExamples',
      targetId
    ),
    nonCompliantExamples: assertStringWithMinLength(
      value.nonCompliantExamples,
      CONTRACT_MIN_LENGTHS.section,
      'sections.nonCompliantExamples',
      targetId
    ),
    exceptionsDetail: assertStringWithMinLength(
      value.exceptionsDetail,
      CONTRACT_MIN_LENGTHS.section,
      'sections.exceptionsDetail',
      targetId
    ),
    verificationBoundary: assertStringWithMinLength(
      value.verificationBoundary,
      CONTRACT_MIN_LENGTHS.section,
      'sections.verificationBoundary',
      targetId
    )
  };
}

function parseExceptions(value: unknown, targetId: string): RuleExceptions {
  if (!isRecord(value)) {
    throw new RuleDataError('invalid-contract', '字段 exceptions 必须为对象', { targetId });
  }
  assertAllowedKeys(value, ALLOWED_EXCEPTION_KEYS, 'exceptions', targetId);
  if (typeof value.allowed !== 'boolean') {
    throw new RuleDataError('invalid-contract', '字段 exceptions.allowed 必须为布尔值', {
      targetId
    });
  }
  return {
    allowed: value.allowed,
    summary: assertNonEmptyString(value.summary, 'exceptions.summary', targetId),
    conditions: assertStringArray(value.conditions, 'exceptions.conditions', {
      minLength: 1,
      targetId
    }),
    approvalAndVerification: assertNonEmptyString(
      value.approvalAndVerification,
      'exceptions.approvalAndVerification',
      targetId
    )
  };
}

function parseCheckers(value: unknown, targetId: string): RuleCheckerBinding[] {
  if (!Array.isArray(value)) {
    throw new RuleDataError('invalid-contract', '字段 verification.checkers 必须为数组', {
      targetId
    });
  }
  const result: RuleCheckerBinding[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const raw: unknown = value[i];
    if (!isRecord(raw)) {
      throw new RuleDataError('invalid-contract', `字段 verification.checkers[${i}] 必须为对象`, {
        targetId
      });
    }
    assertAllowedKeys(raw, ALLOWED_CHECKER_KEYS, `verification.checkers[${i}]`, targetId);
    const tool = assertNonEmptyString(raw.tool, `verification.checkers[${i}].tool`, targetId);
    const ruleKey = assertNonEmptyString(
      raw.ruleKey,
      `verification.checkers[${i}].ruleKey`,
      targetId
    );
    const configRef = assertNonEmptyString(
      raw.configRef,
      `verification.checkers[${i}].configRef`,
      targetId
    );
    const optionsSummary =
      raw.optionsSummary === undefined
        ? undefined
        : assertNonEmptyString(
            raw.optionsSummary,
            `verification.checkers[${i}].optionsSummary`,
            targetId
          );

    let severity: 'error' | 'warn' | undefined;
    if (raw.severity !== undefined) {
      if (raw.severity !== 'error' && raw.severity !== 'warn') {
        throw new RuleDataError(
          'invalid-contract',
          `字段 verification.checkers[${i}].severity 非法`,
          { targetId }
        );
      }
      severity = raw.severity;
    }

    let requireTypeInfo: boolean | undefined;
    if (raw.requireTypeInfo !== undefined) {
      if (typeof raw.requireTypeInfo !== 'boolean') {
        throw new RuleDataError(
          'invalid-contract',
          `字段 verification.checkers[${i}].requireTypeInfo 必须为布尔值`,
          { targetId }
        );
      }
      requireTypeInfo = raw.requireTypeInfo;
    }

    let requiredOptions: Readonly<Record<string, unknown>> | undefined;
    if (raw.requiredOptions !== undefined) {
      if (!isRecord(raw.requiredOptions)) {
        throw new RuleDataError(
          'invalid-contract',
          `字段 verification.checkers[${i}].requiredOptions 必须为对象`,
          { targetId }
        );
      }
      requiredOptions = raw.requiredOptions;
    }

    const targetScopes =
      raw.targetScopes === undefined
        ? undefined
        : (assertStringArray(raw.targetScopes, `verification.checkers[${i}].targetScopes`, {
            minLength: 1,
            allowedValues: VALID_TARGET_SCOPES,
            unique: true,
            targetId
          }) as TargetScopeId[]);

    const targetPaths =
      raw.targetPaths === undefined
        ? undefined
        : assertStringArray(raw.targetPaths, `verification.checkers[${i}].targetPaths`, {
            minLength: 1,
            targetId
          });

    const excludedScopes =
      raw.excludedScopes === undefined
        ? undefined
        : (assertStringArray(raw.excludedScopes, `verification.checkers[${i}].excludedScopes`, {
            minLength: 1,
            allowedValues: VALID_TARGET_SCOPES,
            unique: true,
            targetId
          }) as TargetScopeId[]);

    result.push({
      tool,
      ruleKey,
      configRef,
      ...(optionsSummary !== undefined ? { optionsSummary } : {}),
      ...(severity !== undefined ? { severity } : {}),
      ...(requireTypeInfo !== undefined ? { requireTypeInfo } : {}),
      ...(requiredOptions !== undefined ? { requiredOptions } : {}),
      ...(targetScopes !== undefined ? { targetScopes } : {}),
      ...(targetPaths !== undefined ? { targetPaths } : {}),
      ...(excludedScopes !== undefined ? { excludedScopes } : {})
    });
  }
  return result;
}

function parseVerification(value: unknown, targetId: string): RuleVerification {
  if (!isRecord(value)) {
    throw new RuleDataError('invalid-contract', '字段 verification 必须为对象', { targetId });
  }
  assertAllowedKeys(value, ALLOWED_VERIFICATION_KEYS, 'verification', targetId);
  return {
    methods: assertVerificationMethods(value.methods, 'verification.methods', targetId),
    coverage: assertCoverage(value.coverage, 'verification.coverage', targetId),
    coverageSummary: assertNonEmptyString(
      value.coverageSummary,
      'verification.coverageSummary',
      targetId
    ),
    checkers: parseCheckers(value.checkers, targetId),
    fixtures: assertStringArray(value.fixtures, 'verification.fixtures', { targetId }),
    tests: assertStringArray(value.tests, 'verification.tests', { targetId }),
    manualReviewPoints: assertStringArray(
      value.manualReviewPoints,
      'verification.manualReviewPoints',
      { targetId }
    )
  };
}

function parseSources(value: unknown, targetId: string): RuleSourceEntry[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new RuleDataError('invalid-contract', '字段 sources 必须为非空数组', { targetId });
  }
  const list: RuleSourceEntry[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const raw: unknown = value[i];
    if (!isRecord(raw)) {
      throw new RuleDataError('invalid-contract', `字段 sources[${i}] 必须为对象`, { targetId });
    }
    assertAllowedKeys(raw, ALLOWED_SOURCE_KEYS, `sources[${i}]`, targetId);
    const type = assertNonEmptyString(raw.type, `sources[${i}].type`, targetId);
    if (!VALID_SOURCE_TYPES.has(type)) {
      throw new RuleDataError('invalid-contract', `字段 sources[${i}].type 非法：${type}`, {
        targetId
      });
    }
    let url: string | null;
    if (type === 'LX') {
      if (raw.url !== null) {
        throw new RuleDataError('invalid-contract', `LX 来源 sources[${i}].url 必须为 null`, {
          targetId
        });
      }
      url = null;
    } else {
      url = assertNonEmptyString(raw.url, `sources[${i}].url`, targetId);
      if (!url.startsWith('https://')) {
        throw new RuleDataError('invalid-contract', `外部来源 sources[${i}].url 必须为 https://`, {
          targetId
        });
      }
    }
    const appliesToVersion =
      raw.appliesToVersion === null
        ? null
        : assertNonEmptyString(raw.appliesToVersion, `sources[${i}].appliesToVersion`, targetId);
    list.push({
      key: assertNonEmptyString(raw.key, `sources[${i}].key`, targetId),
      type,
      name: assertNonEmptyString(raw.name, `sources[${i}].name`, targetId),
      url,
      section: assertNonEmptyString(raw.section, `sources[${i}].section`, targetId),
      appliesToVersion,
      verifiedAt: assertNonEmptyString(raw.verifiedAt, `sources[${i}].verifiedAt`, targetId),
      basis: assertNonEmptyString(raw.basis, `sources[${i}].basis`, targetId),
      boundary: assertNonEmptyString(raw.boundary, `sources[${i}].boundary`, targetId)
    });
  }
  return list;
}

/**
 * FE-API-001：分层验证规则详情 JSON 契约：
 * 1. schemas/rule-detail.schema.json 全部 19 项必填字段、Unicode 码点 minLength 与 additionalProperties: false；
 * 2. 凌霄版额外业务约束（trim 后非空白码点下限及返回规则 ID 与请求 ID 严格一致）。
 */
export function parseRuleDetailDocument(
  payload: unknown,
  expectedRuleId: string
): RuleDetailDocument {
  if (!isRecord(payload)) {
    throw new RuleDataError(
      'invalid-contract',
      `规则 ${expectedRuleId} 详情响应根节点必须为 JSON 对象`,
      { targetId: expectedRuleId }
    );
  }
  assertAllowedKeys(payload, ALLOWED_DETAIL_ROOT_KEYS, 'detail', expectedRuleId);

  const id = assertNonEmptyString(payload.id, 'id', expectedRuleId);
  const idMatch = id.match(RULE_ID_RE);
  if (!idMatch) {
    throw new RuleDataError('invalid-contract', `详情返回了格式非法的规则 ID：${id}`, {
      targetId: expectedRuleId
    });
  }
  if (id !== expectedRuleId) {
    throw new RuleDataError(
      'invalid-contract',
      `响应数据与请求目标不匹配：请求 ${expectedRuleId}，但返回了 ${id}`,
      { targetId: expectedRuleId }
    );
  }

  const generatedBy = assertNonEmptyString(payload.generatedBy, 'generatedBy', expectedRuleId);
  if (generatedBy !== EXPECTED_GENERATED_BY) {
    throw new RuleDataError(
      'invalid-contract',
      `字段 generatedBy 必须为 ${EXPECTED_GENERATED_BY}，收到 ${generatedBy}`,
      { targetId: expectedRuleId }
    );
  }

  const chapter = assertPatternString(
    payload.chapter,
    CHAPTER_CODE_RE,
    'chapter',
    '两位章节编号',
    expectedRuleId
  );
  const domain = assertPatternString(
    payload.domain,
    DOMAIN_CODE_RE,
    'domain',
    '受控领域代码',
    expectedRuleId
  );
  if (domain !== idMatch[1]) {
    throw new RuleDataError(
      'invalid-contract',
      `字段 domain（${domain}）与规则 ID 领域段（${idMatch[1]}）不一致`,
      { targetId: expectedRuleId }
    );
  }

  const relatedRules = assertStringArray(payload.relatedRules, 'relatedRules', {
    targetId: expectedRuleId
  });
  for (let i = 0; i < relatedRules.length; i += 1) {
    const rel = relatedRules[i];
    if (rel === undefined || !RULE_ID_RE.test(rel)) {
      throw new RuleDataError(
        'invalid-contract',
        `字段 relatedRules[${i}] 包含非法规则 ID：${String(rel)}`,
        { targetId: expectedRuleId }
      );
    }
  }

  return {
    generatedBy,
    handbookVersion: assertPatternString(
      payload.handbookVersion,
      SEMVER_RE,
      'handbookVersion',
      '语义版本号',
      expectedRuleId
    ),
    id,
    titleZh: assertStringWithMinLength(
      payload.titleZh,
      CONTRACT_MIN_LENGTHS.titleZh,
      'titleZh',
      expectedRuleId
    ),
    titleEn: assertStringWithMinLength(
      payload.titleEn,
      CONTRACT_MIN_LENGTHS.titleEn,
      'titleEn',
      expectedRuleId
    ),
    summaryEn: assertStringWithMinLength(
      payload.summaryEn,
      CONTRACT_MIN_LENGTHS.summaryEn,
      'summaryEn',
      expectedRuleId
    ),
    level: assertRuleLevel(payload.level, 'level', expectedRuleId),
    chapter,
    chapterTitleZh: assertStringWithMinLength(
      payload.chapterTitleZh,
      CONTRACT_MIN_LENGTHS.chapterTitleZh,
      'chapterTitleZh',
      expectedRuleId
    ),
    domain,
    domainNameZh: assertStringWithMinLength(
      payload.domainNameZh,
      CONTRACT_MIN_LENGTHS.domainNameZh,
      'domainNameZh',
      expectedRuleId
    ),
    status: assertRuleStatus(payload.status, 'status', expectedRuleId),
    introducedIn: assertPatternString(
      payload.introducedIn,
      SEMVER_RE,
      'introducedIn',
      '语义版本号',
      expectedRuleId
    ),
    scope: parseScope(payload.scope, expectedRuleId),
    sections: parseSections(payload.sections, expectedRuleId),
    exceptions: parseExceptions(payload.exceptions, expectedRuleId),
    verification: parseVerification(payload.verification, expectedRuleId),
    sources: parseSources(payload.sources, expectedRuleId),
    relatedRules
  };
}
