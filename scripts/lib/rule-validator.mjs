import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import {
  REQUIRED_BODY_SECTIONS,
  hasNonEmptyCodeBlock,
  loadHandbook,
  parseRuleBody,
  readJsonFile
} from './handbook-loader.mjs';

const RULE_ID_RE = /^FE-([A-Z][A-Z0-9]{1,11})-([0-9]{3})$/;
const ENGLISH_HEADINGS = [
  'Requirements',
  'Rationale and typical failure consequences',
  'Positive example',
  'Negative example',
  'Exceptions and non-applicability',
  'Verification and coverage boundaries'
];

export const CONTRACT_MIN_LENGTHS = {
  titleZh: 4,
  titleEn: 4,
  summaryEn: 12,
  chapterTitleZh: 2,
  domainNameZh: 2,
  section: 10
};

/**
 * 与 Ajv 8.20.0 默认 ucs2length、JSON Schema Draft-07 minLength 以及
 * examples/rule-explorer/src/contracts.ts 完全一致的 Unicode 码点计数实现：
 * - 合法 UTF-16 代理对计为 1 个码点，不按 UTF-16 码元也不按字素簇合并；
 * - 不执行 Unicode 归一化或改写原始文本。
 */
export function countUnicodeCodePoints(value) {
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

/**
 * 分层检查字符串长度（与 Explorer 运行时完全对齐）：
 * 1. Schema 层：原字符串 Unicode 码点数 >= minLength；
 * 2. 凌霄版额外业务层：禁止纯空白，且 trim() 后非空白 Unicode 码点数 >= minLength。
 */
export function checkContractStringLength(value, minLength) {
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

const TOOL_EXPECTED_CONFIG = new Map([
  ['ESLint', 'eslint.config.mjs'],
  ['typescript-eslint', 'eslint.config.mjs'],
  ['eslint-plugin-react-hooks', 'eslint.config.mjs'],
  ['eslint-plugin-vue', 'eslint.config.mjs'],
  ['angular-eslint', 'examples/angular/eslint.config.mjs'],
  ['eslint-plugin-svelte', 'examples/svelte-kit/eslint.config.mjs'],
  ['Stylelint', 'stylelint.config.mjs']
]);

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function createValidators(schemaDir) {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);

  const ruleSchema = readJsonFile(path.join(schemaDir, 'rule.schema.json'));
  const sourcesSchema = readJsonFile(path.join(schemaDir, 'sources.schema.json'));

  const controlledEnums = {
    hosts: new Set(ruleSchema.properties.scope.properties.hosts.items.enum),
    phases: new Set(ruleSchema.properties.scope.properties.phases.items.enum),
    languages: new Set(ruleSchema.properties.scope.properties.languages.items.enum),
    methods: new Set(ruleSchema.properties.verification.properties.methods.items.enum),
    coverages: new Set(ruleSchema.properties.verification.properties.coverage.enum),
    checkerTools: new Set(
      ruleSchema.properties.verification.properties.checkers.items.properties.tool.enum
    ),
    targetScopes: new Set(
      ruleSchema.properties.verification.properties.checkers.items.properties.targetScopes.items
        .enum
    ),
    sourceTypes: new Set(sourcesSchema.properties.sources.items.properties.type.enum)
  };

  return {
    chapters: ajv.compile(readJsonFile(path.join(schemaDir, 'chapters.schema.json'))),
    sources: ajv.compile(sourcesSchema),
    rule: ajv.compile(ruleSchema),
    ruleIndex: ajv.compile(readJsonFile(path.join(schemaDir, 'rule-index.schema.json'))),
    ruleDetail: ajv.compile(readJsonFile(path.join(schemaDir, 'rule-detail.schema.json'))),
    controlledEnums
  };
}

function formatAjvErrors(ajvErrors) {
  if (!ajvErrors || ajvErrors.length === 0) return [];
  return ajvErrors.map((err) => ({
    field: err.instancePath || '/',
    message: `${err.instancePath || '/'} ${err.message}`
  }));
}

/**
 * 校验指定工作目录中的 handbook/ 唯一事实源。
 * 对所有不受信任的注册表与规则 Frontmatter 均做类型安全访问，避免非法输入以 TypeError 崩溃代替结构化诊断。
 */
export function validateHandbook(
  rootDir,
  { schemaDir = path.join(rootDir, 'schemas'), checkFileRefs = true } = {}
) {
  const errors = [];
  const pushError = (file, ruleId, message, field = '/') => {
    errors.push({ file, ruleId: ruleId ?? null, field, message });
  };

  /**
   * 校验源字符串满足凌霄版额外非空白 Unicode 码点长度约束（禁止生成运行时无法加载的产物）。
   */
  const checkSourceBusinessLength = (file, ruleId, value, minLength, fieldPath) => {
    if (typeof value !== 'string') return;
    const res = checkContractStringLength(value, minLength);
    if (!res.ok) {
      if (res.reason === 'blank-only') {
        pushError(
          file,
          ruleId,
          `Business non-whitespace length error on "${fieldPath}": value must not be whitespace-only (raw code points: ${res.rawCodePoints})`,
          fieldPath
        );
      } else if (res.reason === 'trimmed-min-length') {
        pushError(
          file,
          ruleId,
          `Business non-whitespace length error on "${fieldPath}": trimmed Unicode code points (${res.trimmedCodePoints}) is fewer than minimum ${minLength} (raw code points: ${res.rawCodePoints})`,
          fieldPath
        );
      }
      // schema-min-length 已由 Ajv Schema 校验直接报告（sections.* 则在下方专门报告）
    }
  };

  let validators;
  try {
    validators = createValidators(schemaDir);
  } catch (error) {
    pushError(
      'schemas',
      null,
      `Failed to load JSON schemas: ${error instanceof Error ? error.message : String(error)}`,
      '/schemas'
    );
    return { valid: false, errors, data: null };
  }

  let loaded;
  try {
    loaded = loadHandbook(rootDir);
  } catch (error) {
    pushError('handbook', null, error instanceof Error ? error.message : String(error), '/');
    return { valid: false, errors, data: null };
  }

  for (const pe of loaded.parseErrors) {
    errors.push({
      file: pe.file,
      ruleId: pe.ruleId ?? null,
      field: pe.field ?? '/',
      message: pe.message
    });
  }

  const { chaptersRegistry, sourcesRegistry, parsedRules, englishBodies, englishPaths } = loaded;

  // 1. Schema 校验 chapters.json
  if (!validators.chapters(chaptersRegistry)) {
    for (const item of formatAjvErrors(validators.chapters.errors)) {
      pushError('handbook/chapters.json', null, `Schema error: ${item.message}`, item.field);
    }
  }

  // 2. Schema 校验 sources.json
  if (!validators.sources(sourcesRegistry)) {
    for (const item of formatAjvErrors(validators.sources.errors)) {
      pushError('handbook/sources.json', null, `Schema error: ${item.message}`, item.field);
    }
  }

  const chaptersList =
    isPlainObject(chaptersRegistry) && Array.isArray(chaptersRegistry.chapters)
      ? chaptersRegistry.chapters
      : [];
  const domainsList =
    isPlainObject(chaptersRegistry) && Array.isArray(chaptersRegistry.domains)
      ? chaptersRegistry.domains
      : [];
  const retiredList =
    isPlainObject(chaptersRegistry) && Array.isArray(chaptersRegistry.retiredIds)
      ? chaptersRegistry.retiredIds
      : [];
  const sourcesList =
    isPlainObject(sourcesRegistry) && Array.isArray(sourcesRegistry.sources)
      ? sourcesRegistry.sources
      : [];

  const chapterMap = new Map();
  const chapterSlugs = new Set();
  chaptersList.forEach((ch, idx) => {
    if (!isPlainObject(ch)) return;
    checkSourceBusinessLength(
      'handbook/chapters.json',
      null,
      ch.titleZh,
      CONTRACT_MIN_LENGTHS.chapterTitleZh,
      `/chapters/${idx}/titleZh`
    );
    checkSourceBusinessLength(
      'handbook/chapters.json',
      null,
      ch.titleEn,
      2,
      `/chapters/${idx}/titleEn`
    );
    checkSourceBusinessLength(
      'handbook/chapters.json',
      null,
      ch.plannedPhase,
      2,
      `/chapters/${idx}/plannedPhase`
    );
    checkSourceBusinessLength(
      'handbook/chapters.json',
      null,
      ch.summaryZh,
      4,
      `/chapters/${idx}/summaryZh`
    );
    checkSourceBusinessLength(
      'handbook/chapters.json',
      null,
      ch.summaryEn,
      4,
      `/chapters/${idx}/summaryEn`
    );
    if (typeof ch.code === 'string') {
      if (chapterMap.has(ch.code)) {
        pushError(
          'handbook/chapters.json',
          null,
          `Duplicate chapter code "${ch.code}"`,
          `/chapters/${idx}/code`
        );
      } else {
        chapterMap.set(ch.code, ch);
      }
    }
    if (typeof ch.slug === 'string') {
      if (chapterSlugs.has(ch.slug)) {
        pushError(
          'handbook/chapters.json',
          null,
          `Duplicate chapter slug "${ch.slug}"`,
          `/chapters/${idx}/slug`
        );
      } else {
        chapterSlugs.add(ch.slug);
      }
    }
  });

  // 确认 01..20 二十章连续存在
  for (let i = 1; i <= 20; i += 1) {
    const code = String(i).padStart(2, '0');
    if (!chapterMap.has(code)) {
      pushError(
        'handbook/chapters.json',
        null,
        `Missing required chapter code "${code}"`,
        '/chapters'
      );
    }
  }

  const domainMap = new Map();
  domainsList.forEach((dom, idx) => {
    if (!isPlainObject(dom) || typeof dom.code !== 'string') return;
    checkSourceBusinessLength(
      'handbook/chapters.json',
      null,
      dom.nameZh,
      CONTRACT_MIN_LENGTHS.domainNameZh,
      `/domains/${idx}/nameZh`
    );
    checkSourceBusinessLength(
      'handbook/chapters.json',
      null,
      dom.nameEn,
      2,
      `/domains/${idx}/nameEn`
    );
    if (domainMap.has(dom.code)) {
      pushError(
        'handbook/chapters.json',
        null,
        `Duplicate domain code "${dom.code}"`,
        `/domains/${idx}/code`
      );
    } else {
      domainMap.set(dom.code, dom);
    }
    if (typeof dom.defaultChapter === 'string' && !chapterMap.has(dom.defaultChapter)) {
      pushError(
        'handbook/chapters.json',
        null,
        `Domain "${dom.code}" points to unknown defaultChapter "${dom.defaultChapter}"`,
        `/domains/${idx}/defaultChapter`
      );
    }
    if (Array.isArray(dom.allowedChapters)) {
      dom.allowedChapters.forEach((chCode, cIdx) => {
        if (typeof chCode !== 'string' || !chapterMap.has(chCode)) {
          pushError(
            'handbook/chapters.json',
            null,
            `Domain "${dom.code}" allowedChapters[${cIdx}] points to unknown chapter "${String(chCode)}"`,
            `/domains/${idx}/allowedChapters/${cIdx}`
          );
        }
      });
    }
  });

  const retiredSet = new Set(retiredList.filter((id) => typeof id === 'string'));

  const sourceMap = new Map();
  sourcesList.forEach((src, idx) => {
    if (!isPlainObject(src)) return;
    checkSourceBusinessLength('handbook/sources.json', null, src.key, 1, `/sources/${idx}/key`);
    checkSourceBusinessLength('handbook/sources.json', null, src.name, 1, `/sources/${idx}/name`);
    checkSourceBusinessLength(
      'handbook/sources.json',
      null,
      src.section,
      1,
      `/sources/${idx}/section`
    );
    checkSourceBusinessLength(
      'handbook/sources.json',
      null,
      src.verifiedAt,
      1,
      `/sources/${idx}/verifiedAt`
    );
    checkSourceBusinessLength(
      'handbook/sources.json',
      null,
      src.adoptionNotes,
      1,
      `/sources/${idx}/adoptionNotes`
    );
    if (typeof src.appliesToVersion === 'string') {
      checkSourceBusinessLength(
        'handbook/sources.json',
        null,
        src.appliesToVersion,
        1,
        `/sources/${idx}/appliesToVersion`
      );
    }
    const key = typeof src.key === 'string' ? src.key : null;
    if (key) {
      if (sourceMap.has(key)) {
        pushError(
          'handbook/sources.json',
          null,
          `Duplicate source key "${key}"`,
          `/sources/${idx}/key`
        );
      } else {
        sourceMap.set(key, src);
      }
    }
    if (src.type !== 'LX') {
      if (typeof src.url !== 'string' || !src.url.startsWith('https://')) {
        pushError(
          'handbook/sources.json',
          null,
          `Non-LX source "${key ?? idx}" must provide a valid https:// URL`,
          `/sources/${idx}/url`
        );
      } else {
        try {
          new URL(src.url);
        } catch {
          pushError(
            'handbook/sources.json',
            null,
            `Source "${key ?? idx}" has malformed URL "${src.url}"`,
            `/sources/${idx}/url`
          );
        }
      }
    } else if (src.url !== null) {
      pushError(
        'handbook/sources.json',
        null,
        `LX internal policy source "${key ?? idx}" must use url: null`,
        `/sources/${idx}/url`
      );
    }
  });

  if (parsedRules.length === 0) {
    pushError('handbook/rules', null, 'No rule files found under handbook/rules', '/rules');
  }

  const ruleById = new Map();
  const chapterRuleCounts = new Map();
  const referencedSourceKeys = new Set();

  for (const parsed of parsedRules) {
    const meta = isPlainObject(parsed.metadata) ? parsed.metadata : {};
    const ruleId = typeof meta.id === 'string' ? meta.id : null;

    if (!validators.rule(meta)) {
      for (const item of formatAjvErrors(validators.rule.errors)) {
        pushError(parsed.relPath, ruleId, `Frontmatter schema error: ${item.message}`, item.field);
      }
    }

    // 源文档非空白 Unicode 码点业务长度校验（与 Explorer 运行时及生成器双向对齐）
    checkSourceBusinessLength(
      parsed.relPath,
      ruleId,
      meta.titleZh,
      CONTRACT_MIN_LENGTHS.titleZh,
      '/titleZh'
    );
    checkSourceBusinessLength(
      parsed.relPath,
      ruleId,
      meta.titleEn,
      CONTRACT_MIN_LENGTHS.titleEn,
      '/titleEn'
    );
    checkSourceBusinessLength(
      parsed.relPath,
      ruleId,
      meta.summaryEn,
      CONTRACT_MIN_LENGTHS.summaryEn,
      '/summaryEn'
    );
    if (isPlainObject(meta.scope)) {
      if (typeof meta.scope.languageVersion === 'string') {
        checkSourceBusinessLength(
          parsed.relPath,
          ruleId,
          meta.scope.languageVersion,
          1,
          '/scope/languageVersion'
        );
      }
      if (typeof meta.scope.browserBaseline === 'string') {
        checkSourceBusinessLength(
          parsed.relPath,
          ruleId,
          meta.scope.browserBaseline,
          1,
          '/scope/browserBaseline'
        );
      }
      if (Array.isArray(meta.scope.scenarios)) {
        meta.scope.scenarios.forEach((sc, sIdx) => {
          checkSourceBusinessLength(parsed.relPath, ruleId, sc, 1, `/scope/scenarios/${sIdx}`);
        });
      }
      for (const fwKey of ['frameworks', 'metaFrameworks']) {
        if (Array.isArray(meta.scope[fwKey])) {
          meta.scope[fwKey].forEach((fw, fIdx) => {
            if (!isPlainObject(fw)) return;
            checkSourceBusinessLength(
              parsed.relPath,
              ruleId,
              fw.name,
              1,
              `/scope/${fwKey}/${fIdx}/name`
            );
            if (typeof fw.version === 'string') {
              checkSourceBusinessLength(
                parsed.relPath,
                ruleId,
                fw.version,
                1,
                `/scope/${fwKey}/${fIdx}/version`
              );
            }
          });
        }
      }
    }
    if (Array.isArray(meta.sources)) {
      meta.sources.forEach((srcRef, sIdx) => {
        if (!isPlainObject(srcRef)) return;
        checkSourceBusinessLength(
          parsed.relPath,
          ruleId,
          srcRef.basis,
          1,
          `/sources/${sIdx}/basis`
        );
        checkSourceBusinessLength(
          parsed.relPath,
          ruleId,
          srcRef.boundary,
          1,
          `/sources/${sIdx}/boundary`
        );
      });
    }
    if (isPlainObject(meta.exceptions)) {
      checkSourceBusinessLength(
        parsed.relPath,
        ruleId,
        meta.exceptions.summary,
        1,
        '/exceptions/summary'
      );
      checkSourceBusinessLength(
        parsed.relPath,
        ruleId,
        meta.exceptions.approvalAndVerification,
        1,
        '/exceptions/approvalAndVerification'
      );
      if (Array.isArray(meta.exceptions.conditions)) {
        meta.exceptions.conditions.forEach((cond, cIdx) => {
          checkSourceBusinessLength(
            parsed.relPath,
            ruleId,
            cond,
            1,
            `/exceptions/conditions/${cIdx}`
          );
        });
      }
    }
    if (isPlainObject(meta.verification)) {
      checkSourceBusinessLength(
        parsed.relPath,
        ruleId,
        meta.verification.coverageSummary,
        1,
        '/verification/coverageSummary'
      );
      if (Array.isArray(meta.verification.fixtures)) {
        meta.verification.fixtures.forEach((fixtureRef, fIdx) => {
          checkSourceBusinessLength(
            parsed.relPath,
            ruleId,
            fixtureRef,
            1,
            `/verification/fixtures/${fIdx}`
          );
        });
      }
      if (Array.isArray(meta.verification.tests)) {
        meta.verification.tests.forEach((testRef, tIdx) => {
          checkSourceBusinessLength(
            parsed.relPath,
            ruleId,
            testRef,
            1,
            `/verification/tests/${tIdx}`
          );
        });
      }
      if (Array.isArray(meta.verification.manualReviewPoints)) {
        meta.verification.manualReviewPoints.forEach((pt, pIdx) => {
          checkSourceBusinessLength(
            parsed.relPath,
            ruleId,
            pt,
            1,
            `/verification/manualReviewPoints/${pIdx}`
          );
        });
      }
      if (Array.isArray(meta.verification.checkers)) {
        meta.verification.checkers.forEach((chk, cIdx) => {
          if (!isPlainObject(chk)) return;
          checkSourceBusinessLength(
            parsed.relPath,
            ruleId,
            chk.ruleKey,
            1,
            `/verification/checkers/${cIdx}/ruleKey`
          );
          checkSourceBusinessLength(
            parsed.relPath,
            ruleId,
            chk.configRef,
            1,
            `/verification/checkers/${cIdx}/configRef`
          );
          if (typeof chk.optionsSummary === 'string') {
            checkSourceBusinessLength(
              parsed.relPath,
              ruleId,
              chk.optionsSummary,
              1,
              `/verification/checkers/${cIdx}/optionsSummary`
            );
          }
          if (Array.isArray(chk.targetPaths)) {
            chk.targetPaths.forEach((targetPath, tIdx) => {
              checkSourceBusinessLength(
                parsed.relPath,
                ruleId,
                targetPath,
                1,
                `/verification/checkers/${cIdx}/targetPaths/${tIdx}`
              );
            });
          }
        });
      }
    }
    if (isPlainObject(meta.keywords)) {
      for (const kwLang of ['zh', 'en']) {
        if (Array.isArray(meta.keywords[kwLang])) {
          meta.keywords[kwLang].forEach((kw, kIdx) => {
            checkSourceBusinessLength(parsed.relPath, ruleId, kw, 1, `/keywords/${kwLang}/${kIdx}`);
          });
        }
      }
    }

    if (ruleId) {
      if (ruleById.has(ruleId)) {
        pushError(
          parsed.relPath,
          ruleId,
          `Duplicate rule ID "${ruleId}" (already defined in ${ruleById.get(ruleId).relPath})`,
          '/id'
        );
      } else {
        ruleById.set(ruleId, parsed);
      }

      if (retiredSet.has(ruleId)) {
        pushError(
          parsed.relPath,
          ruleId,
          `Rule ID "${ruleId}" is in retiredIds and must never be reused`,
          '/id'
        );
      }

      const idMatch = ruleId.match(RULE_ID_RE);
      if (!idMatch) {
        pushError(
          parsed.relPath,
          ruleId,
          `Rule ID "${ruleId}" does not match ^FE-[A-Z][A-Z0-9]{1,11}-[0-9]{3}$`,
          '/id'
        );
      } else {
        const [, idDomain, numPart] = idMatch;
        if (Number(numPart) < 1) {
          pushError(
            parsed.relPath,
            ruleId,
            `Rule ID sequence number must start at 001, got "${numPart}"`,
            '/id'
          );
        }
        if (typeof meta.domain === 'string' && meta.domain !== idDomain) {
          pushError(
            parsed.relPath,
            ruleId,
            `Rule ID domain segment "${idDomain}" does not match frontmatter domain "${meta.domain}"`,
            '/domain'
          );
        }
        const expectedRel = `handbook/rules/${idDomain.toLowerCase()}/${ruleId}.md`;
        if (parsed.relPath !== expectedRel) {
          pushError(
            parsed.relPath,
            ruleId,
            `Rule file path must be "${expectedRel}", found "${parsed.relPath}"`,
            '/id'
          );
        }
      }
    }

    // 受控领域注册表校验
    let registeredDomain = null;
    if (typeof meta.domain === 'string') {
      const dom = domainMap.get(meta.domain);
      if (!dom) {
        pushError(
          parsed.relPath,
          ruleId,
          `Unregistered domain "${meta.domain}" (must be declared in handbook/chapters.json)`,
          '/domain'
        );
      } else {
        registeredDomain = dom;
        if (meta.status === 'active' && dom.status !== 'active') {
          pushError(
            parsed.relPath,
            ruleId,
            `Active rule uses domain "${meta.domain}" whose status is "${dom.status}"`,
            '/domain'
          );
        }
      }
    }

    // 章节映射及领域归属一致性校验（R6）
    if (typeof meta.chapter === 'string') {
      const ch = chapterMap.get(meta.chapter);
      if (!ch) {
        pushError(parsed.relPath, ruleId, `Unknown chapter code "${meta.chapter}"`, '/chapter');
      } else {
        chapterRuleCounts.set(meta.chapter, (chapterRuleCounts.get(meta.chapter) ?? 0) + 1);
        if (registeredDomain) {
          const allowedChapters = new Set(
            [
              typeof registeredDomain.defaultChapter === 'string'
                ? registeredDomain.defaultChapter
                : null,
              ...(Array.isArray(registeredDomain.allowedChapters)
                ? registeredDomain.allowedChapters.filter((c) => typeof c === 'string')
                : [])
            ].filter(Boolean)
          );
          if (!allowedChapters.has(meta.chapter)) {
            pushError(
              parsed.relPath,
              ruleId,
              `Chapter "${meta.chapter}" is not allowed for domain "${registeredDomain.code}" (expected defaultChapter "${registeredDomain.defaultChapter}"${
                Array.isArray(registeredDomain.allowedChapters) &&
                registeredDomain.allowedChapters.length > 0
                  ? ` or allowedChapters [${registeredDomain.allowedChapters.join(', ')}]`
                  : ''
              })`,
              '/chapter'
            );
          }
        }
      }
    }

    // 来源引用校验（类型安全访问）
    if (Array.isArray(meta.sources)) {
      const seenKeys = new Set();
      meta.sources.forEach((ref, idx) => {
        if (!isPlainObject(ref) || typeof ref.key !== 'string') return;
        if (!sourceMap.has(ref.key)) {
          pushError(
            parsed.relPath,
            ruleId,
            `Unknown source key "${ref.key}" not found in handbook/sources.json`,
            `/sources/${idx}/key`
          );
        } else {
          referencedSourceKeys.add(ref.key);
        }
        if (seenKeys.has(ref.key)) {
          pushError(
            parsed.relPath,
            ruleId,
            `Duplicate source reference "${ref.key}" in rule`,
            `/sources/${idx}/key`
          );
        }
        seenKeys.add(ref.key);
      });
    }

    // 作用域校验（安全访问 frameworks / metaFrameworks）
    if (isPlainObject(meta.scope)) {
      const checkFrameworkList = (list, label) => {
        if (!Array.isArray(list)) return;
        const names = new Set();
        list.forEach((item, idx) => {
          if (!isPlainObject(item) || typeof item.name !== 'string') return;
          const norm = item.name.trim().toLowerCase();
          if (norm.length === 0) return;
          if (names.has(norm)) {
            pushError(
              parsed.relPath,
              ruleId,
              `Duplicate ${label} entry "${item.name}" in scope`,
              `/scope/${label}/${idx}/name`
            );
          }
          names.add(norm);
        });
      };
      checkFrameworkList(meta.scope.frameworks, 'frameworks');
      checkFrameworkList(meta.scope.metaFrameworks, 'metaFrameworks');
    }

    // 例外关系一致性校验（安全访问 summary 与 conditions，杜绝 TypeError）
    if (isPlainObject(meta.exceptions)) {
      const summary = typeof meta.exceptions.summary === 'string' ? meta.exceptions.summary : null;
      const conditions = Array.isArray(meta.exceptions.conditions)
        ? meta.exceptions.conditions
        : null;

      if (
        meta.exceptions.allowed === false &&
        summary !== null &&
        /(?:允许业务豁免|可申请豁免|允许例外)/.test(summary) &&
        !/(?:不允许|不设)/.test(summary)
      ) {
        pushError(
          parsed.relPath,
          ruleId,
          'Contradictory exceptions declaration: allowed is false but summary claims exceptions are allowed',
          '/exceptions/summary'
        );
      }
      if (meta.exceptions.allowed === true && conditions !== null && conditions.length === 0) {
        pushError(
          parsed.relPath,
          ruleId,
          'Exceptions allowed=true requires explicit conditions',
          '/exceptions/conditions'
        );
      }
    }

    // 检查方式、覆盖度与规则映射一致性校验（R1 + R6 安全访问）
    if (isPlainObject(meta.verification)) {
      const methods = Array.isArray(meta.verification.methods) ? meta.verification.methods : [];
      const checkers = Array.isArray(meta.verification.checkers) ? meta.verification.checkers : [];
      const fixtures = Array.isArray(meta.verification.fixtures) ? meta.verification.fixtures : [];
      const tests = Array.isArray(meta.verification.tests) ? meta.verification.tests : [];
      const manualPoints = Array.isArray(meta.verification.manualReviewPoints)
        ? meta.verification.manualReviewPoints
        : [];

      if (methods.includes('static') && checkers.length === 0) {
        pushError(
          parsed.relPath,
          ruleId,
          'Verification method "static" requires at least one explicit checker mapping',
          '/verification/checkers'
        );
      }
      if (methods.includes('static') && fixtures.length === 0) {
        pushError(
          parsed.relPath,
          ruleId,
          'Verification method "static" requires paired verification fixtures',
          '/verification/fixtures'
        );
      }
      if (meta.verification.coverage === 'manual-only') {
        if (!methods.includes('manual') || methods.length !== 1) {
          pushError(
            parsed.relPath,
            ruleId,
            'Verification coverage "manual-only" must declare methods: ["manual"]',
            '/verification/methods'
          );
        }
        if (checkers.length > 0) {
          pushError(
            parsed.relPath,
            ruleId,
            'Verification coverage "manual-only" must not claim automated checkers',
            '/verification/checkers'
          );
        }
      }
      if (
        (meta.verification.coverage !== 'full-for-scoped-condition' ||
          methods.includes('manual')) &&
        manualPoints.length === 0
      ) {
        pushError(
          parsed.relPath,
          ruleId,
          'Rules requiring manual review or partial coverage must list manualReviewPoints',
          '/verification/manualReviewPoints'
        );
      }

      checkers.forEach((checker, idx) => {
        if (!isPlainObject(checker)) return;
        const tool = typeof checker.tool === 'string' ? checker.tool : null;
        const configRef = typeof checker.configRef === 'string' ? checker.configRef : null;

        if (tool && TOOL_EXPECTED_CONFIG.has(tool) && configRef && configRef.trim().length > 0) {
          const expectedCfg = TOOL_EXPECTED_CONFIG.get(tool);
          if (configRef !== expectedCfg) {
            pushError(
              parsed.relPath,
              ruleId,
              `Checker tool "${tool}" must reference "${expectedCfg}", got "${configRef}"`,
              `/verification/checkers/${idx}/configRef`
            );
          }
        }

        if (checkFileRefs && configRef && configRef.trim().length > 0) {
          const absCfg = path.resolve(rootDir, configRef);
          if (!fs.existsSync(absCfg)) {
            pushError(
              parsed.relPath,
              ruleId,
              `Checker configRef file not found: ${configRef}`,
              `/verification/checkers/${idx}/configRef`
            );
          }
        }

        if (checkFileRefs && Array.isArray(checker.targetPaths)) {
          checker.targetPaths.forEach((targetPath, tIdx) => {
            if (typeof targetPath !== 'string' || targetPath.trim().length === 0) return;
            const absTarget = path.resolve(rootDir, targetPath);
            if (!fs.existsSync(absTarget)) {
              pushError(
                parsed.relPath,
                ruleId,
                `Checker targetPath not found: ${targetPath}`,
                `/verification/checkers/${idx}/targetPaths/${tIdx}`
              );
            }
          });
        }
        if (
          Array.isArray(checker.targetPaths) &&
          checker.targetPaths.length > 0 &&
          (!Array.isArray(checker.targetScopes) || checker.targetScopes.length === 0)
        ) {
          pushError(
            parsed.relPath,
            ruleId,
            `Checker (${checker.tool}:${checker.ruleKey}) declaring targetPaths must also declare non-empty targetScopes`,
            `/verification/checkers/${idx}/targetScopes`
          );
        }
      });

      if (checkFileRefs) {
        fixtures.forEach((fixtureRef, idx) => {
          if (typeof fixtureRef !== 'string' || fixtureRef.trim().length === 0) return;
          const absFixture = path.resolve(rootDir, fixtureRef);
          if (!fs.existsSync(absFixture)) {
            pushError(
              parsed.relPath,
              ruleId,
              `Verification fixture path not found: ${fixtureRef}`,
              `/verification/fixtures/${idx}`
            );
          }
        });
        tests.forEach((testRef, idx) => {
          if (typeof testRef !== 'string' || testRef.trim().length === 0) return;
          const absTest = path.resolve(rootDir, testRef);
          if (!fs.existsSync(absTest)) {
            pushError(
              parsed.relPath,
              ruleId,
              `Verification test path not found: ${testRef}`,
              `/verification/tests/${idx}`
            );
          }
        });
      }
    }

    // 正文受控 Markdown 结构诊断（R2：禁止前置游离文本、未登记 H2、重复 H2、正文 H1 及未闭合围栏）
    for (const diag of parsed.bodyDiagnostics ?? []) {
      pushError(parsed.relPath, ruleId, diag.message, diag.field ?? '/body');
    }

    // 正文必填章节及正反例代码块校验（按 Unicode 码点数计数，不按 UTF-16 码元）
    for (const spec of REQUIRED_BODY_SECTIONS) {
      const text = parsed.sections?.[spec.key];
      if (typeof text !== 'string') {
        pushError(
          parsed.relPath,
          ruleId,
          `Missing required body section "## ${spec.heading}"`,
          `/sections/${spec.key}`
        );
        continue;
      }
      const lenCheck = checkContractStringLength(text, CONTRACT_MIN_LENGTHS.section);
      if (!lenCheck.ok) {
        pushError(
          parsed.relPath,
          ruleId,
          `Body section "## ${spec.heading}" length invalid (${lenCheck.reason}): raw code points=${lenCheck.rawCodePoints}, trimmed code points=${lenCheck.trimmedCodePoints}, minimum=${CONTRACT_MIN_LENGTHS.section}`,
          `/sections/${spec.key}`
        );
      }
    }

    const expectedOrder = REQUIRED_BODY_SECTIONS.map((s) => s.heading);
    const actualKnownOrder = (parsed.headingOrder ?? []).filter((h) => expectedOrder.includes(h));
    if (actualKnownOrder.join('|') !== expectedOrder.join('|')) {
      pushError(
        parsed.relPath,
        ruleId,
        `Body H2 sections must follow canonical order: ${expectedOrder.join(' -> ')}`,
        '/body'
      );
    }

    if (!hasNonEmptyCodeBlock(parsed.sections?.compliantExamples ?? '')) {
      pushError(
        parsed.relPath,
        ruleId,
        'Section "## 正例" must include at least one non-empty closed code example block',
        '/sections/compliantExamples'
      );
    }
    if (!hasNonEmptyCodeBlock(parsed.sections?.nonCompliantExamples ?? '')) {
      pushError(
        parsed.relPath,
        ruleId,
        'Section "## 反例" must include at least one non-empty closed code example block',
        '/sections/nonCompliantExamples'
      );
    }
  }

  // 关联规则与替代规则交叉引用校验
  for (const parsed of parsedRules) {
    const meta = isPlainObject(parsed.metadata) ? parsed.metadata : {};
    const ruleId = typeof meta.id === 'string' ? meta.id : null;
    if (Array.isArray(meta.relatedRules)) {
      meta.relatedRules.forEach((relId, idx) => {
        if (typeof relId !== 'string') return;
        if (relId === ruleId) {
          pushError(
            parsed.relPath,
            ruleId,
            `Rule "${ruleId}" must not reference itself in relatedRules`,
            `/relatedRules/${idx}`
          );
        } else if (!ruleById.has(relId)) {
          pushError(
            parsed.relPath,
            ruleId,
            `Unknown related rule ID "${relId}"`,
            `/relatedRules/${idx}`
          );
        }
      });
    }
    if (meta.status === 'replaced') {
      if (
        typeof meta.replacedBy !== 'string' ||
        !ruleById.has(meta.replacedBy) ||
        meta.replacedBy === ruleId
      ) {
        pushError(
          parsed.relPath,
          ruleId,
          `Replaced rule "${ruleId ?? '(unknown)'}" must point replacedBy to another existing rule ID`,
          '/replacedBy'
        );
      }
    }
  }

  // 校验章节 implemented / planned 状态与实际规则数一致
  chaptersList.forEach((ch, idx) => {
    if (!isPlainObject(ch) || typeof ch.code !== 'string') return;
    const count = chapterRuleCounts.get(ch.code) ?? 0;
    if (ch.status === 'implemented' && count === 0) {
      pushError(
        'handbook/chapters.json',
        null,
        `Chapter "${ch.code} ${ch.titleZh ?? ''}" is marked implemented but contains 0 rules`,
        `/chapters/${idx}/status`
      );
    }
    if (ch.status === 'planned' && count > 0) {
      pushError(
        'handbook/chapters.json',
        null,
        `Chapter "${ch.code} ${ch.titleZh ?? ''}" is marked planned but already contains ${count} rule(s)`,
        `/chapters/${idx}/status`
      );
    }
  });

  // 校验 sources.json 中无凑数的未引用来源
  sourcesList.forEach((src, idx) => {
    if (!isPlainObject(src) || typeof src.key !== 'string') return;
    if (!referencedSourceKeys.has(src.key)) {
      pushError(
        'handbook/sources.json',
        null,
        `Unreferenced source key "${src.key}" (do not add unused sources to handbook/sources.json)`,
        `/sources/${idx}/key`
      );
    }
  });

  // 英文正文与中文规则同域、同 ID，六段按序且非空。代码里的示例标题不参与对账。
  for (const [id, rule] of ruleById) {
    const expectedPath = rule.relPath.replace('handbook/rules/', 'handbook/rules-en/');
    const file = englishPaths.get(id);
    if (!file) {
      pushError(expectedPath, id, `Missing English full text for rule "${id}"`, '/english');
      continue;
    }
    if (file !== expectedPath) {
      pushError(file, id, `English rule file path must be "${expectedPath}"`, '/english');
    }
    const { sectionsByHeading, headingOrder, bodyDiagnostics } = parseRuleBody(
      englishBodies.get(id),
      0,
      (heading, line) => ENGLISH_HEADINGS.includes(heading) && line === `## ${heading}`
    );
    for (const diag of bodyDiagnostics) {
      pushError(file, id, diag.message, '/english');
    }
    for (const heading of ENGLISH_HEADINGS) {
      if (!sectionsByHeading.has(heading)) {
        pushError(file, id, `Missing English heading "## ${heading}"`, '/english');
      } else if (!sectionsByHeading.get(heading)) {
        pushError(file, id, `Empty English section "## ${heading}"`, '/english');
      }
    }
    if (
      sectionsByHeading.size === ENGLISH_HEADINGS.length &&
      ENGLISH_HEADINGS.some((heading, i) => headingOrder[i] !== heading)
    ) {
      pushError(
        file,
        id,
        `English H2 sections must follow canonical order: ${ENGLISH_HEADINGS.join(' -> ')}`,
        '/english'
      );
    }
  }
  for (const [id, file] of englishPaths) {
    if (!ruleById.has(id)) {
      pushError(file, id, `English text "${id}" has no matching Chinese rule`, '/english');
    }
  }

  // 按章节编号升序、规则 ID 字母序稳定排序
  const sortedRules = [...parsedRules].sort((a, b) => {
    const chA = isPlainObject(a.metadata) ? String(a.metadata.chapter ?? '') : '';
    const chB = isPlainObject(b.metadata) ? String(b.metadata.chapter ?? '') : '';
    const chCmp = chA.localeCompare(chB);
    if (chCmp !== 0) return chCmp;
    const idA = isPlainObject(a.metadata) ? String(a.metadata.id ?? '') : '';
    const idB = isPlainObject(b.metadata) ? String(b.metadata.id ?? '') : '';
    return idA.localeCompare(idB);
  });

  return {
    valid: errors.length === 0,
    errors,
    data: {
      handbookVersion: isPlainObject(chaptersRegistry) ? chaptersRegistry.handbookVersion : null,
      chaptersRegistry,
      sourcesRegistry,
      chapterMap,
      domainMap,
      sourceMap,
      rules: sortedRules,
      englishBodies,
      validators,
      controlledEnums: validators.controlledEnums
    }
  };
}
