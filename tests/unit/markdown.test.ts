import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  isFenceClose,
  parseFenceOpen,
  parseSafeMarkdownBlocks
} from '../../examples/rule-explorer/src/markdown.js';
import { hasNonEmptyCodeBlock, parseRuleMarkdown } from '../../scripts/lib/handbook-loader.mjs';
import { validateHandbook } from '../../scripts/lib/rule-validator.mjs';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const tempDirs: string[] = [];

function createTempHandbookCopy(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mfg-md-test-'));
  tempDirs.push(dir);
  fs.cpSync(path.join(repoRoot, 'handbook'), path.join(dir, 'handbook'), { recursive: true });
  fs.cpSync(path.join(repoRoot, 'schemas'), path.join(dir, 'schemas'), { recursive: true });
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('R2 controlled Markdown parser safety & CommonMark §4.5 subset', () => {
  it('parses fenced code blocks with info strings, tilde fences, longer fences, and headings inside code without hanging', () => {
    const md = [
      '说明段落第一行。',
      '',
      '```js title="example" showLineNumbers',
      '## This heading is inside code and must remain code',
      'const value = 1;',
      '```',
      '',
      '~~~ts meta="tilde-fence"',
      'export const ok = true;',
      '~~~',
      '',
      '````markdown title="nested"',
      '```js',
      'const inner = 2;',
      '```',
      '````'
    ].join('\n');

    const start = performance.now();
    const blocks = parseSafeMarkdownBlocks(md);
    const elapsedMs = performance.now() - start;

    expect(elapsedMs).toBeLessThan(100);
    expect(blocks).toHaveLength(4);
    expect(blocks[0]).toEqual({ kind: 'paragraph', text: '说明段落第一行。' });
    expect(blocks[1]).toEqual({
      kind: 'code',
      lang: 'js',
      info: 'js title="example" showLineNumbers',
      text: '## This heading is inside code and must remain code\nconst value = 1;',
      unclosed: false
    });
    expect(blocks[2]).toEqual({
      kind: 'code',
      lang: 'ts',
      info: 'ts meta="tilde-fence"',
      text: 'export const ok = true;',
      unclosed: false
    });
    expect(blocks[3]).toEqual({
      kind: 'code',
      lang: 'markdown',
      info: 'markdown title="nested"',
      text: '```js\nconst inner = 2;\n```',
      unclosed: false
    });
  });

  it('terminates safely on malformed backtick info strings, unclosed fences, and pathological inputs', () => {
    // CommonMark §4.5: 反引号围栏信息串包含反引号时不是合法围栏，必须安全降级为普通段落且不死循环
    expect(parseFenceOpen('```foo`bar')).toBeNull();
    expect(parseFenceOpen('~~~foo`bar')?.lang).toBe('foo`bar');
    expect(isFenceClose('````  ', '`', 3)).toBe(true);
    expect(isFenceClose('``', '`', 3)).toBe(false);

    const pathologicalInputs = [
      '```js title="example"\nconst a = 1;\n```',
      '```foo`bar\nconst b = 2;\n```',
      '```\nunclosed code block\nstill inside code',
      '~~~~\nunclosed tilde fence\nline 2',
      '   ```ts   meta=1  \ncode\n  ```  ',
      '````\n```\nnot closed yet\n````',
      '### 子标题\n> 引用内容\n1. 有序一\n2. 有序二\n- 无序一\n  续行内容'
    ];

    for (const input of pathologicalInputs) {
      const start = performance.now();
      const blocks = parseSafeMarkdownBlocks(input);
      expect(performance.now() - start).toBeLessThan(50);
      expect(blocks.length).toBeGreaterThan(0);
    }

    const unclosedBlocks = parseSafeMarkdownBlocks('```js\nconst dangling = 1;');
    expect(unclosedBlocks).toEqual([
      {
        kind: 'code',
        lang: 'js',
        info: 'js',
        text: 'const dangling = 1;',
        unclosed: true
      }
    ]);
  });

  it('recognizes extended backtick and tilde fences in handbook hasNonEmptyCodeBlock', () => {
    expect(hasNonEmptyCodeBlock('```js title="example"\nconst x = 1;\n```')).toBe(true);
    expect(hasNonEmptyCodeBlock('~~~ts\nexport const y = 2;\n~~~')).toBe(true);
    expect(hasNonEmptyCodeBlock('```js\nconst unclosed = 1;')).toBe(false);
    expect(hasNonEmptyCodeBlock('```js\n   \n```')).toBe(false);
  });

  it('reports invalid rule headings, preambles and unclosed fences on the offending files', () => {
    // Keep one isolated handbook. Restore each file before testing the next defect.
    const dir = createTempHandbookCopy();
    function checkRule(file: string, change: (source: string) => string, diagnostic: string) {
      const target = path.join(dir, file);
      const original = fs.readFileSync(target, 'utf8');
      fs.writeFileSync(target, change(original), 'utf8');
      const result = validateHandbook(dir, { checkFileRefs: false });
      fs.writeFileSync(target, original, 'utf8');
      expect(result.valid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({ file, message: expect.stringContaining(diagnostic) })
      );
    }
    checkRule(
      'handbook/rules/js/FE-JS-001.md',
      (text) => text + '\n## 未登记附加章节\n\nUNIQUE_LOST_TEXT_MARKER\n',
      'Unsupported extra H2 heading'
    );
    checkRule(
      'handbook/rules/html/FE-HTML-001.md',
      (text) => text.replace('\n## 正文规定', '\n这是一段会丢失的游离前置正文。\n\n## 正文规定'),
      'preamble content'
    );
    checkRule(
      'handbook/rules/css/FE-CSS-001.md',
      (text) => text + '\n```css title="unclosed"\n.a { color: red; }\n',
      'Unclosed fenced code block'
    );
  });

  it('rejects an H1 in the rule body but accepts a heading inside a fenced example', () => {
    const headingInCode = [
      '---',
      'id: FE-JS-001',
      '---',
      '## 正文规定',
      '正文内容长度充足。',
      '## 正例',
      '```md title="nested-heading"',
      '## Inside Code Block Only',
      '```'
    ].join('\n');
    const parsed = parseRuleMarkdown(headingInCode, 'handbook/rules/js/FE-JS-001.md');
    const sections = parsed.sections as Record<string, string>;
    expect(parsed.bodyDiagnostics).toEqual([]);
    expect(parsed.headingOrder).toEqual(['正文规定', '正例']);
    expect(sections.compliantExamples).toContain('## Inside Code Block Only');
    const withH1 = parseRuleMarkdown(
      headingInCode + '\n# 额外标题',
      'handbook/rules/js/FE-JS-001.md'
    );
    expect(withH1.bodyDiagnostics).toContainEqual(
      expect.objectContaining({ message: expect.stringContaining('Disallowed H1 heading') })
    );
  });
});
