import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseSafeMarkdownBlocks } from '../../examples/rule-explorer/src/markdown.js';
import { loadHandbook } from '../../scripts/lib/handbook-loader.mjs';

const root = path.resolve(import.meta.dirname, '../..');

// The handbook translates comments and prose. Keep the surrounding code, including
// spaces inside labels, interpolation, and test expectations, in its original form.
function exampleLines(text: string, lang: string) {
  const code = ['bash', 'yaml', 'http'].includes(lang)
    ? text.replace(/^ *#.*$/gm, '')
    : text.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(?:^|[ \t])\/\/.*$/gm, '');
  return code
    .split('\n')
    .map((line) => line.trimEnd())
    .filter(Boolean);
}

function examples(markdown: string) {
  return parseSafeMarkdownBlocks(markdown)
    .filter((block) => block.kind === 'code')
    .map(({ lang, text, unclosed }) => {
      // Markdown examples are reports. Text scenarios quote a few exact UI messages.
      if (lang === 'markdown') return { lang, unclosed };
      if (lang === 'text') {
        return { lang, unclosed, messages: Array.from(text.matchAll(/“([^”]+)”/g), (m) => m[1]) };
      }
      return { lang, unclosed, lines: exampleLines(text, lang) };
    });
}

describe('English handbook examples', () => {
  it('preserves the Chinese source code and quoted UI messages for each rule', () => {
    const { parsedRules, englishBodies } = loadHandbook(root);
    expect(parsedRules.length).toBeGreaterThan(0);
    for (const { relPath, rawBody } of parsedRules) {
      const id = path.basename(relPath, '.md');
      const english: string | undefined = englishBodies.get(id);
      if (!english) throw new Error('Missing translation for ' + id);
      expect(examples(english), id).toEqual(examples(rawBody));
    }
  });

  it('keeps labels, URLs and punctuation when ignoring translated comments', () => {
    const code = '<a aria-label="下载" href="https://example.org">下载</a>';
    expect(exampleLines(code + ' <!-- download -->', 'html')).toEqual([code]);
    const selection = "ids.join('、')";
    expect(exampleLines(selection + ' // separator', 'js')).toEqual([selection]);
  });
});
