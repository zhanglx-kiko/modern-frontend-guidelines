import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const output = 'target/pdf/modern-frontend-guidelines.pdf';
const read = (name) => readFile(new URL(name, root), 'utf8');
const source = await read('现代前端开发手册（凌霄版）.md');
const { rules } = JSON.parse(await read('generated/explorer/index.json'));
const { chapters } = JSON.parse(await read('handbook/chapters.json'));
const { sources } = JSON.parse(await read('handbook/sources.json'));

// 复用站点锁定的解析器。保留 Markdown 表格和代码围栏，禁用源码引入与网页交互控件。
const site = createRequire(new URL('site/package.json', root));
const { createMarkdownRenderer, disposeMdItInstance } = await import(
  pathToFileURL(site.resolve('vitepress'))
);
let plainFence;
const md = await createMarkdownRenderer(process.cwd(), {
  html: false,
  linkify: false,
  attrs: { disable: true },
  anchor: { permalink: false },
  highlight: () => '',
  preConfig(renderer) {
    plainFence = renderer.renderer.rules.fence;
  }
});
md.disable('snippet');
md.renderer.rules.fence = plainFence;
// Only generated, standalone destination markers become heading IDs. Keep raw HTML disabled.
const body = md.render(
  source
    .replace(/^<!-- AUTO-GENERATED FILE: .*? -->/, '')
    .replace(/^<a id="(?:chapter-\d{2}|fe-[a-z0-9]+-\d{3})"><\/a>$/gm, '')
);
disposeMdItInstance();

const styles = `
  @page {
    size: A4;
    margin: 16mm 16mm 19mm;
    @bottom-left { content: "Modern Frontend Guidelines"; font: 9pt sans-serif; color: #496173; }
    @bottom-right { content: counter(page) "   /   " counter(pages); font: 9pt sans-serif; color: #496173; }
  }
  body {
    margin: 0;
    font: 10.5pt/1.65 "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif;
    color: #172d40;
    overflow-wrap: anywhere;
    print-color-adjust: exact;
  }
  h1, h2, h3, h4, h5, h6 { margin: 1em 0 .45em; line-height: 1.4; break-after: avoid; }
  h1 { font-size: 25pt; border-top: 5pt solid #086367; padding-top: .4em; }
  h2, h3.chapter { break-before: page; margin-top: 0; color: #086367; font-size: 18pt; }
  h2 + h3.chapter { break-before: auto; margin-top: .8em; }
  h3, h5, h6 { color: #086367; font-size: 12pt; }
  h4 { font-size: 14pt; text-wrap: balance; padding-block: .4em; border-bottom: 1pt solid #8bb8bb; }
  p, ul, ol { margin: .4em 0; orphans: 3; widows: 3; }
  li + li { margin-top: .25em; }
  ul, ol { padding-left: 1.55em; }
  blockquote { margin: .25em 0 .65em; color: #345b67; font-size: 10pt; break-after: avoid; }
  h4 + ul { font-size: 9.5pt; color: #374e64; }
  /* Keep each rule's return links with the preceding source, even at a chapter break. */
  ul + p:has(> a[href^="#chapter-"]) { break-before: avoid; font-size: 9.5pt; }
  hr { display: none; }
  a { color: #035680; text-underline-offset: .18em; }
  nav { margin-top: 7mm; }
  nav h2 { margin-bottom: 3mm; font-size: 15pt; break-before: auto; }
  nav a { display: block; padding: .03em 0; border-bottom: .4pt solid #c5d6dd; text-decoration: none; }
  code { font: .94em/1.45 Consolas, "Liberation Mono", monospace; color: #314f66; }
  pre {
    margin: .6em 0; padding: 8pt; white-space: pre-wrap; tab-size: 2;
    border-left: 2pt solid #73a7aa; background: #f1f6f8; font: 9.5pt/1.45 monospace;
    orphans: 4; widows: 4; box-decoration-break: clone;
  }
  pre.short { break-inside: avoid; }
  pre code { color: #142d43; }
  table { border-collapse: collapse; width: 100%; font-size: 8.5pt; line-height: 1.4; table-layout: fixed; }
  thead { display: table-header-group; background: #d9ebee; }
  tr { break-inside: avoid; }
  th, td { padding: 4pt; border: .6pt solid #9ab2bc; vertical-align: top; }
  tbody tr:nth-child(even) { background: #f3f7f9; }
  .chapters td { padding-block: 2.5pt; }
  .chapters th:nth-child(1), .gates th:nth-child(3) { width: 5%; }
  .chapters th:nth-child(4) { width: 14%; }
  .gates th:nth-child(1) { width: 14%; }
  .gates th:nth-child(2) { width: 8%; }
  .chapters th:nth-child(2), .gates th:nth-child(4) { width: 24%; }
  .chapters th:nth-child(3), .gates th:nth-child(5) { width: 30%; }
  .sources th:nth-child(3), .sources th:nth-child(4) { width: 24%; }
`;

const browser = await chromium.launch({ headless: true, channel: 'chromium' });
try {
  const page = await browser.newPage({ offline: true, locale: 'zh-CN' });
  await page.emulateMedia({ media: 'print' });
  await page.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
    <style>${styles}</style><body>${body}</body></html>`);

  const stats = await page.evaluate(
    async ({ chapterCodes, ruleIds, sourceUrls }) => {
      const doc = globalThis.document;
      doc.title = doc.querySelector('h1').textContent;
      // 仓库相对路径在独立 PDF 中没有可用的基址。保留原文字，不生成磁盘链接。
      for (const link of doc.querySelectorAll('a[href]')) {
        if (!/^(https?:\/\/|#)/.test(link.getAttribute('href')))
          link.replaceWith(...link.childNodes);
      }
      function reference(id, label) {
        const link = doc.createElement('a');
        link.href = '#' + id;
        link.textContent = label;
        return link;
      }
      const toc = doc.createElement('nav');
      const title = doc.createElement('h2');
      title.textContent = '目录';
      toc.append(title);
      const seenChapters = [];
      const seenRules = [];
      for (const heading of doc.querySelectorAll('h2, h3, h4')) {
        const label = heading.textContent;
        const chapter = /^第 (\d+) 章 /.exec(label);
        const rule = /^(FE-[A-Z0-9]+-\d{3})【/.exec(label);
        if (heading.tagName === 'H3' && chapter) {
          heading.className = 'chapter';
          heading.id = 'chapter-' + chapter[1];
          seenChapters.push(chapter[1]);
          toc.append(reference(heading.id, label));
        } else if (heading.tagName === 'H4' && rule) {
          heading.id = rule[1].toLowerCase();
          seenRules.push(rule[1]);
        } else if (seenRules.length && heading.tagName !== 'H2') {
          // 单条规则的子标题嵌入手册后，不能与章节或规则标题争用同一级书签。
          const subheading = doc.createElement('h6');
          subheading.id = heading.id;
          subheading.append(...heading.childNodes);
          heading.replaceWith(subheading);
        }
      }
      if (seenChapters.join() !== chapterCodes.join() || seenRules.join() !== ruleIds.join()) {
        throw new Error('章节或规则标题与索引不一致');
      }
      doc.querySelector('h2').before(toc);
      for (const table of doc.querySelectorAll('table')) {
        const key = table.rows[0].cells[0].textContent;
        table.className = { 章节: 'chapters', '规则 ID': 'gates', 来源键: 'sources' }[key] ?? '';
      }
      for (const code of doc.querySelectorAll('li code, .gates td:first-child code')) {
        if (!code.closest('pre, a') && ruleIds.includes(code.textContent)) {
          code.replaceWith(reference(code.textContent.toLowerCase(), code.textContent));
        }
      }
      const rows = [...doc.querySelectorAll('.sources tbody tr')];
      if (
        rows.length !== sourceUrls.length ||
        rows.some((row, index) => {
          const link = row.querySelector('a');
          return (link?.href ?? null) !== sourceUrls[index];
        })
      )
        throw new Error('来源附录行数或链接与登记表不一致');
      const gateIds = [...doc.querySelectorAll('.gates td:first-child a')].map(
        (link) => link.textContent
      );
      if (gateIds.join() !== ruleIds.join()) throw new Error('门禁附录缺少规则链接');
      for (const link of doc.querySelectorAll('a[href^="#"]')) {
        if (!doc.getElementById(decodeURIComponent(link.getAttribute('href').slice(1))))
          throw new Error('PDF 内链无落点');
      }
      await doc.fonts.ready;
      for (const pre of doc.querySelectorAll('pre'))
        if (pre.offsetHeight < 275) pre.classList.add('short');
      return {
        chapters: seenChapters.length,
        rules: seenRules.length,
        codeBlocks: doc.querySelectorAll('pre').length,
        sources: rows.length
      };
    },
    {
      chapterCodes: chapters.filter((c) => c.status === 'implemented').map((c) => c.code),
      ruleIds: rules.map((rule) => rule.id),
      sourceUrls: sources.map((source) => (source.url ? new URL(source.url).href : null))
    }
  );

  const pdf = await page.pdf({
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
    outline: true
  });
  if (!pdf.includes('/Outlines') || !pdf.includes('/Dest') || !pdf.includes('/URI')) {
    throw new Error('PDF 缺少书签、内部跳转或外部来源链接，请核对 Chromium 版本');
  }
  await mkdir(new URL('target/pdf/', root), { recursive: true });
  await writeFile(new URL(output, root), pdf);
  console.log(output, stats);
} finally {
  await browser.close();
}
