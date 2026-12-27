import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildExpectedArtifacts,
  escapeMarkdownInlineText,
  escapeMarkdownTableCell,
  summarizeSources
} from '../../scripts/lib/generator-core.mjs';
import { validateHandbook } from '../../scripts/lib/rule-validator.mjs';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

/**
 * 遵循 GFM §4.10 规则拆分表格行（识别反斜线转义的 \|），并解码单元格可见文本。
 */
function parseGfmTableRow(line: string): string[] {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) {
    throw new Error(`Not a GFM table row: ${line}`);
  }
  const inner = trimmed.slice(1, -1);
  const cells: string[] = [];
  let buf = '';
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i]!;
    if (ch === '\\' && inner[i + 1] === '|') {
      buf += '|';
      i += 1;
      continue;
    }
    if (ch === '|') {
      cells.push(buf.trim());
      buf = '';
      continue;
    }
    buf += ch;
  }
  cells.push(buf.trim());
  return cells;
}

/**
 * 将 GFM 表格单元格源码转为读者可见纯文本（验证零未转义斜体 *、零双反斜线残留、正确还原 \|、\*、&lt;、&gt;）。
 */
function renderVisibleCellText(rawCell: string): { text: string; hasUnescapedEmphasis: boolean } {
  // 先展开 Markdown 链接 [label](url) -> label
  const withoutLinks = rawCell.replace(/\[((?:\\\]|[^\]])+)\]\([^)]+\)/g, (_m, label: string) =>
    label.replace(/\\([[\]])/g, '$1')
  );
  // 剥离反引号并检查非代码区是否存在未转义的成对星号（如 VITE_* ... NEXT_PUBLIC_*）
  const parts = withoutLinks.split(/(`[^`]*`)/g);
  let hasUnescapedEmphasis = false;
  let unescapedStars = 0;

  const decoded = parts
    .map((part, idx) => {
      if (idx % 2 === 1) {
        return part.slice(1, -1);
      }
      // 统计未被反斜线转义的 *
      for (let i = 0; i < part.length; i += 1) {
        if (part[i] === '*' && part[i - 1] !== '\\') {
          unescapedStars += 1;
        }
      }
      return part
        .replace(/\\([|*[\]<>\\])/g, '$1')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&#123;/g, '{')
        .replace(/&#125;/g, '}');
    })
    .join('');

  if (unescapedStars >= 2) {
    hasUnescapedEmphasis = true;
  }

  return {
    text: decoded.replace(/\s+/g, ' ').trim(),
    hasUnescapedEmphasis
  };
}

function extractFirstTableAfterHeading(markdown: string, headingText: string): string[][] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const startIdx = lines.findIndex((l) => l.startsWith(headingText));
  if (startIdx === -1) {
    throw new Error(`Heading "${headingText}" not found`);
  }
  let tableStart = -1;
  for (let i = startIdx + 1; i < lines.length; i += 1) {
    if (lines[i]!.trim().startsWith('|')) {
      tableStart = i;
      break;
    }
  }
  if (tableStart === -1) {
    throw new Error(`No table found after heading "${headingText}"`);
  }
  const rows: string[][] = [];
  for (let i = tableStart + 2; i < lines.length; i += 1) {
    const line = lines[i]!.trim();
    if (!line.startsWith('|')) break;
    rows.push(parseGfmTableRow(line));
  }
  return rows;
}

describe('R5 & R10-B derived Markdown table escaping, offline parity, special-character fixture, and dynamic scaling', () => {
  it('escapes pipes, double-pipes, asterisks, angle brackets, and VitePress mustaches without corrupting inline code spans', () => {
    expect(escapeMarkdownTableCell('正确区分 ?? 与 || 避免误覆盖')).toBe(
      '正确区分 ?? 与 \\|\\| 避免误覆盖'
    );
    expect(escapeMarkdownTableCell('use(Promise | Context)')).toBe('use(Promise \\| Context)');
    expect(escapeMarkdownTableCell('VITE_*, NEXT_PUBLIC_*, NUXT_PUBLIC_*')).toBe(
      'VITE_\\*, NEXT_PUBLIC_\\*, NUXT_PUBLIC_\\*'
    );
    expect(escapeMarkdownTableCell('Keep `<button>` and <div> safe', { vitePress: true })).toBe(
      'Keep `<button>` and &lt;div&gt; safe'
    );
    expect(
      escapeMarkdownInlineText('Render {{ expr }} and `{{ literal }}`', { vitePress: true })
    ).toBe('Render &#123;&#123; expr &#125;&#125; and `{{ literal }}`');
  });

  it('matches handbook SSoT cell-for-cell across offline root manual tables, generated EN reference, gate matrix, and Skill tables (R5)', () => {
    const res = validateHandbook(repoRoot, { checkFileRefs: false });
    expect(res.valid).toBe(true);
    const data = res.data!;
    const artifacts = buildExpectedArtifacts(data);

    // 1. 根中文手册规则字典表与来源登记表
    const fullManual = artifacts.get('现代前端开发手册（凌霄版）.md')!;
    expect(fullManual).toContain('\n###### 正例一（独立 Vue');
    expect(fullManual).toContain('\n### 交付验证摘要（合规模板');
    expect(artifacts.get('site/guide/ch08.md')).toContain('\n#### 正例二（独立 Vue');
    expect(
      artifacts.get('skills/modern-frontend-guidelines/references/04-vue-angular-svelte.md')
    ).toContain('\n##### 正例一（独立 Vue');
    const dictRows = extractFirstTableAfterHeading(
      fullManual,
      '## 附录：可执行规则字典与自动化质量门禁映射'
    );
    expect(dictRows).toHaveLength(data.rules.length);
    for (let i = 0; i < data.rules.length; i += 1) {
      const exp = data.rules[i]!.metadata;
      const row = dictRows[i]!;
      expect(row, `Root manual dict row ${exp.id} col count`).toHaveLength(6);
      const idCell = renderVisibleCellText(row[0]!);
      const titleCell = renderVisibleCellText(row[3]!);
      const gateCell = renderVisibleCellText(row[4]!);
      expect(idCell.text).toBe(exp.id);
      expect(titleCell.text).toBe(exp.titleZh);
      expect(titleCell.hasUnescapedEmphasis).toBe(false);
      expect(gateCell.text.length).toBeGreaterThan(0);
    }

    const sourceRows = extractFirstTableAfterHeading(fullManual, '## 附录：规范来源登记表');
    expect(sourceRows).toHaveLength(data.sourcesRegistry.sources.length);
    for (let i = 0; i < data.sourcesRegistry.sources.length; i += 1) {
      const exp = data.sourcesRegistry.sources[i]!;
      const row = sourceRows[i]!;
      expect(row, `Root manual source row ${exp.key} col count`).toHaveLength(6);
      expect(renderVisibleCellText(row[0]!).text).toBe(exp.key);
      expect(renderVisibleCellText(row[2]!).text).toBe(exp.name);
      expect(renderVisibleCellText(row[3]!).text).toBe(exp.section);
      expect(renderVisibleCellText(row[3]!).hasUnescapedEmphasis).toBe(false);
      expect(renderVisibleCellText(row[4]!).text).toBe(exp.appliesToVersion ?? '—');
    }

    // 2. 英文速查 Markdown（generated/rule-reference.en.md）
    const enRef = artifacts.get('generated/rule-reference.en.md')!;
    const enRows = extractFirstTableAfterHeading(enRef, '# Rule Quick Reference');
    expect(enRows).toHaveLength(data.rules.length);
    for (let i = 0; i < data.rules.length; i += 1) {
      const exp = data.rules[i]!.metadata;
      const row = enRows[i]!;
      expect(row, `generated/rule-reference.en.md row ${exp.id} col count`).toHaveLength(7);
      const summaryCell = renderVisibleCellText(row[4]!);
      expect(summaryCell.text).toBe(exp.summaryEn);
      expect(summaryCell.hasUnescapedEmphasis).toBe(false);
    }

    // 3. Skill 精简规则卡索引（11-gate-dictionary.md）与 10 份领域切片目录表
    const skillDict: string = artifacts.get(
      'skills/modern-frontend-guidelines/references/11-gate-dictionary.md'
    )!;
    const skillDictRows = extractFirstTableAfterHeading(
      skillDict,
      '# 全量规则与可执行门禁离线速查字典'
    );
    expect(skillDictRows).toHaveLength(data.rules.length);
    const keywordRows = skillDict.split('\n').filter((line) => line.startsWith('- [FE-'));
    expect(keywordRows).toHaveLength(0);
    const router = JSON.parse(
      artifacts.get('skills/modern-frontend-guidelines/references/00-signal-router.json')!
    ) as {
      rules: Array<{
        id: string;
        codeSignals: string[];
        keywordsZh: string[];
        keywordsEn: string[];
      }>;
    };
    for (let i = 0; i < data.rules.length; i += 1) {
      const exp = data.rules[i]!.metadata;
      const row = skillDictRows[i]!;
      expect(row, `Skill dictionary row ${exp.id} col count`).toHaveLength(6);
      expect(row[5]).toContain(`](../rules/${exp.id}.md)`);
      expect(renderVisibleCellText(row[0]!).text).toBe(exp.id);
      expect(renderVisibleCellText(row[1]!).text).toBe('【' + exp.level + '】');
      const route = router.rules[i]!;
      expect(route.id).toBe(exp.id);
      const terms = [
        ...new Set([
          ...route.keywordsZh,
          ...route.keywordsEn,
          ...exp.scope.scenarios,
          ...route.codeSignals
        ])
      ];
      expect(renderVisibleCellText(row[4]!).text).toBe(terms.join(' · '));
      for (const word of [...exp.keywords.zh, ...exp.keywords.en]) expect(terms).toContain(word);
      const titleCell = renderVisibleCellText(row[2]!);
      expect(titleCell.text).toBe(exp.titleZh);
      expect(titleCell.hasUnescapedEmphasis).toBe(false);
    }

    let sliceRowTotal = 0;
    for (const [rel, content] of artifacts.entries()) {
      if (
        rel.startsWith('skills/modern-frontend-guidelines/references/') &&
        rel.endsWith('.md') &&
        !rel.endsWith('11-gate-dictionary.md')
      ) {
        const sliceRows = extractFirstTableAfterHeading(content, '# ');
        for (const row of sliceRows) {
          expect(row, `Skill slice ${rel} col count`).toHaveLength(5);
          const id = renderVisibleCellText(row[0]!).text;
          const exp = data.rules.find((r: { metadata: { id: string } }) => r.metadata.id === id);
          expect(exp, `Skill slice ${rel} unknown id ${id}`).toBeDefined();
          const titleCell = renderVisibleCellText(row[3]!);
          expect(titleCell.text).toBe(exp!.metadata.titleZh);
          expect(titleCell.hasUnescapedEmphasis).toBe(false);
          sliceRowTotal += 1;
        }
      }
    }
    expect(sliceRowTotal).toBe(data.rules.length);
  });

  it('handles special characters (||, |, VITE_*, <tag>, {{mustache}}) and dynamic rule counts cleanly in an isolated handbook copy (R5 & R10-B)', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mfg-scale-escape-'));
    tempDirs.push(tmpDir);
    fs.cpSync(path.join(repoRoot, 'handbook'), path.join(tmpDir, 'handbook'), { recursive: true });
    fs.cpSync(path.join(repoRoot, 'schemas'), path.join(tmpDir, 'schemas'), { recursive: true });

    // 添加一条含多种特殊字符的隔离合法规则，验证转义 + 动态数量响应（无写死 50）
    const extraRule = `---
id: FE-GEN-999
titleZh: '处理 || 与 | 及 VITE_* 和 <button> 与 {{expr}} 的安全转义测试条款'
titleEn: 'Handle ||, Promise | Context, VITE_* / NEXT_PUBLIC_*, <button>, and {{expr}} cleanly'
summaryEn: 'Verify that ||, Promise | Context, VITE_*, NEXT_PUBLIC_*, <button>, and {{expr}} render intact across all generated Markdown and VitePress tables.'
level: 参考
chapter: '01'
domain: GEN
status: active
introducedIn: '0.1.0'
scope:
  hosts: [browser]
  phases: [authoring]
  languages: [typescript]
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 特殊字符派生表格与动态统计验证
sources:
  - key: lx-engineering-policy
    basis: 凌霄版内部回归夹具验证派生渲染转义与动态统计能力。
    boundary: 仅用于隔离单元测试夹具，不纳入正式规则集。
verification:
  methods: [manual]
  coverage: manual-only
  coverageSummary: '验证 ||、VITE_* 与 <tag> 在门禁表格中的安全转义输出。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 检查派生表格列数与可见文本无截断
exceptions:
  allowed: true
  summary: 仅用于隔离夹具回归测试。
  conditions:
    - 仅在临时隔离副本中存在
  approvalAndVerification: 自动单测验证后清理临时目录。
relatedRules: []
keywords:
  zh: [特殊字符转义夹具]
  en: [special char escaping fixture]
---

## 正文规定

本条为隔离回归测试条款，用于验证生成器对管道符、星号、尖括号与动态统计的处理。

## 原因与典型错误后果

未转义的管道符与星号会导致派生 Markdown 表格错列或误渲染为斜体。

## 正例

\`\`\`ts
export const ok = true;
\`\`\`

## 反例

\`\`\`ts
export const bad = false;
\`\`\`

## 例外与不适用条件

本条款仅存在于单元测试隔离临时目录中，不进入正式规则集。

## 检查方式与覆盖边界

由单元测试调用生成器并解析派生表格确认无错列与无硬编码统计漂移。
`;
    fs.writeFileSync(path.join(tmpDir, 'handbook/rules/gen/FE-GEN-999.md'), extraRule, 'utf8');
    // 英文全文完整性校验要求合成规则也有同 ID 英文正文
    fs.mkdirSync(path.join(tmpDir, 'handbook/rules-en/gen'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'handbook/rules-en/gen/FE-GEN-999.md'),
      [
        '## Requirements',
        '',
        'Synthetic rule for table escaping tests.',
        '',
        '## Rationale and typical failure consequences',
        '',
        'Synthetic.',
        '',
        '## Positive example',
        '',
        'Synthetic.',
        '',
        '## Negative example',
        '',
        'Synthetic.',
        '',
        '## Exceptions and non-applicability',
        '',
        'Synthetic.',
        '',
        '## Verification and coverage boundaries',
        '',
        'Synthetic.',
        ''
      ].join('\n'),
      'utf8'
    );

    const res = validateHandbook(tmpDir, { checkFileRefs: false });
    expect(res.errors).toEqual([]);
    expect(res.valid).toBe(true);
    const data = res.data!;
    const expectedTotal = data.rules.length;
    const baseline = validateHandbook(repoRoot, { checkFileRefs: false });
    expect(baseline.valid).toBe(true);
    expect(expectedTotal).toBe(baseline.data!.rules.length + 1);

    const artifacts = buildExpectedArtifacts(data);
    const sourceStats = summarizeSources(data.sourcesRegistry.sources);

    // 确认动态统计，不把当前事实源数量写死在测试中
    const appendixMd = artifacts.get('site/guide/appendix-gates.md')!;
    expect(appendixMd).toContain(`全部 ${expectedTotal} 条正式规则`);
    expect(appendixMd).toContain(`${sourceStats.external} 条外部资料`);
    expect(appendixMd).toContain(`${sourceStats.internalLx} 条内部决策 LX`);

    const enSiteMd = artifacts.get('site/en/rule-reference.md')!;
    expect(enSiteMd).toContain(`Rule Quick Reference (${expectedTotal} Rules)`);
    expect(enSiteMd).toContain(`all ${expectedTotal} active rules`);
    expect(enSiteMd).toContain('### FE-GEN-999 — ');
    expect(enSiteMd).toContain('{#fe-gen-999}');
    expect(enSiteMd).not.toContain('{{expr}}');

    // 确认特殊字符行在站点 ch01 与英文速查表中完整保留 4/7 列且零斜体误解析
    const ch01Md = artifacts.get('site/guide/ch01.md')!;
    expect(ch01Md).toContain('特殊字符转义夹具');
    expect(ch01Md).toContain('special char escaping fixture');
    const ch01Rows = extractFirstTableAfterHeading(ch01Md, '# 第 01 章');
    const extraCh01Row = ch01Rows.find((r) => renderVisibleCellText(r[0]!).text === 'FE-GEN-999');
    expect(extraCh01Row).toBeDefined();
    expect(extraCh01Row).toHaveLength(4);
    const titleDecoded = renderVisibleCellText(extraCh01Row![2]!);
    expect(titleDecoded.text).toBe(
      '处理 || 与 | 及 VITE_* 和 <button> 与 {{expr}} 的安全转义测试条款'
    );
    expect(titleDecoded.hasUnescapedEmphasis).toBe(false);

    const enRows = extractFirstTableAfterHeading(enSiteMd, '# Rule Quick Reference');
    const extraEnRow = enRows.find((r) => renderVisibleCellText(r[0]!).text === 'FE-GEN-999');
    expect(extraEnRow).toBeDefined();
    expect(extraEnRow).toHaveLength(7);
    const summaryDecoded = renderVisibleCellText(extraEnRow![4]!);
    expect(summaryDecoded.text).toBe(
      'Verify that ||, Promise | Context, VITE_*, NEXT_PUBLIC_*, <button>, and {{expr}} render intact across all generated Markdown and VitePress tables.'
    );
    expect(summaryDecoded.hasUnescapedEmphasis).toBe(false);
  });
});
