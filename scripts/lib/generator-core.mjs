import fs from 'node:fs';
import path from 'node:path';
import { isFenceClose, parseFenceOpen } from './handbook-loader.mjs';
import { CONTRACT_MIN_LENGTHS, checkContractStringLength } from './rule-validator.mjs';

export const GENERATED_BY = 'scripts/generate.mjs';
export const GENERATED_MD_BANNER =
  '<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->';

const LEVEL_EN_MAP = new Map([
  ['强制', 'Mandatory'],
  ['推荐', 'Recommended'],
  ['参考', 'Reference']
]);

const COVERAGE_LABEL_ZH = new Map([
  ['full-for-scoped-condition', '限定条件完整自动覆盖'],
  ['partial', '部分自动覆盖（需辅以测试/人工评审）'],
  ['manual-only', '仅人工评审']
]);

const COVERAGE_LABEL_EN = new Map([
  ['full-for-scoped-condition', 'Full for scoped condition'],
  ['partial', 'Partial (with tests / review)'],
  ['manual-only', 'Manual review only']
]);

const METHOD_LABEL_ZH = new Map([
  ['static', '静态检查'],
  ['type', '类型检查'],
  ['unit', '单元测试'],
  ['browser', '浏览器测试'],
  ['manual', '人工评审']
]);

export function toCompactRuleId(ruleId) {
  return ruleId.toLowerCase().replace(/-/g, '');
}

/**
 * 统计来源登记分类：明确区分外部登记来源（STANDARD/FRAMEWORK/OFFICIAL/TOOL/INDUSTRY）与内部自主工程决策（LX）。
 */
export function summarizeSources(sources) {
  const byType = {
    STANDARD: 0,
    FRAMEWORK: 0,
    OFFICIAL: 0,
    TOOL: 0,
    INDUSTRY: 0,
    LX: 0
  };
  let external = 0;
  let internalLx = 0;
  for (const src of sources) {
    if (src.type in byType) {
      byType[src.type] += 1;
    }
    if (src.type === 'LX' || src.url === null) {
      internalLx += 1;
    } else {
      external += 1;
    }
  }
  return {
    total: sources.length,
    external,
    internalLx,
    byType
  };
}

/**
 * 转义普通内联 Markdown 文本（保留内联反引号代码块原样）：
 * - 转义未包裹在反引号中的 *（避免 VITE_* / NEXT_PUBLIC_* / --* 触发斜体误解析）；
 * - 转义未包裹在反引号中的 < / >（避免 <button> / <div> / >=6.0.0 <6.1.0 被吞为原始 HTML 标签或触发 Vue 模板解析错误）；
 * - 在 VitePress 语境下额外将 {{ / }} 转义为 HTML 实体，防止触发 Vue 插值编译。
 */
export function escapeMarkdownInlineText(text, { vitePress = false } = {}) {
  const parts = String(text).split(/(`[^`]*`)/g);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) {
        return part;
      }
      let out = part
        .replace(/\\(?=[|*[\]<>])/g, '\\\\')
        .replace(/\*/g, '\\*')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      if (vitePress) {
        out = out.replace(/\{\{/g, '&#123;&#123;').replace(/\}\}/g, '&#125;&#125;');
      }
      return out;
    })
    .join('');
}

/**
 * 转义 GFM Markdown 表格单元格文本：
 * - 折叠换行符为单个空格，防止意外折断表格行；
 * - 对反引号代码块内部的 | 亦转义为 \|（符合 GFM §4.10 表格单元格规则，渲染后恢复为字面 |）；
 * - 对普通文本段转义 |、*、<、>（以及 VitePress 下的 {{ / }}），保留原始技术符号语义且不重复转义。
 */
export function escapeMarkdownTableCell(text, { vitePress = false } = {}) {
  const normalized = String(text).replace(/\r?\n+/g, ' ');
  const parts = normalized.split(/(`[^`]*`)/g);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) {
        return part.replace(/\|/g, '\\|');
      }
      let out = part
        .replace(/\\(?=[|*[\]<>])/g, '\\\\')
        .replace(/\|/g, '\\|')
        .replace(/\*/g, '\\*')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      if (vitePress) {
        out = out.replace(/\{\{/g, '&#123;&#123;').replace(/\}\}/g, '&#125;&#125;');
      }
      return out;
    })
    .join('');
}

function formatMarkdownLink(label, url, { table = false, vitePress = false } = {}) {
  const escaped = (
    table
      ? escapeMarkdownTableCell(label, { vitePress })
      : escapeMarkdownInlineText(label, { vitePress })
  )
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
  return `[${escaped}](${url})`;
}

function formatScopeSummaryZh(scope) {
  const parts = [
    `宿主：${scope.hosts.join(' / ')}`,
    `阶段：${scope.phases.join(' / ')}`,
    `语言：${scope.languages.join(' / ')}${scope.languageVersion ? `（${scope.languageVersion}）` : ''}`
  ];
  if (scope.browserBaseline) {
    parts.push(`浏览器说明：${scope.browserBaseline}`);
  }
  if (scope.frameworks.length > 0) {
    parts.push(
      `组件框架：${scope.frameworks.map((f) => (f.version ? `${f.name} ${f.version}` : f.name)).join('、')}`
    );
  }
  if (scope.metaFrameworks.length > 0) {
    parts.push(
      `元框架：${scope.metaFrameworks.map((f) => (f.version ? `${f.name} ${f.version}` : f.name)).join('、')}`
    );
  }
  parts.push(`场景：${scope.scenarios.join('；')}`);
  return parts.join('；');
}

function formatScopeSummaryEn(scope) {
  const parts = [
    `Hosts: ${scope.hosts.join('/')}`,
    `Phases: ${scope.phases.join('/')}`,
    `Lang: ${scope.languages.join('/')}`
  ];
  if (scope.languageVersion) {
    parts.push(`Ver: ${scope.languageVersion}`);
  }
  return parts.join(' · ');
}

function formatSkillScope(scope) {
  const parts = [
    `宿主 ${scope.hosts.join('/')}`,
    `阶段 ${scope.phases.join('/')}`,
    `语言 ${scope.languages.join('/')}${scope.languageVersion ? ` (${scope.languageVersion})` : ''}`
  ];
  for (const [label, frameworks] of [
    ['框架', scope.frameworks],
    ['元框架', scope.metaFrameworks]
  ]) {
    if (frameworks.length > 0) {
      parts.push(
        `${label} ${frameworks.map((item) => `${item.name}${item.version ? ` ${item.version}` : ''}`).join('/')}`
      );
    }
  }
  if (scope.browserBaseline) parts.push(`浏览器 ${scope.browserBaseline}`);
  return parts.join('；');
}

function formatPrimaryGateEn(verification) {
  if (verification.checkers.length > 0) {
    const checkerSummary = verification.checkers
      .map((c) => `${c.tool} \`${c.ruleKey}\``)
      .join(', ');
    return `${checkerSummary} (${COVERAGE_LABEL_EN.get(verification.coverage)})`;
  }
  return `${verification.methods.join(' + ')} (${COVERAGE_LABEL_EN.get(verification.coverage)})`;
}

function formatPrimaryGateZh(verification) {
  const methodText = verification.methods.map((m) => METHOD_LABEL_ZH.get(m) ?? m).join(' + ');
  if (verification.checkers.length > 0) {
    const checkerSummary = verification.checkers
      .map((c) => `${c.tool} \`${c.ruleKey}\``)
      .join('、');
    return `${methodText}（${checkerSummary}）`;
  }
  return methodText;
}

function buildDetailRecord(parsed, data) {
  const meta = parsed.metadata;
  const chapter = data.chapterMap.get(meta.chapter);
  const domain = data.domainMap.get(meta.domain);
  const enrichedSources = meta.sources.map((ref) => {
    const src = data.sourceMap.get(ref.key);
    return {
      key: src.key,
      type: src.type,
      name: src.name,
      url: src.url,
      section: src.section,
      appliesToVersion: src.appliesToVersion,
      verifiedAt: src.verifiedAt,
      basis: ref.basis,
      boundary: ref.boundary
    };
  });

  return {
    generatedBy: GENERATED_BY,
    handbookVersion: data.handbookVersion,
    id: meta.id,
    titleZh: meta.titleZh,
    titleEn: meta.titleEn,
    summaryEn: meta.summaryEn,
    level: meta.level,
    chapter: meta.chapter,
    chapterTitleZh: chapter.titleZh,
    domain: meta.domain,
    domainNameZh: domain.nameZh,
    status: meta.status,
    introducedIn: meta.introducedIn,
    scope: meta.scope,
    sections: parsed.sections,
    exceptions: meta.exceptions,
    verification: meta.verification,
    sources: enrichedSources,
    relatedRules: meta.relatedRules
  };
}

function buildIndexRecord(details, data) {
  const levelCounts = { 强制: 0, 推荐: 0, 参考: 0 };
  const rules = details.map((detail, index) => {
    const meta = data.rules[index].metadata;
    levelCounts[detail.level] += 1;
    return {
      id: detail.id,
      compactId: toCompactRuleId(detail.id),
      titleZh: detail.titleZh,
      titleEn: detail.titleEn,
      summaryEn: detail.summaryEn,
      level: detail.level,
      chapter: detail.chapter,
      chapterTitleZh: detail.chapterTitleZh,
      domain: detail.domain,
      domainNameZh: detail.domainNameZh,
      status: detail.status,
      verificationMethods: detail.verification.methods,
      coverage: detail.verification.coverage,
      keywordsZh: meta.keywords.zh,
      keywordsEn: meta.keywords.en,
      detailPath: `rules/${detail.id}.json`
    };
  });

  return {
    generatedBy: GENERATED_BY,
    handbookVersion: data.handbookVersion,
    totalRules: rules.length,
    levelCounts,
    rules
  };
}

// 正文的 H3/H4 在各阅读入口下属于规则小节。示例中的 Markdown 必须原样保留。
function nestSection(markdown, parentLevel) {
  let fence = null;
  return markdown
    .split('\n')
    .map((line) => {
      if (fence) {
        if (isFenceClose(line, fence.char, fence.length)) fence = null;
        return line;
      }
      fence = parseFenceOpen(line);
      return line.replace(
        /^( {0,3})(#{3,4})(?=[ \t])/,
        (_, indent, marks) => indent + '#'.repeat(Math.min(6, parentLevel + marks.length - 2))
      );
    })
    .join('\n');
}

function renderFullChineseHandbook(details, indexRecord, data) {
  const totalChapters = data.chaptersRegistry.chapters.length;
  const implementedChapters = data.chaptersRegistry.chapters.filter(
    (c) => c.status === 'implemented'
  );
  const plannedChapters = data.chaptersRegistry.chapters.filter((c) => c.status === 'planned');
  const implementedCodesZh = implementedChapters.map((c) => c.code).join('、');

  const lines = [];
  lines.push(GENERATED_MD_BANNER);
  lines.push('');
  lines.push('# 现代前端开发手册（凌霄版）');
  lines.push('');
  lines.push(`- **英文名称**：Modern Frontend Guidelines`);
  const editionPhaseText =
    plannedChapters.length === 0
      ? '二十章首版完整基线，尚未正式发布'
      : '阶段工程基线，尚未正式发布';
  lines.push(`- **当前开发版本**：v${data.handbookVersion}（${editionPhaseText}）`);
  lines.push(
    `- **正式规则统计**：共 **${indexRecord.totalRules}** 条生效规则（【强制】${indexRecord.levelCounts['强制']} 条、【推荐】${indexRecord.levelCounts['推荐']} 条、【参考】${indexRecord.levelCounts['参考']} 条）`
  );
  lines.push(
    `- **唯一事实源**：\`handbook/chapters.json\`、\`handbook/sources.json\` 与 \`handbook/rules/<domain>/<ID>.md\``
  );
  lines.push(
    '- **目标读者**：前端业务开发工程师、工程架构与质量治理团队、以及 Codex / Antigravity 等 AI Coding Agent'
  );
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push(
    '从[章节目录](#按章节查阅)选章，或直接查动作。列表闪回旧数据看 [FE-ASYNC-001](#fe-async-001)，批量批准只成功一部分看 [FE-API-006](#fe-api-006)，审核导出有没有真正完成看 [FE-AGT-004](#fe-agt-004)。先核适用场景，再按正反例重现。'
  );
  lines.push('');
  lines.push(
    '还可按[业务场景](./site/scenarios.md)对照验收清单、选择[双语提示词](./skills/modern-frontend-guidelines/workflows.md)或[导出 PDF](./docs/print.md)。阅读无需安装工具。'
  );
  lines.push('');
  lines.push('## 凡例、三级约束与多维作用域');
  lines.push('');
  lines.push('### 1. 唯一规则 ID 与生命周期');
  lines.push('');
  lines.push(
    '- 规则 ID 统一采用 `FE-<受控领域代码>-<三位编号>`（正则 `^FE-[A-Z][A-Z0-9]{1,11}-[0-9]{3}$`，编号自 `001` 起）。'
  );
  lines.push(
    '- 领域代码必须在 `handbook/chapters.json` 中预先登记；章节顺序调整不会引发已有规则 ID 重新编号。'
  );
  lines.push('- 规则退役后登记至 `retiredIds`，退役编号永久禁止复用。');
  lines.push('');
  lines.push('### 2. 三级约束与检查覆盖分离');
  lines.push('');
  lines.push('- **【强制】**：在适用作用域内必须遵守，偏离须符合明确例外或经正式评审。');
  lines.push('- **【推荐】**：新增代码默认采用，合理偏离须说明业务或技术依据。');
  lines.push('- **【参考】**：场景化实践或可选技术方案，不得默认设置为强制阻断门禁。');
  lines.push(
    '- **重要边界**：约束等级与静态工具能力解耦。没有静态 linter 覆盖的【强制】条款仍须由运行时测试、真实浏览器测试或人工评审兜底；工具配置存在不等同于该规则已被完整自动覆盖。'
  );
  lines.push('');
  lines.push('### 3. 多维作用域与冲突裁决原则');
  lines.push('');
  lines.push('1. 先确定规则的宿主、阶段、语言、浏览器、框架、元框架与场景适用范围。');
  lines.push(
    '2. 不同维度之间按**交集**判定；同一维度内多个可选条件按**并集**判定；未声明的维度不附加额外限制。'
  );
  lines.push('3. 面对未知目标环境时，不得擅自假定其为最高语言或浏览器版本。');
  lines.push(
    '4. 存在明确包含关系的作用域允许适用更具体条款；对交叉且无法比较的作用域，不得擅自裁决优先级，须明确例外或交由人工裁决。'
  );
  lines.push(
    '5. 框架特殊契约不得随意覆盖安全、数据正确性与必要可访问性红线；一般风格建议不得覆盖框架实际运行契约。'
  );
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 按章节查阅');
  lines.push('');
  if (plannedChapters.length === 0) {
    lines.push(
      `本手册规划 ${totalChapters} 章长期体系。当前 **${implementedChapters.length}** 个章节均已建立首版正式规则（共 **${indexRecord.totalRules}** 条）；“已建立首版规则”表示该章具备可执行首稿与真实来源登记，后续仍将按生态演进持续扩充。`
    );
  } else {
    lines.push(
      `本手册规划 ${totalChapters} 章长期体系。当前已在 **${implementedChapters.length}** 个章节（第 ${implementedCodesZh} 章）建立首批 **${indexRecord.totalRules}** 条核心正式规则，其余 **${plannedChapters.length}** 个章节明确标注为“计划建设”，不以空白占位充数。`
    );
  }
  lines.push('');
  lines.push('| 章节 | 中文标题 | 英文标题 | 当前状态 | 规划阶段 | 当前规则数 |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');

  const countByChapter = new Map();
  for (const d of details) {
    countByChapter.set(d.chapter, (countByChapter.get(d.chapter) ?? 0) + 1);
  }

  for (const ch of data.chaptersRegistry.chapters) {
    const count = countByChapter.get(ch.code) ?? 0;
    const statusLabel = ch.status === 'implemented' ? '已建立首版规则' : '计划建设';
    lines.push(
      `| ${ch.code} | ${count ? `[${ch.titleZh}](#chapter-${ch.code})` : ch.titleZh} | ${ch.titleEn} | ${statusLabel} | ${ch.plannedPhase} | ${count} |`
    );
  }

  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 正式规则正文');
  lines.push('');

  const byChapter = new Map();
  for (const detail of details) {
    if (!byChapter.has(detail.chapter)) {
      byChapter.set(detail.chapter, []);
    }
    byChapter.get(detail.chapter).push(detail);
  }

  for (const ch of data.chaptersRegistry.chapters) {
    const chapterRules = byChapter.get(ch.code);
    if (!chapterRules || chapterRules.length === 0) continue;

    lines.push(`<a id="chapter-${ch.code}"></a>`, '');
    lines.push(`### 第 ${ch.code} 章 ${ch.titleZh}`);
    lines.push('', escapeMarkdownInlineText(ch.summaryZh), '');
    for (const entry of chapterRules) {
      lines.push(
        `- [${entry.id}](#${entry.id.toLowerCase()}) · ${escapeMarkdownInlineText(entry.titleZh)}`
      );
    }
    lines.push('');

    for (const detail of chapterRules) {
      lines.push(`<a id="${detail.id.toLowerCase()}"></a>`, '');
      lines.push(`#### ${detail.id}【${detail.level}】${escapeMarkdownInlineText(detail.titleZh)}`);
      lines.push('');
      lines.push(`> ${escapeMarkdownInlineText(detail.scope.scenarios[0])}`, '');
      lines.push('##### 正文规定');
      lines.push('');
      lines.push(nestSection(detail.sections.specification, 5));
      lines.push('');
      lines.push('##### 原因与典型错误后果');
      lines.push('');
      lines.push(nestSection(detail.sections.rationale, 5));
      lines.push('');
      lines.push('##### 正例');
      lines.push('');
      lines.push(nestSection(detail.sections.compliantExamples, 5));
      lines.push('');
      lines.push('##### 反例');
      lines.push('');
      lines.push(nestSection(detail.sections.nonCompliantExamples, 5));
      lines.push('');
      lines.push('##### 例外与不适用条件');
      lines.push('');
      lines.push(nestSection(detail.sections.exceptionsDetail, 5));
      lines.push('');
      lines.push('##### 检查方式与覆盖边界');
      lines.push('');
      lines.push(nestSection(detail.sections.verificationBoundary, 5));
      lines.push('');
      lines.push('##### 适用范围与核验依据', '');
      lines.push(`- **英文标题**：${escapeMarkdownInlineText(detail.titleEn)}`);
      lines.push(`- **英文摘要**：${escapeMarkdownInlineText(detail.summaryEn)}`);
      lines.push(
        `- **所属领域**：\`${detail.domain}\`（${escapeMarkdownInlineText(detail.domainNameZh)}） | **状态**：\`${detail.status}\` | **引入版本**：\`${detail.introducedIn}\``
      );
      lines.push(
        `- **适用作用域**：${escapeMarkdownInlineText(formatScopeSummaryZh(detail.scope))}`
      );
      lines.push(
        `- **验证方式**：${escapeMarkdownInlineText(formatPrimaryGateZh(detail.verification))} | **覆盖程度**：${COVERAGE_LABEL_ZH.get(detail.verification.coverage)}`
      );
      if (detail.relatedRules.length > 0) {
        lines.push(
          `- **关联规则**：${detail.relatedRules.map((id) => `[\`${id}\`](#${id.toLowerCase()})`).join('、')}`
        );
      }
      lines.push('');
      lines.push('');
      for (const src of detail.sources) {
        const refLink = src.url
          ? formatMarkdownLink(src.name, src.url)
          : escapeMarkdownInlineText(src.name);
        const verText = src.appliesToVersion
          ? `（适用版本：${escapeMarkdownInlineText(src.appliesToVersion)}；核验日期：${src.verifiedAt}）`
          : `（核验日期：${src.verifiedAt}）`;
        lines.push(
          `- **\`[${src.type}]\`** ${refLink}${verText} — **章节/定位**：${escapeMarkdownInlineText(src.section)}。**采用依据**：${escapeMarkdownInlineText(src.basis)}**边界**：${escapeMarkdownInlineText(src.boundary)}`
        );
      }
      lines.push('');
      lines.push(`[返回本章](#chapter-${ch.code}) · [章节目录](#按章节查阅)`, '');
      lines.push('---');
      lines.push('');
    }
  }

  lines.push('## 附录：可执行规则字典与自动化质量门禁映射');
  lines.push('');
  lines.push(
    '完整门禁映射与工具基础规则分离说明同步生成于 [`generated/gate-matrix.md`](./generated/gate-matrix.md)，英文摘要速查同步生成于 [`generated/rule-reference.en.md`](./generated/rule-reference.en.md)，英文全文同步生成于 [`generated/handbook.en.md`](./generated/handbook.en.md)（中英文有出入时以中文为准）。'
  );
  lines.push('');
  lines.push('| 规则 ID | 约束等级 | 章节 | 规则标题 | 检查方式与工具键 | 覆盖程度 |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const detail of details) {
    lines.push(
      `| \`${detail.id}\` | 【${detail.level}】 | ${detail.chapter} | ${escapeMarkdownTableCell(detail.titleZh)} | ${escapeMarkdownTableCell(formatPrimaryGateZh(detail.verification))} | ${COVERAGE_LABEL_ZH.get(detail.verification.coverage)} |`
    );
  }
  lines.push('');

  const sourceStats = summarizeSources(data.sourcesRegistry.sources);
  lines.push(
    `## 附录：规范来源登记表（共 ${sourceStats.total} 条：外部登记 ${sourceStats.external} 条 + 内部工程决策 LX ${sourceStats.internalLx} 条）`
  );
  lines.push('');
  lines.push('| 来源键 | 类型 | 名称与官方入口 | 定位章节 | 适用版本 | 核验日期 |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const src of data.sourcesRegistry.sources) {
    const titleCell = src.url
      ? formatMarkdownLink(src.name, src.url, { table: true })
      : escapeMarkdownTableCell(src.name);
    lines.push(
      `| \`${src.key}\` | \`${src.type}\` | ${titleCell} | ${escapeMarkdownTableCell(src.section)} | ${escapeMarkdownTableCell(src.appliesToVersion ?? '—')} | ${src.verifiedAt} |`
    );
  }
  lines.push('');

  return `${lines.join('\n')}`;
}

function renderEnglishRuleReference(details, indexRecord, data) {
  const lines = [];
  lines.push(GENERATED_MD_BANNER);
  lines.push('');
  lines.push(
    `# Rule Quick Reference (All ${indexRecord.totalRules} Active Rules — English Summary)`
  );
  lines.push('');
  lines.push(
    `> **Notice**: This document is an **English quick-reference summary index** generated from the authoritative Chinese rule sources in \`handbook/rules/\` (**Modern Frontend Guidelines, Lingxiao Edition v${data.handbookVersion}**, unreleased baseline). For the full English text of every rule, see [\`generated/handbook.en.md\`](./handbook.en.md). The Chinese text remains authoritative if the two ever disagree; the Chinese manual is [\`现代前端开发手册（凌霄版）.md\`](../%E7%8E%B0%E4%BB%A3%E5%89%8D%E7%AB%AF%E5%BC%80%E5%8F%91%E6%89%8B%E5%86%8C%EF%BC%88%E5%87%8C%E9%9C%84%E7%89%88%EF%BC%89.md).`
  );
  lines.push('');
  lines.push(
    'Pick a task in the [scenario guide](../site/en/scenarios.md), choose a [prompt](../skills/modern-frontend-guidelines/workflows.md), or select a summary below for the Chinese clause, examples and exceptions.'
  );
  lines.push('');
  const totalChapters = data.chaptersRegistry.chapters.length;
  const implementedChapters = data.chaptersRegistry.chapters.filter(
    (c) => c.status === 'implemented'
  );
  const plannedChapters = data.chaptersRegistry.chapters.filter((c) => c.status === 'planned');
  const implementedCodesEn = implementedChapters.map((c) => c.code).join(', ');

  lines.push(
    `- **Active Rules**: **${indexRecord.totalRules}** total (**${indexRecord.levelCounts['强制']} Mandatory**, **${indexRecord.levelCounts['推荐']} Recommended**, **${indexRecord.levelCounts['参考']} Reference**)`
  );
  if (plannedChapters.length === 0) {
    lines.push(
      `- **Chapter Progress**: **${implementedChapters.length}** of **${totalChapters}** chapters contain first-edition rules (**0** chapters remain empty; each chapter remains open for ongoing expansion — see [\`docs/roadmap.md\`](../docs/roadmap.md)).`
    );
  } else {
    lines.push(
      `- **Chapter Progress**: **${implementedChapters.length}** of **${totalChapters}** chapters contain initial rules (${implementedCodesEn}); **${plannedChapters.length}** chapters remain planned for subsequent phases (see [\`docs/roadmap.md\`](../docs/roadmap.md)).`
    );
  }
  lines.push('');
  lines.push(
    '| Rule ID | Level | Chapter | Domain | English Summary | Scope | Verification & Coverage |'
  );
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- |');

  for (const detail of details) {
    const levelEn = LEVEL_EN_MAP.get(detail.level);
    lines.push(
      `| \`${detail.id}\` | ${levelEn} | ${detail.chapter} | \`${detail.domain}\` | [${escapeMarkdownTableCell(detail.summaryEn)}](../现代前端开发手册（凌霄版）.md#${detail.id.toLowerCase()}) | ${escapeMarkdownTableCell(formatScopeSummaryEn(detail.scope))} | ${escapeMarkdownTableCell(formatPrimaryGateEn(detail.verification))} |`
    );
  }
  lines.push('');

  return `${lines.join('\n')}`;
}

function renderFullEnglishHandbook(details, indexRecord, data) {
  const lines = [];
  lines.push(GENERATED_MD_BANNER);
  lines.push('');
  lines.push('# Modern Frontend Guidelines (Lingxiao Edition) — Full English Text');
  lines.push('');
  lines.push(
    `> Version v${data.handbookVersion}. All ${indexRecord.totalRules} rules in full: requirements, rationale, positive and negative examples, exceptions, and verification boundaries. The Chinese text in \`handbook/rules/\` is authoritative; if the two ever disagree, the Chinese version wins. English sources live in \`handbook/rules-en/\`, one file per rule, checked for completeness on every build.`
  );
  lines.push('');
  let currentChapter = null;
  for (const detail of details) {
    if (detail.chapter !== currentChapter) {
      currentChapter = detail.chapter;
      const ch = data.chaptersRegistry.chapters.find((c) => c.code === currentChapter);
      lines.push(`# Chapter ${currentChapter} · ${ch ? ch.titleEn : ''}`);
      lines.push('');
    }
    const levelEn = LEVEL_EN_MAP.get(detail.level) ?? detail.level;
    lines.push(`## ${detail.id} · ${detail.titleEn} {#${detail.id.toLowerCase()}}`);
    lines.push('');
    lines.push(`**Level**: ${levelEn} · **Domain**: ${detail.domain}`);
    lines.push('');
    lines.push(detail.summaryEn);
    lines.push('');
    const body = data.englishBodies?.get(detail.id) ?? '';
    // Demote body H2 headings to H3 so they nest under the rule heading; leave code fences alone.
    let inFence = false;
    for (const line of body.split('\n')) {
      if (/^ {0,3}(```|~~~)/.test(line)) inFence = !inFence;
      lines.push(!inFence && line.startsWith('## ') ? `#${line}` : line);
    }
    lines.push('');
  }
  return `${lines.join('\n')}`;
}

function renderGateMatrix(details, data) {
  const lines = [];
  lines.push(GENERATED_MD_BANNER);
  lines.push('');
  lines.push(`# 自动化检查与人工评审映射表（v${data.handbookVersion}）`);
  lines.push('');
  lines.push(
    '本表由 `handbook/rules/` 唯一事实源自动生成，严格区分**已映射正式手册条款的检查器**与**需测试/人工兜底的覆盖边界**。工具中额外开启的基础规则见 [`docs/tooling-and-coverage.md`](../docs/tooling-and-coverage.md)，不计入正式手册条款数量。'
  );
  lines.push('');
  lines.push(
    '| 规则 ID | 等级 | 检查方式 | 覆盖程度 | 实际检查器与规则键 | 夹具与测试路径 | 覆盖边界说明 |'
  );
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- |');

  for (const detail of details) {
    const methods = detail.verification.methods.map((m) => `\`${m}\``).join(', ');
    const checkers =
      detail.verification.checkers.length > 0
        ? detail.verification.checkers
            .map((c) =>
              escapeMarkdownTableCell(
                `${c.tool}: \`${c.ruleKey}\` (${c.severity ?? 'error'}) (${c.configRef})`
              )
            )
            .join('<br>')
        : '无静态检查器（运行期测试 / 人工评审）';
    const evidencePaths = [...detail.verification.fixtures, ...detail.verification.tests];
    const evidenceText =
      evidencePaths.length > 0
        ? evidencePaths.map((p) => escapeMarkdownTableCell(`\`${p}\``)).join('<br>')
        : '人工核对交付报告与工作区证据';
    lines.push(
      `| \`${detail.id}\` | 【${detail.level}】 | ${methods} | ${COVERAGE_LABEL_ZH.get(detail.verification.coverage)} | ${checkers} | ${evidenceText} | ${escapeMarkdownTableCell(detail.verification.coverageSummary)} |`
    );
  }
  lines.push('');

  lines.push('## 人工评审要点汇总');
  lines.push('');
  for (const detail of details) {
    lines.push(`### ${detail.id}（${detail.titleZh}）`);
    lines.push('');
    for (const point of detail.verification.manualReviewPoints) {
      lines.push(`- ${point}`);
    }
    lines.push('');
  }

  return `${lines.join('\n')}`;
}

function assertDerivedBusinessLength(value, minLength, contextLabel) {
  if (typeof value !== 'string') {
    throw new Error(`Generated contract field ${contextLabel} must be a string`);
  }
  const check = checkContractStringLength(value, minLength);
  if (!check.ok) {
    throw new Error(
      `Generated contract field ${contextLabel} failed Unicode business length (${check.reason}): raw=${check.rawCodePoints}, trimmed=${check.trimmedCodePoints}, min=${minLength}`
    );
  }
}

function assertDerivedControlledEnum(value, allowedSet, contextLabel) {
  assertDerivedBusinessLength(value, 1, contextLabel);
  if (allowedSet && !allowedSet.has(value)) {
    throw new Error(
      `Generated contract field ${contextLabel} has illegal enum value "${value}" (allowed: ${[...allowedSet].join(', ')})`
    );
  }
}

/**
 * 复核派生详情中所有受运行时 assertNonEmptyString 及受控枚举约束的字段
 * （防止校验完成后直接篡改内存对象导致写出运行时拒绝的产物）。
 */
function assertDerivedDetailNonWhitespaceFields(detail, controlledEnums) {
  const prefix = `detail(${detail.id})`;

  if (!Array.isArray(detail.scope.hosts) || detail.scope.hosts.length === 0) {
    throw new Error(`Generated contract field ${prefix}.scope.hosts must be a non-empty array`);
  }
  detail.scope.hosts.forEach((host, idx) => {
    assertDerivedControlledEnum(host, controlledEnums?.hosts, `${prefix}.scope.hosts[${idx}]`);
  });

  if (!Array.isArray(detail.scope.phases) || detail.scope.phases.length === 0) {
    throw new Error(`Generated contract field ${prefix}.scope.phases must be a non-empty array`);
  }
  detail.scope.phases.forEach((phase, idx) => {
    assertDerivedControlledEnum(phase, controlledEnums?.phases, `${prefix}.scope.phases[${idx}]`);
  });

  if (!Array.isArray(detail.scope.languages) || detail.scope.languages.length === 0) {
    throw new Error(`Generated contract field ${prefix}.scope.languages must be a non-empty array`);
  }
  detail.scope.languages.forEach((lang, idx) => {
    assertDerivedControlledEnum(
      lang,
      controlledEnums?.languages,
      `${prefix}.scope.languages[${idx}]`
    );
  });

  if (detail.scope.languageVersion !== undefined) {
    assertDerivedBusinessLength(detail.scope.languageVersion, 1, `${prefix}.scope.languageVersion`);
  }
  if (detail.scope.browserBaseline !== undefined) {
    assertDerivedBusinessLength(detail.scope.browserBaseline, 1, `${prefix}.scope.browserBaseline`);
  }
  detail.scope.scenarios.forEach((sc, idx) => {
    assertDerivedBusinessLength(sc, 1, `${prefix}.scope.scenarios[${idx}]`);
  });
  for (const fwKey of ['frameworks', 'metaFrameworks']) {
    detail.scope[fwKey].forEach((fw, idx) => {
      assertDerivedBusinessLength(fw.name, 1, `${prefix}.scope.${fwKey}[${idx}].name`);
      if (fw.version !== undefined) {
        assertDerivedBusinessLength(fw.version, 1, `${prefix}.scope.${fwKey}[${idx}].version`);
      }
    });
  }

  assertDerivedBusinessLength(detail.exceptions.summary, 1, `${prefix}.exceptions.summary`);
  assertDerivedBusinessLength(
    detail.exceptions.approvalAndVerification,
    1,
    `${prefix}.exceptions.approvalAndVerification`
  );
  detail.exceptions.conditions.forEach((cond, idx) => {
    assertDerivedBusinessLength(cond, 1, `${prefix}.exceptions.conditions[${idx}]`);
  });

  detail.verification.methods.forEach((method, idx) => {
    assertDerivedControlledEnum(
      method,
      controlledEnums?.methods,
      `${prefix}.verification.methods[${idx}]`
    );
  });
  assertDerivedControlledEnum(
    detail.verification.coverage,
    controlledEnums?.coverages,
    `${prefix}.verification.coverage`
  );
  assertDerivedBusinessLength(
    detail.verification.coverageSummary,
    1,
    `${prefix}.verification.coverageSummary`
  );
  detail.verification.checkers.forEach((checker, cIdx) => {
    const cPrefix = `${prefix}.verification.checkers[${cIdx}]`;
    assertDerivedControlledEnum(checker.tool, controlledEnums?.checkerTools, `${cPrefix}.tool`);
    assertDerivedBusinessLength(checker.ruleKey, 1, `${cPrefix}.ruleKey`);
    assertDerivedBusinessLength(checker.configRef, 1, `${cPrefix}.configRef`);
    if (checker.optionsSummary !== undefined) {
      assertDerivedBusinessLength(checker.optionsSummary, 1, `${cPrefix}.optionsSummary`);
    }
    if (Array.isArray(checker.targetPaths)) {
      checker.targetPaths.forEach((targetPath, tIdx) => {
        assertDerivedBusinessLength(targetPath, 1, `${cPrefix}.targetPaths[${tIdx}]`);
      });
    }
  });
  detail.verification.fixtures.forEach((fixtureRef, idx) => {
    assertDerivedBusinessLength(fixtureRef, 1, `${prefix}.verification.fixtures[${idx}]`);
  });
  detail.verification.tests.forEach((testRef, idx) => {
    assertDerivedBusinessLength(testRef, 1, `${prefix}.verification.tests[${idx}]`);
  });
  detail.verification.manualReviewPoints.forEach((point, idx) => {
    assertDerivedBusinessLength(point, 1, `${prefix}.verification.manualReviewPoints[${idx}]`);
  });

  detail.sources.forEach((src, sIdx) => {
    const sPrefix = `${prefix}.sources[${sIdx}]`;
    assertDerivedBusinessLength(src.key, 1, `${sPrefix}.key`);
    assertDerivedControlledEnum(src.type, controlledEnums?.sourceTypes, `${sPrefix}.type`);
    assertDerivedBusinessLength(src.name, 1, `${sPrefix}.name`);
    if (src.url !== null) {
      assertDerivedBusinessLength(src.url, 1, `${sPrefix}.url`);
    }
    assertDerivedBusinessLength(src.section, 1, `${sPrefix}.section`);
    if (src.appliesToVersion !== null) {
      assertDerivedBusinessLength(src.appliesToVersion, 1, `${sPrefix}.appliesToVersion`);
    }
    assertDerivedBusinessLength(src.verifiedAt, 1, `${sPrefix}.verifiedAt`);
    assertDerivedBusinessLength(src.basis, 1, `${sPrefix}.basis`);
    assertDerivedBusinessLength(src.boundary, 1, `${sPrefix}.boundary`);
  });
}

const SKILL_SLICE_DEFS = [
  {
    file: '01-foundations-html-css.md',
    title: '01-03 通用编程、语义 HTML 与现代 CSS',
    chapters: ['01', '02', '03']
  },
  {
    file: '02-javascript-typescript.md',
    title: '04-05 JavaScript 现代运行机制与 TypeScript 类型工程',
    chapters: ['04', '05']
  },
  {
    file: '03-components-react.md',
    title: '06-07 组件数据流与 React 专项',
    chapters: ['06', '07']
  },
  {
    file: '04-vue-angular-svelte.md',
    title: '08-10 Vue、Angular 与 Svelte 专项',
    chapters: ['08', '09', '10']
  },
  {
    file: '05-ssr-meta-frameworks.md',
    title: '11 Next.js、Nuxt、SvelteKit 与 SSR 专项',
    chapters: ['11']
  },
  {
    file: '06-api-async.md',
    title: '12 网络请求、API 契约与异步竞态治理',
    chapters: ['12']
  },
  {
    file: '07-ux-a11y.md',
    title: '13 UI 交互、表单、可访问性与动效',
    chapters: ['13']
  },
  {
    file: '08-perf-security.md',
    title: '14-15 浏览器性能、资源生命周期与前端安全编码',
    chapters: ['14', '15']
  },
  {
    file: '09-engineering-architecture.md',
    title: '16-17 前端工程环境、依赖治理与大型项目架构',
    chapters: ['16', '17']
  },
  {
    file: '10-testing-ai-gates.md',
    title: '18-20 自动化测试、AI 智能体协同与质量门禁',
    chapters: ['18', '19', '20']
  }
];

function renderSkillReferenceSlice(sliceDef, details, data) {
  const chapterSet = new Set(sliceDef.chapters);
  const chapterMap = new Map(data.chaptersRegistry.chapters.map((c) => [c.code, c]));
  const sliceRules = details.filter((d) => chapterSet.has(d.chapter));

  const lines = [];
  lines.push(GENERATED_MD_BANNER);
  lines.push('');
  lines.push(`# ${sliceDef.title}`);
  lines.push('');
  lines.push(
    `> 本切片由《现代前端开发手册（凌霄版）v${data.handbookVersion}》唯一事实源自动生成，可完全离线使用。本文件共收录 **${sliceRules.length}** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。`
  );
  lines.push('');
  lines.push('| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |');
  lines.push('| :--- | :--- | :--- | :--- | :--- |');
  for (const d of sliceRules) {
    lines.push(
      `| \`${d.id}\` | 【${d.level}】 | ${d.chapter} | ${escapeMarkdownTableCell(d.titleZh)} | ${escapeMarkdownTableCell(formatPrimaryGateZh(d.verification))} |`
    );
  }
  lines.push('');

  for (const chCode of sliceDef.chapters) {
    const ch = chapterMap.get(chCode);
    const chRules = sliceRules.filter((d) => d.chapter === chCode);
    if (!ch || chRules.length === 0) continue;

    lines.push(`## 第 ${ch.code} 章 ${escapeMarkdownInlineText(ch.titleZh)}`);
    lines.push('');

    for (const detail of chRules) {
      lines.push(`<a id="${detail.id.toLowerCase()}"></a>`, '');
      lines.push(`### ${detail.id}【${detail.level}】${escapeMarkdownInlineText(detail.titleZh)}`);
      lines.push('');
      lines.push(`- **English**: ${escapeMarkdownInlineText(detail.titleEn)}`);
      lines.push(`- **Summary**: ${escapeMarkdownInlineText(detail.summaryEn)}`);
      lines.push(
        `- **适用作用域**：${escapeMarkdownInlineText(formatScopeSummaryZh(detail.scope))}`
      );
      lines.push(
        `- **验证与门禁**：${escapeMarkdownInlineText(formatPrimaryGateZh(detail.verification))}（${COVERAGE_LABEL_ZH.get(detail.verification.coverage)}）`
      );
      if (detail.relatedRules.length > 0) {
        lines.push(`- **关联规则**：${detail.relatedRules.map((id) => `\`${id}\``).join('、')}`);
      }
      lines.push('');
      lines.push('#### 正文规定');
      lines.push('');
      lines.push(nestSection(detail.sections.specification, 4));
      lines.push('');
      lines.push('#### 原因与典型错误后果', '', nestSection(detail.sections.rationale, 4), '');
      lines.push('#### 正例');
      lines.push('');
      lines.push(nestSection(detail.sections.compliantExamples, 4));
      lines.push('');
      lines.push('#### 反例');
      lines.push('');
      lines.push(nestSection(detail.sections.nonCompliantExamples, 4));
      lines.push('');
      lines.push('#### 例外与检查边界');
      lines.push('');
      lines.push(nestSection(detail.sections.exceptionsDetail, 4));
      lines.push('');
      lines.push(nestSection(detail.sections.verificationBoundary, 4));
      lines.push('');
      lines.push('#### 依据与边界', '');
      for (const src of detail.sources) {
        lines.push(
          `- ${src.type} · ${escapeMarkdownInlineText(src.name)}（${src.verifiedAt}）。${escapeMarkdownInlineText(src.basis)} ${escapeMarkdownInlineText(src.boundary)}`
        );
      }
      lines.push('', '#### 人工评审要点');
      lines.push('');
      for (const point of detail.verification.manualReviewPoints) {
        lines.push(`- ${point}`);
      }
      lines.push('');
      lines.push('---');
      lines.push('');
    }
  }

  return `${lines.join('\n')}`;
}

function renderSkillGateDictionary(details, indexRecord, data) {
  const indexById = new Map(indexRecord.rules.map((rule) => [rule.id, rule]));
  const lines = [];
  lines.push(GENERATED_MD_BANNER);
  lines.push('');
  lines.push(`# 全量规则与可执行门禁离线速查字典（共 ${indexRecord.totalRules} 条）`);
  lines.push('');
  lines.push(
    `> 自动生成自《现代前端开发手册（凌霄版）v${data.handbookVersion}》唯一事实源（【强制】${indexRecord.levelCounts['强制']}、【推荐】${indexRecord.levelCounts['推荐']}、【参考】${indexRecord.levelCounts['参考']}）。仅搜索命中行并打开单条规则卡，禁止逐行通读此表。返回主入口见 [SKILL.md](../SKILL.md)。`
  );
  lines.push('');
  lines.push('| 规则 ID | 等级 | 中文标题 | 检查方式与规则键 | 任务信号 | 单条规则 |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');

  for (const detail of details) {
    const cardTarget = `../rules/${detail.id}.md`;
    const indexedRule = indexById.get(detail.id);
    if (!indexedRule) throw new Error(`Missing indexed rule ${detail.id}`);
    const signals = [
      ...new Set([
        ...indexedRule.keywordsZh,
        ...indexedRule.keywordsEn,
        ...detail.scope.scenarios,
        ...(codeSignals[detail.id] ?? [])
      ])
    ]
      .map((term) => escapeMarkdownTableCell(term))
      .join(' · ');
    lines.push(
      `| \`${detail.id}\` | 【${detail.level}】 | ${escapeMarkdownTableCell(detail.titleZh)} | ${escapeMarkdownTableCell(formatPrimaryGateZh(detail.verification))} | ${signals} | [单条卡片](${cardTarget}) |`
    );
  }
  // 业务信号已在同一行映射，避免重复第二份索引把使用者引回整章切片。
  lines.push('');
  return `${lines.join('\n')}`;
}

export const codeSignals = {
  'FE-API-001': ['fetch', 'Content-Type', 'response.ok', 'JSON.parse'],
  'FE-API-002': ['Idempotency-Key', 'isSubmitting'],
  'FE-API-007': ['FormData', 'multipart/form-data'],
  'FE-UX-002': ['requestSubmit', 'aria-invalid', 'isSubmitting'],
  'FE-REACT-003': ['useEffect', 'cleanup'],
  'FE-REACT-007': ['useEffect', 'exhaustive-deps', 'cleanup'],
  'FE-VUE-002': ['onWatcherCleanup', 'watchEffect', 'onCleanup'],
  'FE-ANG-002': ['DestroyRef', 'takeUntilDestroyed'],
  'FE-ANG-006': ['strictTemplates', 'strictInjectionParameters'],
  'FE-SVELTE-002': ['$effect', 'onDestroy'],
  'FE-SSR-001': ['SSR'],
  'FE-SSR-008': ['hydrateRoot', 'Math.random', 'Date.now'],
  'FE-SSR-002': ['App Router', 'use client'],
  'FE-SSR-003': ['useAsyncData', 'useFetch'],
  'FE-SSR-004': ['+page.server', 'event.locals'],
  'FE-TS-001': ['Promise', 'void'],
  'FE-TS-002': ['unknown', 'any'],
  'FE-GEN-001': ['||', '??', 'undefined'],
  'FE-A11Y-001': ['role="dialog"', 'aria-modal', 'Escape', 'focus()', 'tabindex'],
  'FE-A11Y-002': ['aria-live', 'role="status"', 'aria-busy'],
  'FE-A11Y-004': ['role="combobox"', 'aria-expanded', 'aria-activedescendant'],
  'FE-A11Y-005': ['role="tablist"', 'role="tab"', 'aria-selected'],
  'FE-A11Y-006': ['aria-pressed', 'contrast', 'prefers-color-scheme'],
  'FE-A11Y-007': ['inputmode', 'virtual keyboard', 'touch target'],
  'FE-A11Y-008': ['drawer', 'inert', 'tabindex'],
  'FE-API-008': [
    'URL.createObjectURL',
    'createObjectURL',
    'URL.revokeObjectURL',
    'revokeObjectURL',
    'download'
  ],
  'FE-ASYNC-001': ['AbortController', 'AbortSignal', 'requestId'],
  'FE-CSS-002': ['@media', 'min-width', 'max-width', 'overflow-x'],
  // overflow:hidden 祖先裁剪浮层是 CSS-005 的核心信号；lookup 对泛词 overflow 限分，
  // 单查 overflow 仍由 CSS-004 的精确关键词胜出，带浮层语境时 CSS-005 靠共现胜出。
  'FE-CSS-005': ['overflow'],
  // lookup 分词会剥掉 !，裸 important 与 !important 都登记，单查 important 也能命中。
  'FE-CSS-008': ['!important', 'important', '@layer'],
  'FE-JS-008': ['==', 'eqeqeq'],
  'FE-JS-009': ['Promise.all', 'Promise.allSettled'],
  'FE-A11Y-009': ['prefers-reduced-motion'],
  'FE-SEC-008': ['target="_blank"', 'noopener'],
  // lookup 分词会剥掉 []，裸 REDACTED 与 [REDACTED] 都登记。
  'FE-SEC-009': ['Authorization', '[REDACTED]', 'REDACTED'],
  'FE-UX-009': ['scrollRestoration'],
  'FE-HTML-001': ['<button', 'type="button"', 'form'],
  'FE-HTML-005': ['closest(', 'addEventListener', 'aria-pressed'],
  'FE-HTML-006': ['<form', 'requestSubmit', 'submit'],
  'FE-JS-003': ['setInterval', 'setTimeout', 'clearInterval', 'clearTimeout'],
  'FE-PERF-003': [
    'addEventListener',
    'removeEventListener',
    'onUnmounted',
    'setInterval',
    'setTimeout',
    'clearInterval',
    'clearTimeout',
    'IntersectionObserver',
    'ResizeObserver',
    'disconnect'
  ],
  'FE-PERF-004': ['loading="lazy"', 'fetchpriority'],
  'FE-REACT-002': ['useEffect', 'useMemo', 'useCallback'],
  'FE-SEC-001': ['innerHTML', 'dangerouslySetInnerHTML', 'v-html'],
  'FE-UX-001': ['disabled', 'isSubmitting', 'pending']
};

function renderSkillRuleCard(detail, data) {
  const slice = SKILL_SLICE_DEFS.find((candidate) => candidate.chapters.includes(detail.chapter));
  if (!slice) throw new Error(`No skill slice registered for chapter ${detail.chapter}`);
  // Keep repository-specific contracts and oversized clauses in the explicitly
  // linked source section. Short, portable specifications travel verbatim so a
  // card reader cannot miss a numbered obligation that happened to be split into
  // a list.
  const portable = (line) =>
    !/(?:本仓|本手册|本项目|样板|Rule Explorer|rule-explorer|index\.json|no-store|(?:examples|tests|scripts|generated|fixtures|schemas|handbook)\/|verify:|eslint\.config\.mjs|\.test\.ts|\.spec\.ts|lx-engineering-policy)/iu.test(
      line
    );
  const body = detail.sections.specification.trim();
  const paragraphs = body.split(/\n\s*\n/).map((p) => p.trim());
  const requirements = [];
  for (const paragraph of paragraphs) {
    if (/^(?:例如，|举例|\*\*开发、审核与验收。)/u.test(paragraph)) continue;
    if (!portable(paragraph) || /[\n]|^(?:#|>|[-*] |\d+\. |```|~~~)|[：:]$/u.test(paragraph))
      continue;
    if (Buffer.byteLength([...requirements, paragraph].join('\n\n')) > 950) break;
    requirements.push(paragraph);
    if (requirements.length === 2) break;
  }
  // Never infer completeness from a paragraph count. Short portable requirements
  // can travel verbatim, including lists. Otherwise require the linked specification.
  const mandatory = detail.level === '强制';
  const complete =
    portable(body) &&
    Buffer.byteLength(body) <= 2_000 &&
    !/^(?: {0,3}(?:#|>|\x60{3,}|~{3,}))|^\*\*开发、审核与验收。/mu.test(body);
  const needsBody = mandatory && !complete;
  const incompleteExcerptNotice =
    !mandatory && !complete
      ? '**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开'
      : '';
  const link =
    '[' + detail.id + ' 原条款](../references/' + slice.file + '#' + detail.id.toLowerCase() + ')';
  const reason = /^\s*(?:[-*]|\d+\.)\s+/mu.test(body) ? '原条款另有列表要求' : '本卡未收全正文';
  const excerpt = complete ? body : requirements.join('\n\n');
  const checks = detail.verification.manualReviewPoints.filter(portable).slice(0, 3);
  const exceptions = detail.exceptions;
  const exceptionSummary = portable(exceptions.summary)
    ? exceptions.summary
    : '按原条款逐项核对适用条件和审批要求。';
  const heading = escapeMarkdownInlineText(detail.titleZh);
  return [
    `# ${detail.id} · ${escapeMarkdownInlineText(detail.titleEn)}`,
    '',
    `**执行摘要** ${heading}${/[。！？]$/u.test(heading) ? '' : '。'}`,
    '',
    `> v${data.handbookVersion} · 【${detail.level}】 · ${escapeMarkdownInlineText(detail.summaryEn)}`,
    '',
    `**适用** ${escapeMarkdownInlineText(formatSkillScope(detail.scope).replace(/；本仓[^；]*/gu, ''))}`,
    '',
    `**场景信号** ${detail.scope.scenarios.map((scenario) => escapeMarkdownInlineText(scenario.replaceAll('（handbook/）', ''))).join('；')}`,
    '',
    ...(needsBody
      ? [
          '**必读正文** ' +
            reason +
            '。执行或审核前必须提取' +
            link +
            '的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec ' +
            detail.id +
            '`。',
          ''
        ]
      : []),
    ...(incompleteExcerptNotice
      ? [incompleteExcerptNotice + link + '，不要仅凭本卡摘录作出结论。', '']
      : []),
    ...(excerpt ? [complete ? '## 正文规定' : '## 执行要求摘录', '', excerpt, ''] : []),
    '## 验证方法',
    '',
    `${escapeMarkdownInlineText(formatPrimaryGateZh(detail.verification))} · ${COVERAGE_LABEL_ZH.get(detail.verification.coverage)}`,
    '',
    ...checks.map((point) => `- ${escapeMarkdownInlineText(point)}`),
    ...(checks.length ? [''] : []),
    `**例外** ${escapeMarkdownInlineText(exceptionSummary)}`,
    '',
    `**关联规则** ${detail.relatedRules.map((id) => `[${id}](./${id}.md)`).join('、') || '无'}`,
    '',
    needsBody
      ? '按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。'
      : '按手册自动生成。涉及例外、未列条件或证据时，只查' + link + '，读到下一条规则前停止。',
    ''
  ].join('\n');
}

function renderSkillSignalRouter(details, indexRecord, data) {
  const keywordsById = new Map(indexRecord.rules.map((item) => [item.id, item]));
  const rules = details.map((detail) => {
    const keywords = keywordsById.get(detail.id);
    return {
      id: detail.id,
      titleZh: detail.titleZh,
      titleEn: detail.titleEn,
      level: detail.level,
      codeSignals: codeSignals[detail.id] ?? [],
      keywordsZh: [...keywords.keywordsZh],
      keywordsEn: [...keywords.keywordsEn],
      scope: {
        hosts: [...detail.scope.hosts],
        phases: [...detail.scope.phases],
        languages: [...detail.scope.languages],
        ...(detail.scope.languageVersion ? { languageVersion: detail.scope.languageVersion } : {}),
        ...(detail.scope.browserBaseline ? { browserBaseline: detail.scope.browserBaseline } : {}),
        frameworks: detail.scope.frameworks.map((item) => ({ ...item })),
        metaFrameworks: detail.scope.metaFrameworks.map((item) => ({ ...item })),
        scenarios: [...detail.scope.scenarios]
      },
      detailPath: `../rules/${detail.id}.md`,
      detailPathBase: 'relative to references/00-signal-router.json'
    };
  });

  return `${JSON.stringify(
    {
      generatedBy: GENERATED_BY,
      handbookVersion: data.handbookVersion,
      totalRules: indexRecord.totalRules,
      usage: {
        purpose:
          'Candidate discovery from task wording, manually mapped code observations, framework, version, runtime and phase.',
        limits:
          'A matching keyword or scenario is not proof that a rule applies. Confirm the full rule scope and exceptions before applying it. Rules absent from a keyword match may still apply through project contracts or related behavior.',
        loading:
          'Do not read this whole file or the whole dictionary. Query the router with a script and print only matching records. Open only the matched single-rule detail file first. Read neighboring rules only when the current rule explicitly requires them or the task evidence reaches their scope.'
      },
      rules
    },
    null,
    2
  )}\n`;
}

function escapeVitePressInlineText(text) {
  return escapeMarkdownInlineText(text, { vitePress: true });
}

function renderSiteOverview(details, indexRecord, data) {
  const countByChapter = new Map();
  for (const d of details) {
    countByChapter.set(d.chapter, (countByChapter.get(d.chapter) ?? 0) + 1);
  }
  const sourceStats = summarizeSources(data.sourcesRegistry.sources);

  const lines = [];
  lines.push('---');
  lines.push('title: 手册总览与凡例');
  lines.push(
    `description: 现代前端开发手册（凌霄版）${data.chaptersRegistry.chapters.length} 章 ${indexRecord.totalRules} 条正式规则总览、三级约束、多维作用域与冲突裁决原则。`
  );
  lines.push('---');
  lines.push('');
  lines.push(GENERATED_MD_BANNER);
  lines.push('');
  lines.push('# 手册总览与二十章导航');
  lines.push('');
  lines.push(
    '按[场景与验收清单](../scenarios)选择任务，或使用 [AI 任务提示词](../ai-and-skills)。检索支持完整编号 `FE-ASYNC-001` 和紧凑写法 `feasync001`。'
  );
  lines.push('');
  lines.push(
    `《现代前端开发手册（凌霄版）》（Modern Frontend Guidelines \`v${data.handbookVersion}\`，尚未正式发布）以 \`handbook/\` 为唯一规则事实源，当前共收录 **${indexRecord.totalRules}** 条生效规则（**【强制】${indexRecord.levelCounts['强制']} 条**、**【推荐】${indexRecord.levelCounts['推荐']} 条**、**【参考】${indexRecord.levelCounts['参考']} 条**），覆盖全部 **${data.chaptersRegistry.chapters.length}** 个正式章节与 **${sourceStats.total}** 条来源登记（含 **${sourceStats.external}** 条外部资料登记与 **${sourceStats.internalLx}** 条凌霄版自主工程决策 \`LX\`）。`
  );
  lines.push('');
  lines.push('## 三级约束与冲突裁决');
  lines.push('');
  lines.push(
    '- **【强制】**：在适用作用域内必须遵守；确有规范内例外前提时，须补充测试与评审留痕。'
  );
  lines.push('- **【推荐】**：新增代码默认采用，合理偏离须说明架构或业务权衡。');
  lines.push('- **【参考】**：按团队阶段与项目规模可选采纳，不得直接设为默认硬阻断。');
  lines.push(
    '- **约束等级与静态工具能力解耦**：缺少静态 linter 覆盖的【强制】条款仍由运行时测试、浏览器实测与人工评审共同守卫。'
  );
  lines.push(
    '- **作用域裁决**：跨维度取交集、同维度取并集；未知目标环境不得假定最高语言或浏览器版本；框架契约不得突破安全与无障碍红线。'
  );
  lines.push('');
  lines.push('## 二十章正文导航');
  lines.push('');
  lines.push('| 章节 | 中文标题 | 英文标题 | 正式规则数 | 入口 |');
  lines.push('| :--- | :--- | :--- | :--- | :--- |');

  for (const ch of data.chaptersRegistry.chapters) {
    const count = countByChapter.get(ch.code) ?? 0;
    lines.push(
      `| 第 ${ch.code} 章 | ${ch.titleZh} | ${ch.titleEn} | ${count} | [阅读本章](./ch${ch.code}) |`
    );
  }
  lines.push('');
  lines.push(
    '另可查阅 [可执行门禁映射与来源登记表](./appendix-gates) 以及 [English Quick Reference](../en/rule-reference)。'
  );
  lines.push('');
  return `${lines.join('\n')}`;
}

function renderSiteChapterPage(chapter, chapterRules, ruleToChapter, keywordsByRuleId, data) {
  const lines = [];
  lines.push('---');
  lines.push(`title: '第 ${chapter.code} 章 ${chapter.titleZh}'`);
  lines.push(`description: '${chapter.titleEn.replace(/'/g, "''")}'`);
  lines.push('---');
  lines.push('');
  lines.push(GENERATED_MD_BANNER);
  lines.push('');
  lines.push(`# 第 ${chapter.code} 章 ${escapeVitePressInlineText(chapter.titleZh)}`);
  lines.push('');
  lines.push(
    `> ${escapeVitePressInlineText(chapter.summaryZh)} · 共 ${chapterRules.length} 条 · v${data.handbookVersion} · [全部章节](./overview)`
  );
  lines.push('');
  lines.push('| 规则 ID | 约束等级 | 规则标题 | 检查方式与工具键 |');
  lines.push('| :--- | :--- | :--- | :--- |');
  for (const detail of chapterRules) {
    const anchor = detail.id.toLowerCase();
    lines.push(
      `| [\`${detail.id}\`](#${anchor}) | 【${detail.level}】 | ${escapeMarkdownTableCell(detail.titleZh, { vitePress: true })} | ${escapeMarkdownTableCell(formatPrimaryGateZh(detail.verification), { vitePress: true })} |`
    );
  }
  lines.push('');

  for (const detail of chapterRules) {
    const anchor = detail.id.toLowerCase();
    const compactId = detail.id.replace(/-/g, '').toLowerCase();
    const checkerKeys = detail.verification.checkers.map((c) => `\`${c.ruleKey}\``);
    const ruleKeywords = keywordsByRuleId.get(detail.id);
    const allKeywords = [...(ruleKeywords?.zh ?? []), ...(ruleKeywords?.en ?? [])];

    lines.push(
      `## ${detail.id}【${detail.level}】${escapeVitePressInlineText(detail.titleZh)} {#${anchor}}`
    );
    lines.push('');
    lines.push(`> ${escapeVitePressInlineText(detail.scope.scenarios[0])}`, '');
    lines.push(nestSection(detail.sections.specification, 3), '');
    lines.push('::: details 适用范围、英文摘要与验证方式', '');
    lines.push(`- **英文标题**：${escapeVitePressInlineText(detail.titleEn)}`);
    lines.push(`- **英文摘要**：${escapeVitePressInlineText(detail.summaryEn)}`);
    lines.push(
      `- **规则标识**：\`${detail.id}\`（简写索引：\`${compactId}\`） | **领域**：\`${detail.domain}\`（${escapeVitePressInlineText(detail.domainNameZh)}） | **状态**：\`${detail.status}\` | **引入版本**：\`${detail.introducedIn}\``
    );
    lines.push(
      `- **适用作用域**：${escapeVitePressInlineText(formatScopeSummaryZh(detail.scope))}`
    );
    lines.push(
      `- **验证与覆盖**：${escapeVitePressInlineText(formatPrimaryGateZh(detail.verification))} | **覆盖程度**：${COVERAGE_LABEL_ZH.get(detail.verification.coverage)}`
    );
    if (checkerKeys.length > 0) {
      lines.push(`- **已映射工具规则键**：${checkerKeys.join('、')}`);
    }
    if (allKeywords.length > 0) {
      lines.push(
        `- **检索关键词**：${allKeywords.map((kw) => escapeVitePressInlineText(kw)).join(' · ')}`
      );
    }
    lines.push('');
    lines.push(':::', '');
    lines.push('### 原因与典型错误后果');
    lines.push('');
    lines.push(nestSection(detail.sections.rationale, 3));
    lines.push('');
    lines.push('### 正例');
    lines.push('');
    lines.push(nestSection(detail.sections.compliantExamples, 3));
    lines.push('');
    lines.push('### 反例');
    lines.push('');
    lines.push(nestSection(detail.sections.nonCompliantExamples, 3));
    lines.push('');
    lines.push('### 例外与不适用条件');
    lines.push('');
    lines.push(nestSection(detail.sections.exceptionsDetail, 3));
    lines.push('');
    lines.push('### 检查方式与覆盖边界');
    lines.push('');
    lines.push(nestSection(detail.sections.verificationBoundary, 3));
    lines.push('');
    lines.push('::: details 来源依据与边界');
    lines.push('');
    for (const src of detail.sources) {
      const refLink = src.url
        ? formatMarkdownLink(src.name, src.url, { vitePress: true })
        : escapeVitePressInlineText(src.name);
      const verText = src.appliesToVersion
        ? `（适用版本：${escapeVitePressInlineText(src.appliesToVersion)}；核验日期：${src.verifiedAt}）`
        : `（核验日期：${src.verifiedAt}）`;
      lines.push(
        `- **\`[${src.type}]\`** ${refLink}${verText} — **章节/定位**：${escapeVitePressInlineText(src.section)}。**采用依据**：${escapeVitePressInlineText(src.basis)}**边界**：${escapeVitePressInlineText(src.boundary)}`
      );
    }
    lines.push('');
    lines.push(':::', '');
    if (detail.relatedRules.length) {
      lines.push(
        '继续阅读 · ' +
          detail.relatedRules
            .map((id) => `[${id}](./ch${ruleToChapter.get(id)}#${id.toLowerCase()})`)
            .join(' · '),
        ''
      );
    }
    lines.push('---');
    lines.push('');
  }

  return `${lines.join('\n')}`;
}

function renderSiteAppendixGates(details, data) {
  const sourceStats = summarizeSources(data.sourcesRegistry.sources);
  const lines = [];
  lines.push('---');
  lines.push('title: 可执行门禁映射与来源登记');
  lines.push(
    `description: 全部 ${details.length} 条正式规则的静态检查器、夹具、测试覆盖边界与 ${sourceStats.total} 条来源登记（含 ${sourceStats.external} 条外部资料与 ${sourceStats.internalLx} 条内部决策 LX）。`
  );
  lines.push('---');
  lines.push('');
  lines.push(GENERATED_MD_BANNER);
  lines.push('');
  lines.push(`# 可执行规则字典、自动化质量门禁与来源登记（v${data.handbookVersion}）`);
  lines.push('');
  lines.push(`## 一、可执行规则与自动化门禁映射表（共 ${details.length} 条）`);
  lines.push('');
  lines.push('| 规则 ID | 等级 | 章节 | 检查方式 | 覆盖程度 | 实际检查器与规则键 | 覆盖边界摘要 |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- |');

  for (const detail of details) {
    const anchor = detail.id.toLowerCase();
    const methods = detail.verification.methods.map((m) => `\`${m}\``).join(', ');
    const checkers =
      detail.verification.checkers.length > 0
        ? detail.verification.checkers
            .map((c) =>
              escapeMarkdownTableCell(`${c.tool}: \`${c.ruleKey}\` (${c.severity ?? 'error'})`, {
                vitePress: true
              })
            )
            .join('<br>')
        : '运行期测试 / 人工评审';
    lines.push(
      `| [\`${detail.id}\`](./ch${detail.chapter}#${anchor}) | 【${detail.level}】 | 第 ${detail.chapter} 章 | ${methods} | ${COVERAGE_LABEL_ZH.get(detail.verification.coverage)} | ${checkers} | ${escapeMarkdownTableCell(detail.verification.coverageSummary, { vitePress: true })} |`
    );
  }
  lines.push('');
  lines.push(
    `## 二、规范来源登记表（共 ${sourceStats.total} 条：外部登记 ${sourceStats.external} 条 + 内部工程决策 LX ${sourceStats.internalLx} 条）`
  );
  lines.push('');
  lines.push(
    `分类统计：\`STANDARD\` ${sourceStats.byType.STANDARD} · \`FRAMEWORK\` ${sourceStats.byType.FRAMEWORK} · \`OFFICIAL\` ${sourceStats.byType.OFFICIAL} · \`TOOL\` ${sourceStats.byType.TOOL} · \`INDUSTRY\` ${sourceStats.byType.INDUSTRY} · \`LX\` ${sourceStats.byType.LX}（\`LX\` 为凌霄版自主工程决策，\`url\` 为 \`null\`）。`
  );
  lines.push('');
  lines.push('| 来源键 | 类型 | 名称与官方入口 | 定位章节 | 适用版本 | 核验日期 |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const src of data.sourcesRegistry.sources) {
    const titleCell = src.url
      ? formatMarkdownLink(src.name, src.url, { table: true, vitePress: true })
      : escapeMarkdownTableCell(src.name, { vitePress: true });
    lines.push(
      `| \`${src.key}\` | \`${src.type}\` | ${titleCell} | ${escapeMarkdownTableCell(src.section, { vitePress: true })} | ${escapeMarkdownTableCell(src.appliesToVersion ?? '—', { vitePress: true })} | ${src.verifiedAt} |`
    );
  }
  lines.push('');
  return `${lines.join('\n')}`;
}

function renderSiteEnglishRuleReference(details, indexRecord, keywordsByRuleId, data) {
  const totalChapters = data.chaptersRegistry.chapters.length;
  const firstCode = data.chaptersRegistry.chapters[0]?.code ?? '01';
  const lastCode = data.chaptersRegistry.chapters[totalChapters - 1]?.code ?? '20';
  const sourceStats = summarizeSources(data.sourcesRegistry.sources);
  const lines = [];
  lines.push('---');
  lines.push(`title: 'Rule Quick Reference (${indexRecord.totalRules} Rules)'`);
  lines.push(
    `description: English quick-reference index of all ${indexRecord.totalRules} active rules across ${totalChapters} chapters of Modern Frontend Guidelines (Lingxiao Edition).`
  );
  lines.push('---');
  lines.push('');
  lines.push(GENERATED_MD_BANNER);
  lines.push('');
  lines.push(`# Rule Quick Reference (All ${indexRecord.totalRules} Active Rules)`);
  lines.push('');
  lines.push(
    'Start with [scenarios and checklists](./scenarios) or [AI task prompts](./ai). Search by full ID (`FE-ASYNC-001`) or compact ID (`feasync001`).'
  );
  lines.push('');
  lines.push(
    `> **Scope Note**: This page is an **English quick-reference index** generated directly from the authoritative Chinese rule sources in \`handbook/rules/\` (**v${data.handbookVersion}**, unreleased baseline). The full English text of every rule is generated into \`generated/handbook.en.md\` in the repository. The Chinese text remains authoritative if the two ever disagree.`
  );
  lines.push('');
  lines.push(
    `- **Active Rules**: **${indexRecord.totalRules}** total (**${indexRecord.levelCounts['强制']} Mandatory**, **${indexRecord.levelCounts['推荐']} Recommended**, **${indexRecord.levelCounts['参考']} Reference**)`
  );
  lines.push(
    `- **Chapters**: **${totalChapters}** chapters implemented (Ch${firstCode}–Ch${lastCode}) · **Sources**: **${sourceStats.total}** registered (**${sourceStats.external}** external + **${sourceStats.internalLx}** internal \`LX\` policy)`
  );
  lines.push('');
  lines.push(
    '| Rule ID | Level | Chapter | Domain | English Summary | Scope | Verification & Coverage |'
  );
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- |');

  for (const detail of details) {
    const levelEn = LEVEL_EN_MAP.get(detail.level);
    const anchor = detail.id.toLowerCase();
    lines.push(
      `| [\`${detail.id}\`](../guide/ch${detail.chapter}#${anchor}) | ${levelEn} | Ch${detail.chapter} | \`${detail.domain}\` | ${escapeMarkdownTableCell(detail.summaryEn, { vitePress: true })} | ${escapeMarkdownTableCell(formatScopeSummaryEn(detail.scope), { vitePress: true })} | ${escapeMarkdownTableCell(formatPrimaryGateEn(detail.verification), { vitePress: true })} |`
    );
  }
  lines.push('');
  lines.push('## Per-Rule Quick Entries');
  lines.push('');

  const byChapter = new Map();
  for (const detail of details) {
    if (!byChapter.has(detail.chapter)) {
      byChapter.set(detail.chapter, []);
    }
    byChapter.get(detail.chapter).push(detail);
  }

  for (const ch of data.chaptersRegistry.chapters) {
    const chRules = byChapter.get(ch.code) ?? [];
    if (chRules.length === 0) continue;
    for (const detail of chRules) {
      const anchor = detail.id.toLowerCase();
      const compactId = toCompactRuleId(detail.id);
      const levelEn = LEVEL_EN_MAP.get(detail.level);
      const ruleKeywords = keywordsByRuleId.get(detail.id);
      const enKeywords = ruleKeywords?.en ?? [];
      lines.push(`### ${detail.id} — ${escapeVitePressInlineText(detail.titleEn)} {#${anchor}}`);
      lines.push('');
      lines.push(escapeVitePressInlineText(detail.summaryEn), '');
      lines.push(
        `- **ID**: \`${detail.id}\` (\`${compactId}\`) · **Level**: ${levelEn} · **Chapter**: Ch${detail.chapter} (${escapeVitePressInlineText(ch.titleEn)}) · **Domain**: \`${detail.domain}\``
      );
      lines.push(
        `- **Related rules**: ${detail.relatedRules.map((id) => `[${id}](#${id.toLowerCase()})`).join(', ') || '—'}`
      );
      lines.push(`- **Scope**: ${escapeVitePressInlineText(formatScopeSummaryEn(detail.scope))}`);
      lines.push(
        `- **Verification**: ${escapeVitePressInlineText(formatPrimaryGateEn(detail.verification))}`
      );
      if (enKeywords.length > 0) {
        lines.push(
          `- **Keywords**: ${enKeywords.map((kw) => escapeVitePressInlineText(kw)).join(' · ')}`
        );
      }
      lines.push(
        `- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for ${detail.id} →](../guide/ch${detail.chapter}#${anchor})`
      );
      lines.push('');
    }
  }
  return `${lines.join('\n')}`;
}

const MANAGED_DERIVED_DIRS = [
  'generated',
  'skills/modern-frontend-guidelines/references',
  'skills/modern-frontend-guidelines/rules',
  'site/guide'
];

/**
 * 纯函数确定性构建全部派生产物集合：Map<repoRelativePosixPath, utf8LfString>。
 * 不使用任何当前时间戳或非确定性排序。
 */
export function buildExpectedArtifacts(validatedData) {
  const details = validatedData.rules.map((parsed) => buildDetailRecord(parsed, validatedData));
  const indexRecord = buildIndexRecord(details, validatedData);

  // 使用 JSON Schema 复核派生给 Rule Explorer 消费的数据契约
  if (!validatedData.validators.ruleIndex(indexRecord)) {
    const msg = validatedData.validators.ruleIndex.errors
      .map((e) => `${e.instancePath || '/'} ${e.message}`)
      .join('; ');
    throw new Error(`Generated explorer index failed rule-index.schema.json: ${msg}`);
  }
  for (let idx = 0; idx < indexRecord.rules.length; idx += 1) {
    const item = indexRecord.rules[idx];
    assertDerivedBusinessLength(
      item.titleZh,
      CONTRACT_MIN_LENGTHS.titleZh,
      `index.rules[${idx}].titleZh`
    );
    assertDerivedBusinessLength(
      item.titleEn,
      CONTRACT_MIN_LENGTHS.titleEn,
      `index.rules[${idx}].titleEn`
    );
    assertDerivedBusinessLength(
      item.summaryEn,
      CONTRACT_MIN_LENGTHS.summaryEn,
      `index.rules[${idx}].summaryEn`
    );
    assertDerivedBusinessLength(
      item.chapterTitleZh,
      CONTRACT_MIN_LENGTHS.chapterTitleZh,
      `index.rules[${idx}].chapterTitleZh`
    );
    assertDerivedBusinessLength(
      item.domainNameZh,
      CONTRACT_MIN_LENGTHS.domainNameZh,
      `index.rules[${idx}].domainNameZh`
    );
    item.keywordsZh.forEach((kw, kIdx) => {
      assertDerivedBusinessLength(kw, 1, `index.rules[${idx}].keywordsZh[${kIdx}]`);
    });
    item.keywordsEn.forEach((kw, kIdx) => {
      assertDerivedBusinessLength(kw, 1, `index.rules[${idx}].keywordsEn[${kIdx}]`);
    });
  }

  for (const detail of details) {
    assertDerivedDetailNonWhitespaceFields(detail, validatedData.controlledEnums);
    if (!validatedData.validators.ruleDetail(detail)) {
      const msg = validatedData.validators.ruleDetail.errors
        .map((e) => `${e.instancePath || '/'} ${e.message}`)
        .join('; ');
      throw new Error(`Generated detail ${detail.id} failed rule-detail.schema.json: ${msg}`);
    }
    assertDerivedBusinessLength(
      detail.titleZh,
      CONTRACT_MIN_LENGTHS.titleZh,
      `detail(${detail.id}).titleZh`
    );
    assertDerivedBusinessLength(
      detail.titleEn,
      CONTRACT_MIN_LENGTHS.titleEn,
      `detail(${detail.id}).titleEn`
    );
    assertDerivedBusinessLength(
      detail.summaryEn,
      CONTRACT_MIN_LENGTHS.summaryEn,
      `detail(${detail.id}).summaryEn`
    );
    assertDerivedBusinessLength(
      detail.chapterTitleZh,
      CONTRACT_MIN_LENGTHS.chapterTitleZh,
      `detail(${detail.id}).chapterTitleZh`
    );
    assertDerivedBusinessLength(
      detail.domainNameZh,
      CONTRACT_MIN_LENGTHS.domainNameZh,
      `detail(${detail.id}).domainNameZh`
    );
    for (const secKey of [
      'specification',
      'rationale',
      'compliantExamples',
      'nonCompliantExamples',
      'exceptionsDetail',
      'verificationBoundary'
    ]) {
      assertDerivedBusinessLength(
        detail.sections[secKey],
        CONTRACT_MIN_LENGTHS.section,
        `detail(${detail.id}).sections.${secKey}`
      );
    }
  }

  const rulesDictionary = {
    generatedBy: GENERATED_BY,
    handbookVersion: validatedData.handbookVersion,
    totalRules: indexRecord.totalRules,
    levelCounts: indexRecord.levelCounts,
    chapters: validatedData.chaptersRegistry.chapters,
    domains: validatedData.chaptersRegistry.domains,
    retiredIds: validatedData.chaptersRegistry.retiredIds,
    sources: validatedData.sourcesRegistry.sources,
    rules: details
  };

  const outputs = new Map();
  outputs.set(
    '现代前端开发手册（凌霄版）.md',
    renderFullChineseHandbook(details, indexRecord, validatedData)
  );
  outputs.set('generated/rules.json', `${JSON.stringify(rulesDictionary, null, 2)}\n`);
  outputs.set(
    'generated/rule-reference.en.md',
    renderEnglishRuleReference(details, indexRecord, validatedData)
  );
  outputs.set('generated/gate-matrix.md', renderGateMatrix(details, validatedData));
  outputs.set(
    'generated/handbook.en.md',
    renderFullEnglishHandbook(details, indexRecord, validatedData)
  );
  outputs.set('generated/explorer/index.json', `${JSON.stringify(indexRecord, null, 2)}\n`);

  for (const detail of details) {
    outputs.set(
      `generated/explorer/rules/${detail.id}.json`,
      `${JSON.stringify(detail, null, 2)}\n`
    );
  }

  // 独立离线 Agent Skill 领域切片（skills/modern-frontend-guidelines/references/*.md）
  for (const sliceDef of SKILL_SLICE_DEFS) {
    outputs.set(
      `skills/modern-frontend-guidelines/references/${sliceDef.file}`,
      renderSkillReferenceSlice(sliceDef, details, validatedData)
    );
  }
  outputs.set(
    'skills/modern-frontend-guidelines/references/11-gate-dictionary.md',
    renderSkillGateDictionary(details, indexRecord, validatedData)
  );
  for (const detail of details) {
    outputs.set(
      `skills/modern-frontend-guidelines/rules/${detail.id}.md`,
      renderSkillRuleCard(detail, validatedData)
    );
  }
  outputs.set(
    'skills/modern-frontend-guidelines/references/00-signal-router.json',
    renderSkillSignalRouter(details, indexRecord, validatedData)
  );

  // VitePress 正式文档站生成页面（site/guide/*.md 与 site/en/rule-reference.md）
  const ruleToChapter = new Map(details.map((d) => [d.id, d.chapter]));
  const keywordsByRuleId = new Map(
    validatedData.rules.map((r) => [r.metadata.id, r.metadata.keywords])
  );
  const rulesByChapter = new Map();
  for (const detail of details) {
    if (!rulesByChapter.has(detail.chapter)) {
      rulesByChapter.set(detail.chapter, []);
    }
    rulesByChapter.get(detail.chapter).push(detail);
  }

  outputs.set('site/guide/overview.md', renderSiteOverview(details, indexRecord, validatedData));
  for (const ch of validatedData.chaptersRegistry.chapters) {
    const chapterRules = rulesByChapter.get(ch.code) ?? [];
    outputs.set(
      `site/guide/ch${ch.code}.md`,
      renderSiteChapterPage(ch, chapterRules, ruleToChapter, keywordsByRuleId, validatedData)
    );
  }
  outputs.set('site/guide/appendix-gates.md', renderSiteAppendixGates(details, validatedData));
  outputs.set(
    'site/en/rule-reference.md',
    renderSiteEnglishRuleReference(details, indexRecord, keywordsByRuleId, validatedData)
  );

  return outputs;
}

function listFilesUnder(dir, rootDir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesUnder(abs, rootDir));
    } else if (entry.isFile()) {
      results.push(path.relative(rootDir, abs).replace(/\\/g, '/'));
    }
  }
  return results;
}

/**
 * 写入模式：确定性写出全部预期产物，并清理受管派生目录下的过期多余文件。
 */
export function writeGeneratedArtifacts(rootDir, expectedFiles) {
  for (const managedDir of MANAGED_DERIVED_DIRS) {
    const existing = listFilesUnder(path.join(rootDir, managedDir), rootDir);
    for (const rel of existing) {
      if (!expectedFiles.has(rel)) {
        fs.unlinkSync(path.join(rootDir, rel));
      }
    }
  }

  for (const [relPath, content] of expectedFiles.entries()) {
    const absPath = path.join(rootDir, relPath);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, content, { encoding: 'utf8' });
  }
}

/**
 * 只读检查模式（no-write）：不写入磁盘，直接全量比对缺失、内容漂移与多余文件。
 */
export function checkGeneratedArtifacts(rootDir, expectedFiles) {
  const issues = [];

  for (const [relPath, expectedContent] of expectedFiles.entries()) {
    const absPath = path.join(rootDir, relPath);
    if (!fs.existsSync(absPath)) {
      issues.push({
        type: 'missing',
        file: relPath,
        message: `Missing generated artifact: ${relPath}`
      });
      continue;
    }
    const actualBuf = fs.readFileSync(absPath);
    if (
      actualBuf.length >= 3 &&
      actualBuf[0] === 0xef &&
      actualBuf[1] === 0xbb &&
      actualBuf[2] === 0xbf
    ) {
      issues.push({
        type: 'bom',
        file: relPath,
        message: `Generated artifact contains UTF-8 BOM: ${relPath}`
      });
      continue;
    }
    const actualContent = actualBuf.toString('utf8');
    if (actualContent !== expectedContent) {
      issues.push({
        type: 'drifted',
        file: relPath,
        message: `Generated artifact is out of sync with handbook SSoT: ${relPath}`
      });
    }
  }

  for (const managedDir of MANAGED_DERIVED_DIRS) {
    const existing = listFilesUnder(path.join(rootDir, managedDir), rootDir);
    for (const relPath of existing) {
      if (!expectedFiles.has(relPath)) {
        issues.push({
          type: 'extra',
          file: relPath,
          message: `Unexpected extra file under ${managedDir}/: ${relPath}`
        });
      }
    }
  }

  return {
    inSync: issues.length === 0,
    issues
  };
}
