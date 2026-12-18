/**
 * 现代前端开发手册（凌霄版）文档站 MiniSearch 构建期与客户端统一分词器。
 * - 支持全写规则编号（FE-HTML-001 / fe-react-002）与去连字符简写（fehtml001 / fereact002）；
 * - 支持工具规则键（no-unsafe-finally、@typescript-eslint/no-floating-promises、react-hooks/rules-of-hooks 等）；
 * - 支持中文双字/单字、英文驼峰/斜杠/连字符拆分、框架名与多关键字 AND 组合检索。
 */
export const KNOWN_FE_DOMAINS = new Set([
  'gen',
  'html',
  'css',
  'js',
  'ts',
  'cmp',
  'react',
  'vue',
  'ang',
  'svelte',
  'ssr',
  'api',
  'async',
  'ux',
  'a11y',
  'perf',
  'sec',
  'eng',
  'arch',
  'test',
  'agt',
  'gate'
]);

const RAW_TOKEN_PATTERN =
  /FE-[A-Z][A-Z0-9]{1,11}-\d{3}|@[a-z0-9-]+\/[a-z0-9-]+|[a-z0-9-]+\/[a-z0-9-]+|[A-Za-z0-9][A-Za-z0-9._-]*|\p{Script=Han}+/giu;
const CJK_RUN_PATTERN = /^\p{Script=Han}+$/u;
const FE_FULL_ID_RE = /^fe-([a-z][a-z0-9]{1,11})-(\d{3})$/;
const FE_COMPACT_ID_RE = /^fe([a-z][a-z0-9]{1,11})(\d{3})$/;
const RULE_HEADING_DEF_RE = /(FE-[A-Z][A-Z0-9]{1,11}-\d{3})(?:【(?:强制|推荐|参考)】|\s+[—-]\s+)/g;

function normalizeSynonyms(text) {
  return String(text)
    .replace(/(?<![A-Za-z0-9@/_-])Next\.js(?![A-Za-z0-9@/_-])/gi, 'Next.js nextjs')
    .replace(/(?<![A-Za-z0-9@/_-])Node\.js(?![A-Za-z0-9@/_-])/gi, 'Node.js nodejs')
    .replace(/(?<![A-Za-z0-9@/_-])Vue\.js(?![A-Za-z0-9@/_-])/gi, 'Vue.js vuejs')
    .replace(/(?<![A-Za-z0-9@/_-])SvelteKit(?![A-Za-z0-9@/_-])/gi, 'SvelteKit svelte kit')
    .replace(/(?<![A-Za-z0-9@/_-])TypeScript(?![A-Za-z0-9@/_-])/gi, 'TypeScript ts')
    .replace(/(?<![A-Za-z0-9@/_-])JavaScript(?![A-Za-z0-9@/_-])/gi, 'JavaScript js')
    .replace(/可访问性/g, '可访问性 无障碍 a11y')
    .replace(/无障碍/g, '无障碍 可访问性 a11y')
    .replace(/水合/g, '水合 hydration');
}

function isFullRuleId(lower) {
  const m = lower.match(FE_FULL_ID_RE);
  return Boolean(m && KNOWN_FE_DOMAINS.has(m[1]));
}

function isCompactRuleId(lower) {
  const m = lower.match(FE_COMPACT_ID_RE);
  return Boolean(m && KNOWN_FE_DOMAINS.has(m[1]));
}

function splitIdentifierParts(origToken) {
  const parts = new Set();
  const camelExpanded = origToken
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
  for (const part of camelExpanded
    .toLowerCase()
    .split(/[\s/@._-]+/)
    .filter(Boolean)) {
    parts.add(part);
  }
  return [...parts];
}

export function indexTokenize(text) {
  const normalized = normalizeSynonyms(text);
  const matches = normalized.match(RAW_TOKEN_PATTERN);
  if (!matches) return [];
  const tokens = [];

  for (const defMatch of String(text).matchAll(RULE_HEADING_DEF_RE)) {
    const idLower = defMatch[1].toLowerCase();
    if (isFullRuleId(idLower)) {
      const compact = idLower.replace(/-/g, '');
      for (let k = 0; k < 5; k += 1) {
        tokens.push(idLower, compact);
      }
    }
  }

  for (const orig of matches) {
    const lower = orig.toLowerCase();
    if (CJK_RUN_PATTERN.test(lower)) {
      for (let i = 0; i < lower.length; i += 1) {
        tokens.push(lower[i]);
        if (i + 1 < lower.length) {
          tokens.push(lower.slice(i, i + 2));
        }
      }
    } else if (isFullRuleId(lower)) {
      const m = lower.match(FE_FULL_ID_RE);
      const compact = `fe${m[1]}${m[2]}`;
      tokens.push(lower, compact, m[1], m[2]);
    } else if (isCompactRuleId(lower)) {
      const m = lower.match(FE_COMPACT_ID_RE);
      tokens.push(lower, `fe-${m[1]}-${m[2]}`, m[1], m[2]);
    } else {
      tokens.push(lower);
      for (const part of splitIdentifierParts(orig)) {
        if (part !== lower) {
          tokens.push(part);
        }
      }
    }
  }

  return tokens;
}

export function queryTokenize(text) {
  const normalized = String(text)
    .trim()
    .replace(/Next\.js/gi, 'nextjs')
    .replace(/Node\.js/gi, 'nodejs');
  const matches = normalized.match(RAW_TOKEN_PATTERN);
  if (!matches) return [];
  const tokens = [];

  for (const orig of matches) {
    const lower = orig.toLowerCase();
    if (CJK_RUN_PATTERN.test(lower)) {
      const stem = lower.length >= 3 && lower.endsWith('性') ? lower.slice(0, -1) : lower;
      if (stem.length === 1) {
        tokens.push(stem);
      } else if (stem.length <= 3) {
        for (let i = 0; i + 1 < stem.length; i += 1) {
          tokens.push(stem.slice(i, i + 2));
        }
      } else {
        for (let i = 0; i + 1 < stem.length; i += 2) {
          tokens.push(stem.slice(i, i + 2));
        }
        if (stem.length % 2 === 1) {
          tokens.push(stem.slice(-2));
        }
      }
    } else if (isFullRuleId(lower) || isCompactRuleId(lower)) {
      tokens.push(lower);
    } else if (lower.includes('/') || lower.includes('@')) {
      tokens.push(lower);
    } else if (lower.includes('-') && /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(lower)) {
      // 保留规则键（如 no-unsafe-finally、rules-of-hooks）整词精确命中
      tokens.push(lower);
    } else {
      const parts = splitIdentifierParts(orig);
      if (parts.length > 0) {
        tokens.push(...parts);
      } else {
        tokens.push(lower);
      }
    }
  }

  return tokens;
}

export function boostAuthoritativeDocs(documentId, term) {
  const isRuleQuery = isFullRuleId(term) || isCompactRuleId(term);
  if (documentId.includes('/guide/ch')) {
    return isRuleQuery ? 3.2 : 2.6;
  }
  if (/\/en\/rule-reference(?:\.html)?#fe-/.test(documentId)) {
    return isRuleQuery ? 4.0 : 3.0;
  }
  if (documentId.includes('/en/rule-reference')) {
    return isRuleQuery ? 1.4 : 1.3;
  }
  if (documentId.includes('/guide/appendix-gates') || documentId.includes('/guide/overview')) {
    return 1.5;
  }
  return 1.0;
}

function normalizeSearchTitle(title) {
  return String(title).replaceAll(' &amp; ', ' & ');
}

export function createMiniSearchConfig() {
  return {
    options: {
      tokenize: indexTokenize,
      extractField(document, field) {
        if (field === 'title') return normalizeSearchTitle(document.title);
        if (field === 'titles') return document.titles.map(normalizeSearchTitle);
        return document[field];
      }
    },
    searchOptions: {
      tokenize: queryTokenize,
      combineWith: 'AND',
      fuzzy: false,
      prefix: (term, index, terms) =>
        Array.isArray(terms) &&
        index === terms.length - 1 &&
        /^[a-z0-9/@_-]{2,}$/i.test(term) &&
        !isFullRuleId(term) &&
        !isCompactRuleId(term),
      boost: { title: 3.0, titles: 1.8, text: 1 },
      boostDocument: boostAuthoritativeDocs
    }
  };
}
