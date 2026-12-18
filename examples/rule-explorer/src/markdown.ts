/**
 * 受控规则正文 Markdown 解析器（CommonMark 0.31.2 §4.5 围栏代码块受控子集）。
 *
 * 设计不变量：
 * 1. 纯文本输出，不生成 HTML 字符串，调用方仅通过 textContent 写入 DOM；
 * 2. 支持 0~3 空格缩进的 3+ 反引号（`）或波浪线（~）围栏及任意合法信息串（如 `js title="example"`）；
 * 3. 反引号围栏信息串包含反引号时，按 CommonMark §4.5 不作为围栏起始，回退为普通段落；
 * 4. 闭合围栏须与起始围栏字符一致且长度 >= 起始围栏；未闭合围栏安全消费至文档末尾；
 * 5. 外层循环每次迭代严格推进索引，杜绝任何畸形输入造成无限循环或页面卡死。
 */

export interface FenceOpenInfo {
  readonly char: '`' | '~';
  readonly length: number;
  readonly info: string;
  readonly lang: string;
}

export type MarkdownBlock =
  | { readonly kind: 'paragraph'; readonly text: string }
  | { readonly kind: 'heading'; readonly level: number; readonly text: string }
  | { readonly kind: 'blockquote'; readonly text: string }
  | { readonly kind: 'list'; readonly ordered: boolean; readonly items: readonly string[] }
  | {
      readonly kind: 'code';
      readonly lang: string;
      readonly info: string;
      readonly text: string;
      readonly unclosed: boolean;
    };

const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const FENCE_CLOSE_RE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;
const ATX_HEADING_RE = /^ {0,3}(#{1,6})\s+(.+?)\s*#*$/;
const BLOCKQUOTE_RE = /^ {0,3}>\s?(.*)$/;
const UNORDERED_LIST_RE = /^ {0,3}[-*+]\s+(.+)$/;
const ORDERED_LIST_RE = /^ {0,3}\d+[.)]\s+(.+)$/;

export function parseFenceOpen(line: string): FenceOpenInfo | null {
  const match = line.match(FENCE_OPEN_RE);
  if (!match) return null;
  const fence = match[1] ?? '';
  const char = fence[0];
  if (char !== '`' && char !== '~') return null;
  const rawInfo = match[2] ?? '';
  // CommonMark 0.31.2 §4.5: backtick code fence info strings cannot contain backtick characters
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

export function isFenceClose(line: string, fenceChar: '`' | '~', fenceLength: number): boolean {
  const match = line.match(FENCE_CLOSE_RE);
  if (!match) return false;
  const fence = match[1] ?? '';
  return fence[0] === fenceChar && fence.length >= fenceLength;
}

function matchListItem(line: string): { ordered: boolean; text: string } | null {
  const ul = line.match(UNORDERED_LIST_RE);
  if (ul) return { ordered: false, text: (ul[1] ?? '').trim() };
  const ol = line.match(ORDERED_LIST_RE);
  if (ol) return { ordered: true, text: (ol[1] ?? '').trim() };
  return null;
}

function startsSpecialBlock(line: string): boolean {
  return (
    line.trim().length === 0 ||
    parseFenceOpen(line) !== null ||
    ATX_HEADING_RE.test(line) ||
    BLOCKQUOTE_RE.test(line) ||
    matchListItem(line) !== null
  );
}

export function parseSafeMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const startIndex = i;
    const line = lines[i] ?? '';

    if (line.trim().length === 0) {
      i += 1;
      continue;
    }

    const fence = parseFenceOpen(line);
    if (fence) {
      const codeLines: string[] = [];
      let closed = false;
      i += 1;
      while (i < lines.length) {
        const nextLine = lines[i] ?? '';
        if (isFenceClose(nextLine, fence.char, fence.length)) {
          i += 1;
          closed = true;
          break;
        }
        codeLines.push(nextLine);
        i += 1;
      }
      blocks.push({
        kind: 'code',
        lang: fence.lang,
        info: fence.info,
        text: codeLines.join('\n'),
        unclosed: !closed
      });
      continue;
    }

    const headingMatch = line.match(ATX_HEADING_RE);
    if (headingMatch) {
      const hashes = headingMatch[1] ?? '#';
      const headingText = (headingMatch[2] ?? '').trim();
      blocks.push({ kind: 'heading', level: hashes.length, text: headingText });
      i += 1;
      continue;
    }

    if (BLOCKQUOTE_RE.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length) {
        const cur = lines[i] ?? '';
        const qm = cur.match(BLOCKQUOTE_RE);
        if (!qm) break;
        quoteLines.push((qm[1] ?? '').trim());
        i += 1;
      }
      blocks.push({ kind: 'blockquote', text: quoteLines.filter(Boolean).join(' ') });
      continue;
    }

    const firstListItem = matchListItem(line);
    if (firstListItem) {
      const ordered = firstListItem.ordered;
      const items: string[] = [];
      while (i < lines.length) {
        const cur = lines[i] ?? '';
        const item = matchListItem(cur);
        if (item && item.ordered === ordered) {
          items.push(item.text);
          i += 1;
          continue;
        }
        // 支持列表项后的缩进续行（非新块起始）
        if (items.length > 0 && /^\s{2,}\S/.test(cur) && parseFenceOpen(cur) === null) {
          const lastIdx = items.length - 1;
          const prev = items[lastIdx] ?? '';
          items[lastIdx] = `${prev} ${cur.trim()}`;
          i += 1;
          continue;
        }
        break;
      }
      blocks.push({ kind: 'list', ordered, items });
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i] ?? '';
      if (paraLines.length > 0 && startsSpecialBlock(cur)) {
        break;
      }
      paraLines.push(cur.trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ kind: 'paragraph', text: paraLines.join(' ') });
    }

    // 防御性单调前进兜底：无论输入如何，外层循环绝不原地停滞
    if (i <= startIndex) {
      i = startIndex + 1;
    }
  }

  return blocks;
}
