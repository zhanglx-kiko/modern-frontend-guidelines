import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

export const REQUIRED_BODY_SECTIONS = [
  { heading: '正文规定', key: 'specification' },
  { heading: '原因与典型错误后果', key: 'rationale' },
  { heading: '正例', key: 'compliantExamples' },
  { heading: '反例', key: 'nonCompliantExamples' },
  { heading: '例外与不适用条件', key: 'exceptionsDetail' },
  { heading: '检查方式与覆盖边界', key: 'verificationBoundary' }
];

const REQUIRED_HEADING_SET = new Set(REQUIRED_BODY_SECTIONS.map((s) => s.heading));

export function normalizeNewlines(text) {
  return text.replace(/\r\n/g, '\n');
}

/**
 * 依据 CommonMark 0.31.2 §4.5 解析围栏代码块起始行：
 * - 允许 0~3 个前导空格；
 * - 至少 3 个连续反引号（`）或波浪线（~）；
 * - 可携带任意信息串（如 `js title="example"`），但反引号围栏的信息串不得包含反引号字符。
 */
export function parseFenceOpen(line) {
  const match = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
  if (!match) return null;
  const fence = match[1];
  const char = fence[0];
  const rawInfo = match[2] ?? '';
  if (char === '`' && rawInfo.includes('`')) {
    return null;
  }
  const info = rawInfo.trim();
  const lang = info.length > 0 ? (info.split(/\s+/)[0] ?? '') : '';
  return {
    char,
    length: fence.length,
    info,
    lang
  };
}

/**
 * 依据 CommonMark 0.31.2 §4.5 判断围栏代码块闭合行：
 * - 允许 0~3 个前导空格；
 * - 字符须与起始围栏一致且长度不少于起始围栏；
 * - 闭合围栏后仅允许空白字符。
 */
export function isFenceClose(line, fenceChar, fenceLength) {
  const match = line.match(/^ {0,3}(`{3,}|~{3,})[ \t]*$/);
  if (!match) return false;
  const fence = match[1];
  return fence[0] === fenceChar && fence.length >= fenceLength;
}

export function readJsonFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new Error(
      `Invalid JSON in ${filePath}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error }
    );
  }
}

/**
 * 解析单条正式规则 Markdown：提取 YAML Frontmatter 与受控子集 H2 正文段落。
 * 显式记录前置游离文本、未登记的额外二级标题、重复二级标题、正文一级标题及未闭合代码块围栏，
 * 避免静默丢失任何正文内容。
 */
export function parseRuleMarkdown(rawContent, relPath) {
  const content = normalizeNewlines(rawContent);
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!fmMatch) {
    throw new Error(`[${relPath}] Missing or malformed YAML frontmatter delimited by ---`);
  }

  let metadata;
  try {
    metadata = YAML.parse(fmMatch[1], { strict: true });
  } catch (error) {
    throw new Error(
      `[${relPath}] Failed to parse YAML frontmatter: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error }
    );
  }

  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    throw new Error(`[${relPath}] Frontmatter must be a YAML mapping object`);
  }

  const frontmatterLineCount = fmMatch[1].split('\n').length + 2;
  const body = fmMatch[2];
  const { sectionsByHeading, headingOrder, bodyDiagnostics } = parseRuleBody(
    body,
    frontmatterLineCount,
    (heading) => REQUIRED_HEADING_SET.has(heading)
  );
  const sections = {};
  for (const spec of REQUIRED_BODY_SECTIONS) {
    sections[spec.key] = sectionsByHeading.get(spec.heading) ?? '';
  }

  return {
    relPath: relPath.replace(/\\/g, '/'),
    metadata,
    sections,
    headingOrder,
    bodyDiagnostics,
    rawBody: body.trim()
  };
}

// 中英文正文共用围栏和标题解析。英文译文没有 Frontmatter，行号从第一行算起。
export function parseRuleBody(body, lineOffset, acceptsHeading) {
  const bodyLines = body.split('\n');

  const sectionsByHeading = new Map();
  const headingOrder = [];
  const bodyDiagnostics = [];
  let currentHeading = null;
  let currentHeadingCapture = false;
  let buffer = [];
  let activeFence = null;
  let preambleReported = false;

  const flushCurrentSection = () => {
    if (currentHeading !== null && currentHeadingCapture) {
      sectionsByHeading.set(currentHeading, buffer.join('\n').trim());
    }
  };

  for (let idx = 0; idx < bodyLines.length; idx += 1) {
    const line = bodyLines[idx];
    const lineNumber = lineOffset + idx + 1;

    if (activeFence) {
      if (currentHeadingCapture) {
        buffer.push(line);
      }
      if (isFenceClose(line, activeFence.char, activeFence.length)) {
        activeFence = null;
      }
      continue;
    }

    const openedFence = parseFenceOpen(line);
    if (openedFence) {
      activeFence = { ...openedFence, lineNumber };
      if (currentHeading === null && !preambleReported) {
        preambleReported = true;
        bodyDiagnostics.push({
          field: '/body',
          message: `Unexpected content before first required H2 section at line ${lineNumber}`
        });
      } else if (currentHeadingCapture) {
        buffer.push(line);
      }
      continue;
    }

    const h1Match = line.match(/^ {0,3}#\s+(.+?)\s*#*$/);
    if (h1Match) {
      bodyDiagnostics.push({
        field: '/body',
        message: `Disallowed H1 heading "# ${h1Match[1]}" inside rule body at line ${lineNumber} (only canonical H2 and nested H3/H4 headings are allowed)`
      });
      if (currentHeadingCapture) {
        buffer.push(line);
      }
      continue;
    }

    const h2Match = line.match(/^ {0,3}##\s+(.+?)\s*#*$/);
    if (h2Match) {
      flushCurrentSection();
      const headingText = h2Match[1].trim();
      currentHeading = headingText;
      buffer = [];

      if (!acceptsHeading(headingText, line)) {
        currentHeadingCapture = false;
        bodyDiagnostics.push({
          field: '/body',
          message: `Unsupported extra H2 heading "## ${headingText}" at line ${lineNumber} (must use only the 6 canonical H2 sections so no body content is silently omitted)`
        });
        headingOrder.push(headingText);
        continue;
      }

      if (sectionsByHeading.has(headingText) || headingOrder.includes(headingText)) {
        currentHeadingCapture = false;
        bodyDiagnostics.push({
          field: '/body',
          message: `Duplicate H2 section "## ${headingText}" at line ${lineNumber}`
        });
        continue;
      }

      currentHeadingCapture = true;
      headingOrder.push(headingText);
      continue;
    }

    if (currentHeading === null) {
      if (line.trim().length > 0 && !preambleReported) {
        preambleReported = true;
        bodyDiagnostics.push({
          field: '/body',
          message: `Unexpected preamble content before first required H2 section at line ${lineNumber}`
        });
      }
      continue;
    }

    if (currentHeadingCapture) {
      buffer.push(line);
    }
  }

  flushCurrentSection();

  if (activeFence) {
    bodyDiagnostics.push({
      field: '/body',
      message: `Unclosed fenced code block (${activeFence.char.repeat(activeFence.length)}${activeFence.info ? ` ${activeFence.info}` : ''}) opened at line ${activeFence.lineNumber}`
    });
  }

  return { sectionsByHeading, headingOrder, bodyDiagnostics };
}

function walkMarkdownFiles(dir, baseDir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkMarkdownFiles(abs, baseDir));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push({
        absPath: abs,
        relPath: path.relative(baseDir, abs).replace(/\\/g, '/')
      });
    }
  }
  return results;
}

/**
 * 从指定根目录加载 handbook/ 唯一事实源。
 */
export function loadHandbook(rootDir) {
  const handbookDir = path.join(rootDir, 'handbook');
  const chaptersPath = path.join(handbookDir, 'chapters.json');
  const sourcesPath = path.join(handbookDir, 'sources.json');
  const rulesDir = path.join(handbookDir, 'rules');

  if (!fs.existsSync(chaptersPath)) {
    throw new Error(`Missing chapters registry: ${chaptersPath}`);
  }
  if (!fs.existsSync(sourcesPath)) {
    throw new Error(`Missing sources registry: ${sourcesPath}`);
  }
  if (!fs.existsSync(rulesDir)) {
    throw new Error(`Missing rules directory: ${rulesDir}`);
  }

  const chaptersRegistry = readJsonFile(chaptersPath);
  const sourcesRegistry = readJsonFile(sourcesPath);
  const ruleFiles = walkMarkdownFiles(rulesDir, rootDir);

  const parsedRules = [];
  const parseErrors = [];

  for (const file of ruleFiles) {
    try {
      const raw = fs.readFileSync(file.absPath, 'utf8');
      parsedRules.push(parseRuleMarkdown(raw, file.relPath));
    } catch (error) {
      parseErrors.push({
        file: file.relPath,
        ruleId: null,
        field: '/',
        message: error instanceof Error ? error.message : String(error)
      });
    }
  }

  // 英文全文事实源：handbook/rules-en/<domain>/FE-*.md，正文与中文规则同 ID 一一对应
  const englishBodies = new Map();
  const englishPaths = new Map();
  for (const file of walkMarkdownFiles(path.join(handbookDir, 'rules-en'), rootDir)) {
    const id = path.basename(file.absPath, '.md');
    if (englishPaths.has(id)) {
      parseErrors.push({
        file: file.relPath,
        ruleId: id,
        field: '/english',
        message: `Duplicate English rule ID "${id}" (already defined in ${englishPaths.get(id)})`
      });
      continue;
    }
    englishPaths.set(id, file.relPath);
    englishBodies.set(id, normalizeNewlines(fs.readFileSync(file.absPath, 'utf8')).trim());
  }

  return {
    rootDir,
    chaptersRegistry,
    sourcesRegistry,
    parsedRules,
    parseErrors,
    englishPaths,
    englishBodies
  };
}

/**
 * 依据与正文解析一致的 CommonMark 围栏规则，检查章节内是否存在至少一个闭合且非空的代码块。
 */
export function hasNonEmptyCodeBlock(markdownSection) {
  if (typeof markdownSection !== 'string' || markdownSection.length === 0) {
    return false;
  }
  const lines = normalizeNewlines(markdownSection).split('\n');
  let activeFence = null;
  let codeLines = [];

  for (const line of lines) {
    if (activeFence) {
      if (isFenceClose(line, activeFence.char, activeFence.length)) {
        if (codeLines.join('\n').trim().length > 0) {
          return true;
        }
        activeFence = null;
        codeLines = [];
      } else {
        codeLines.push(line);
      }
      continue;
    }
    const opened = parseFenceOpen(line);
    if (opened) {
      activeFence = opened;
      codeLines = [];
    }
  }

  return false;
}
