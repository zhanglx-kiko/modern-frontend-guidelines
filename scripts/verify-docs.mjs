import { rejects } from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { validateHandbook } from './lib/rule-validator.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const distDir = path.join(repoRoot, 'site', '.vitepress', 'dist');
const BASE_PREFIX = '/modern-frontend-guidelines';

const LEVEL_EN_MAP = new Map([
  ['强制', 'Mandatory'],
  ['推荐', 'Recommended'],
  ['参考', 'Reference']
]);

const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.ico', 'image/x-icon'],
  ['.woff2', 'font/woff2'],
  ['.txt', 'text/plain; charset=utf-8']
]);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function normalizeWhitespace(text) {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isWithinDirectory(rootDir, candidatePath) {
  const relative = path.relative(rootDir, candidatePath);
  return (
    relative === '' ||
    (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
  );
}

function startStaticDocsServer(rootDistDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
      let pathname;
      try {
        pathname = decodeURIComponent(reqUrl.pathname);
      } catch {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Invalid URL encoding');
        return;
      }

      if (pathname === '/' || pathname === BASE_PREFIX) {
        res.writeHead(302, { Location: `${BASE_PREFIX}/` });
        res.end();
        return;
      }

      if (!pathname.startsWith(`${BASE_PREFIX}/`)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found outside base path');
        return;
      }

      let relPath = pathname.slice(BASE_PREFIX.length + 1);
      if (relPath === '' || relPath.endsWith('/')) {
        relPath += 'index.html';
      }

      const distRoot = path.resolve(rootDistDir);
      let targetFile = path.resolve(distRoot, relPath);
      if (!isWithinDirectory(distRoot, targetFile)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
        if (fs.existsSync(`${targetFile}.html`)) {
          targetFile = `${targetFile}.html`;
        } else if (fs.existsSync(path.join(targetFile, 'index.html'))) {
          targetFile = path.join(targetFile, 'index.html');
        } else {
          const notFoundPage = path.join(distRoot, '404.html');
          if (fs.existsSync(notFoundPage)) {
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(fs.readFileSync(notFoundPage));
          } else {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('404 Not Found');
          }
          return;
        }
      }

      const ext = path.extname(targetFile).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES.get(ext) ?? 'application/octet-stream'
      });
      res.end(fs.readFileSync(targetFile));
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to bind docs static server port'));
        return;
      }
      resolve({ server, origin: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function openSearchModal(page) {
  const input = page.locator('#localsearch-input');
  if (!(await input.isVisible())) {
    await page.locator('.VPNavBarSearch button').first().click();
    await input.waitFor({ state: 'visible', timeout: 15_000 });
  }
}

async function runSearchQuery(page, query, expectResults = true) {
  await openSearchModal(page);
  const input = page.locator('#localsearch-input');
  await input.fill('');
  // 等待 VitePress watchDebounced 清空上一次搜索结果，避免读到旧结果
  await page.waitForFunction(
    () => globalThis.document.querySelectorAll('#localsearch-list a.result').length === 0,
    undefined,
    { timeout: 10_000 }
  );
  await input.fill(query);
  if (expectResults) {
    await page
      .locator('#localsearch-list a.result')
      .first()
      .waitFor({ state: 'visible', timeout: 15_000 });
  } else {
    await page.locator('.no-results').first().waitFor({ state: 'visible', timeout: 15_000 });
  }
  const results = page.locator('#localsearch-list a.result');
  const count = await results.count();
  const items = [];
  for (let i = 0; i < Math.min(count, 8); i += 1) {
    const href = (await results.nth(i).getAttribute('href')) ?? '';
    const text = normalizeWhitespace(await results.nth(i).textContent());
    items.push({ href, text });
  }
  const emptyText = expectResults
    ? ''
    : normalizeWhitespace(await page.locator('.no-results').first().textContent());
  return { count, items, emptyText };
}

/**
 * R5：独立从 handbook/ 读取全部期望条款与来源，在真实构建后的 Chromium DOM 中逐行核对表格渲染文本与结构。
 */
async function verifyRenderedTablesAgainstHandbook(page, baseUrl, handbookData) {
  const rulesByChapter = new Map();
  for (const r of handbookData.rules) {
    const ch = r.metadata.chapter;
    if (!rulesByChapter.has(ch)) rulesByChapter.set(ch, []);
    rulesByChapter.get(ch).push(r.metadata);
  }

  // 1. 核对全部 20 章目录表的每一行（覆盖事实源中的全部中文标题、等级、检查方式非空、锚点链接、无斜体误解析与无多余反斜线）
  let verifiedZhChapterRows = 0;
  for (const ch of handbookData.chaptersRegistry.chapters) {
    const expectedRules = rulesByChapter.get(ch.code) ?? [];
    await page.goto(`${baseUrl}/guide/ch${ch.code}.html`, { waitUntil: 'load' });
    await page.locator('.vp-doc table').waitFor({ state: 'visible', timeout: 15_000 });
    const tableInfo = await page.evaluate(() => {
      const table = globalThis.document.querySelector('.vp-doc table');
      if (!table) return null;
      const rows = [...table.querySelectorAll('tbody tr')].map((tr) => {
        const tds = [...tr.querySelectorAll('td')];
        return {
          cells: tds.map((td) => (td.textContent ?? '').replace(/\s+/g, ' ').trim()),
          emCount: tds.reduce((acc, td) => acc + td.querySelectorAll('em').length, 0),
          firstLinkHref: tds[0]?.querySelector('a')?.getAttribute('href') ?? ''
        };
      });
      const h2Ids = [...globalThis.document.querySelectorAll('.vp-doc h2[id]')].map((el) => el.id);
      return { rows, h2Ids };
    });

    assert(tableInfo !== null, `Missing overview table on /guide/ch${ch.code}.html`);
    assert(
      tableInfo.rows.length === expectedRules.length,
      `/guide/ch${ch.code}.html table row count ${tableInfo.rows.length} != expected ${expectedRules.length}`
    );

    for (let i = 0; i < expectedRules.length; i += 1) {
      const exp = expectedRules[i];
      const row = tableInfo.rows[i];
      assert(
        row.cells.length === 4,
        `/guide/ch${ch.code}.html row ${exp.id} expected 4 columns, got ${row.cells.length}`
      );
      assert(row.cells[0] === exp.id, `Ch${ch.code} col0 "${row.cells[0]}" != "${exp.id}"`);
      assert(
        row.cells[1] === `【${exp.level}】`,
        `Ch${ch.code} ${exp.id} level "${row.cells[1]}" != "【${exp.level}】"`
      );
      assert(
        row.cells[2] === normalizeWhitespace(exp.titleZh),
        `Ch${ch.code} ${exp.id} rendered titleZh "${row.cells[2]}" != SSoT "${normalizeWhitespace(exp.titleZh)}"`
      );
      assert(
        row.cells[3].length > 0,
        `Ch${ch.code} ${exp.id} rendered verification column is empty (possible unescaped pipe truncation)`
      );
      assert(
        row.emCount === 0,
        `Ch${ch.code} ${exp.id} has unexpected <em> tags inside table row (possible unescaped * emphasis)`
      );
      assert(
        row.firstLinkHref === `#${exp.id.toLowerCase()}`,
        `Ch${ch.code} ${exp.id} link "${row.firstLinkHref}" != "#${exp.id.toLowerCase()}"`
      );
      assert(
        tableInfo.h2Ids.includes(exp.id.toLowerCase()),
        `Ch${ch.code} missing <h2> anchor #${exp.id.toLowerCase()}`
      );
      verifiedZhChapterRows += 1;
    }
  }
  assert(
    verifiedZhChapterRows === handbookData.rules.length,
    `Expected ${handbookData.rules.length} verified ZH chapter rows, got ${verifiedZhChapterRows}`
  );
  console.log(
    `  ✓ [docs-html-tables:zh-chapters] Verified all ${verifiedZhChapterRows} rule rows & #anchors across ${handbookData.chaptersRegistry.chapters.length} chapters`
  );

  // 2. 核对 /guide/appendix-gates.html 的门禁映射表与规范来源登记表（全部来源）
  await page.goto(`${baseUrl}/guide/appendix-gates.html`, { waitUntil: 'load' });
  const appendixTables = await page.evaluate(() => {
    const tables = [...globalThis.document.querySelectorAll('.vp-doc table')];
    return tables.map((table) =>
      [...table.querySelectorAll('tbody tr')].map((tr) => {
        const tds = [...tr.querySelectorAll('td')];
        return {
          cells: tds.map((td) => (td.textContent ?? '').replace(/\s+/g, ' ').trim()),
          emCount: tds.reduce((acc, td) => acc + td.querySelectorAll('em').length, 0),
          firstLinkHref: tds[0]?.querySelector('a')?.getAttribute('href') ?? ''
        };
      })
    );
  });
  assert(
    appendixTables.length >= 2,
    `Expected >= 2 tables on /guide/appendix-gates.html, got ${appendixTables.length}`
  );

  const gateRows = appendixTables[0];
  assert(
    gateRows.length === handbookData.rules.length,
    `appendix-gates table 1 row count ${gateRows.length} != ${handbookData.rules.length}`
  );
  for (let i = 0; i < handbookData.rules.length; i += 1) {
    const exp = handbookData.rules[i].metadata;
    const row = gateRows[i];
    assert(
      row.cells.length === 7,
      `appendix-gates ${exp.id} expected 7 cols, got ${row.cells.length}`
    );
    assert(row.cells[0] === exp.id, `appendix-gates row ${i} id "${row.cells[0]}" != "${exp.id}"`);
    assert(
      row.cells[6] === normalizeWhitespace(exp.verification.coverageSummary),
      `appendix-gates ${exp.id} coverageSummary mismatch:\n  actual: ${row.cells[6]}\n  expect: ${normalizeWhitespace(exp.verification.coverageSummary)}`
    );
    assert(
      row.firstLinkHref.endsWith(`/ch${exp.chapter}.html#${exp.id.toLowerCase()}`) ||
        row.firstLinkHref === `./ch${exp.chapter}.html#${exp.id.toLowerCase()}`,
      `appendix-gates ${exp.id} unexpected href "${row.firstLinkHref}"`
    );
    assert(row.emCount === 0, `appendix-gates ${exp.id} has unexpected <em> formatting`);
  }

  const sourceRows = appendixTables[1];
  const expectedSources = handbookData.sourcesRegistry.sources;
  assert(
    sourceRows.length === expectedSources.length,
    `appendix-gates sources row count ${sourceRows.length} != ${expectedSources.length}`
  );
  for (let i = 0; i < expectedSources.length; i += 1) {
    const exp = expectedSources[i];
    const row = sourceRows[i];
    assert(
      row.cells.length === 6,
      `sources row ${exp.key} expected 6 cols, got ${row.cells.length}`
    );
    assert(row.cells[0] === exp.key, `sources row ${i} key "${row.cells[0]}" != "${exp.key}"`);
    assert(row.cells[1] === exp.type, `sources ${exp.key} type "${row.cells[1]}" != "${exp.type}"`);
    assert(
      row.cells[2] === normalizeWhitespace(exp.name),
      `sources ${exp.key} rendered name "${row.cells[2]}" != "${normalizeWhitespace(exp.name)}"`
    );
    assert(
      row.cells[3] === normalizeWhitespace(exp.section),
      `sources ${exp.key} rendered section "${row.cells[3]}" != "${normalizeWhitespace(exp.section)}"`
    );
    assert(
      row.cells[4] === normalizeWhitespace(exp.appliesToVersion ?? '—'),
      `sources ${exp.key} rendered version "${row.cells[4]}" != "${normalizeWhitespace(exp.appliesToVersion ?? '—')}"`
    );
    assert(row.cells[5] === exp.verifiedAt, `sources ${exp.key} verifiedAt mismatch`);
    assert(row.emCount === 0, `sources ${exp.key} has unexpected <em> emphasis`);
  }
  console.log(
    `  ✓ [docs-html-tables:appendix] Verified ${gateRows.length} gate rows + ${sourceRows.length} source rows (including ||, *, <, >)`
  );

  // 3. 核对 /en/rule-reference.html 英文速查总表与逐条英文锚点卡片
  await page.goto(`${baseUrl}/en/rule-reference.html`, { waitUntil: 'load' });
  const enPageInfo = await page.evaluate(() => {
    const table = globalThis.document.querySelector('.vp-doc table');
    const rows = table
      ? [...table.querySelectorAll('tbody tr')].map((tr) => {
          const tds = [...tr.querySelectorAll('td')];
          return {
            cells: tds.map((td) => (td.textContent ?? '').replace(/\s+/g, ' ').trim()),
            emCount: tds.reduce((acc, td) => acc + td.querySelectorAll('em').length, 0),
            firstLinkHref: tds[0]?.querySelector('a')?.getAttribute('href') ?? ''
          };
        })
      : [];
    const h3Ids = [...globalThis.document.querySelectorAll('.vp-doc h3[id]')].map((el) => el.id);
    return { rows, h3Ids };
  });

  assert(
    enPageInfo.rows.length === handbookData.rules.length,
    `EN rule-reference row count ${enPageInfo.rows.length} != ${handbookData.rules.length}`
  );
  for (let i = 0; i < handbookData.rules.length; i += 1) {
    const exp = handbookData.rules[i].metadata;
    const row = enPageInfo.rows[i];
    assert(row.cells.length === 7, `EN row ${exp.id} expected 7 cols, got ${row.cells.length}`);
    assert(row.cells[0] === exp.id, `EN row ${i} id "${row.cells[0]}" != "${exp.id}"`);
    assert(
      row.cells[1] === LEVEL_EN_MAP.get(exp.level),
      `EN ${exp.id} level "${row.cells[1]}" != "${LEVEL_EN_MAP.get(exp.level)}"`
    );
    assert(row.cells[2] === `Ch${exp.chapter}`, `EN ${exp.id} chapter "${row.cells[2]}" mismatch`);
    assert(row.cells[3] === exp.domain, `EN ${exp.id} domain "${row.cells[3]}" mismatch`);
    assert(
      row.cells[4] === normalizeWhitespace(exp.summaryEn),
      `EN ${exp.id} rendered summaryEn mismatch:\n  actual: ${row.cells[4]}\n  expect: ${normalizeWhitespace(exp.summaryEn)}`
    );
    assert(
      row.cells[5].includes('Hosts:'),
      `EN ${exp.id} scope column corrupted: "${row.cells[5]}"`
    );
    assert(row.cells[6].length > 0, `EN ${exp.id} verification column empty`);
    assert(
      row.emCount === 0,
      `EN ${exp.id} has unexpected <em> tags inside table row (e.g. unescaped VITE_* / NEXT_PUBLIC_*)`
    );
    assert(
      row.firstLinkHref.endsWith(`/guide/ch${exp.chapter}.html#${exp.id.toLowerCase()}`),
      `EN ${exp.id} link "${row.firstLinkHref}" does not point to /guide/ch${exp.chapter}.html#${exp.id.toLowerCase()}`
    );
    assert(
      enPageInfo.h3Ids.includes(exp.id.toLowerCase()),
      `EN rule-reference missing per-rule anchor heading #${exp.id.toLowerCase()}`
    );
  }
  console.log(
    `  ✓ [docs-html-tables:en-reference] Verified all ${enPageInfo.rows.length} EN summary rows (exact summaryEn parity, 0 column shift, 0 accidental <em>) + ${enPageInfo.h3Ids.length} EN rule anchors`
  );
}

/**
 * 确认命中锚点（可能是 ### 正例 / ### 正文规定）确实归属于目标规则的 ## 标题之下，防止“命中同章任意锚点”假通过（R7）。
 */
async function assertTargetAnchorBelongsToRule(page, expectedRuleId, expectedUrl) {
  const expectedAnchor = expectedRuleId.toLowerCase();
  // VitePress 先更新 history，再异步加载章节。URL 命中时，正文可能仍是上一页。
  const id = decodeURIComponent(expectedUrl.hash.slice(1));
  const heading = page.locator(`.vp-doc [id=${JSON.stringify(id)}]`);
  await heading.waitFor({ state: 'visible', timeout: 10_000 });
  const ownerId = await heading.evaluate((target) => {
    if (target.tagName === 'H2' || target.tagName === 'H3') {
      if (target.id.startsWith('fe-')) return target.id;
    }
    let cursor = target.previousElementSibling;
    while (cursor) {
      if (cursor.tagName === 'H2' && cursor.id.startsWith('fe-')) {
        return cursor.id;
      }
      cursor = cursor.previousElementSibling;
    }
    return null;
  });
  assert(
    page.url() === expectedUrl.href,
    `Unexpected landed URL "${page.url()}" for ${expectedUrl.href}`
  );
  assert(
    ownerId === expectedAnchor,
    `Expected landed anchor "${page.url()}" to belong to rule #${expectedAnchor}, but resolved owner was "${String(ownerId)}"`
  );
}

async function clickSearchResult(page, href, expectedUrl) {
  await page.locator(`#localsearch-list a.result[href="${href}"]`).first().click();
  await page.waitForURL((url) => url.href === expectedUrl.href, { timeout: 10_000 });
}

// 在新文档中重放真实搜索。扣住章节模块，确定 URL 已变更、正文尚未挂载后再放行。
async function verifyDelayedSearchLanding(page, baseUrl, tc, href, expectedUrl) {
  const chunk = `**/assets/guide_ch${tc.chapter}.md.*.js`;
  const release = Promise.withResolvers();
  let intercepted = false;
  const hold = async (route) => {
    intercepted = true;
    await release.promise;
    await route.continue();
  };
  await page.route(chunk, hold);
  try {
    await page.goto(`${baseUrl}/`, { waitUntil: 'load' });
    await runSearchQuery(page, tc.query);
    await Promise.all([
      intercepted || page.waitForRequest(chunk, { timeout: 10_000 }),
      clickSearchResult(page, href, expectedUrl)
    ]);
    const missing = await page.evaluate(
      (id) => !globalThis.document.getElementById(id),
      decodeURIComponent(expectedUrl.hash.slice(1))
    );
    assert(missing, 'Delayed navigation did not exercise the pending chapter');
    const checking = assertTargetAnchorBelongsToRule(page, tc.expectedRuleId, expectedUrl);
    release.resolve();
    await checking;
    assert(intercepted, 'Chapter request was not intercepted');
    await rejects(assertTargetAnchorBelongsToRule(page, tc.wrongRuleId, expectedUrl), (error) =>
      error.message.includes(`resolved owner was "${tc.expectedRuleId.toLowerCase()}"`)
    );
    console.log('  ✓ [docs-search:delayed-owner] Delayed chapter loaded, wrong owner rejected');
  } finally {
    release.resolve();
    await page.unroute(chunk, hold);
  }
}

async function verifyReadingPaths(page, baseUrl, rules) {
  const chapters = new Map(rules.map(({ metadata }) => [metadata.id, metadata.chapter]));
  for (const english of [false, true]) {
    const home = english ? '/en/' : '/';
    const scenario = home + 'scenarios.html';
    const ai = english ? '/en/ai.html' : '/ai-and-skills.html';
    const reference = (id) =>
      english ? '/en/rule-reference.html' : `/guide/ch${chapters.get(id)}.html`;
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(baseUrl + home);
    const enter = async (locator) => {
      await locator.focus();
      await page.keyboard.press('Enter');
    };
    const checkWidth = async () => {
      await page.evaluate(() => globalThis.document.fonts.ready.then(() => undefined));
      assert(
        await page.evaluate(
          () => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth
        ),
        `Horizontal overflow at 320px: ${page.url()}`
      );
    };
    await checkWidth();
    await enter(page.locator(`.VPHero a[href$="${scenario}"]`));
    await page.waitForURL(baseUrl + scenario);
    const doc = page.locator('.vp-doc');
    await doc.locator('#search').waitFor();
    await checkWidth();
    const verifyLinks = async () => {
      const links = await doc
        .locator('a[href]')
        .evaluateAll((anchors) =>
          anchors.map((a) => ({ text: a.textContent.trim(), href: a.href }))
        );
      const refs = links.filter((a) => a.text.startsWith('FE-'));
      assert(refs.length > 0, `No rule links on ${page.url()}`);
      for (const { text: id, href } of refs) {
        const expected = baseUrl + reference(id) + '#' + id.toLowerCase();
        assert(chapters.has(id) && href === expected, `Mismatched rule link ${id}: ${href}`);
      }
      const errors = await page.evaluate(async (links) => {
        const docs = new Map();
        const broken = [];
        for (const { href } of links) {
          const url = new URL(href);
          if (url.origin !== globalThis.location.origin) continue;
          if (!docs.has(url.pathname)) {
            const res = await fetch(url.pathname);
            docs.set(
              url.pathname,
              res.ok
                ? new globalThis.DOMParser().parseFromString(await res.text(), 'text/html')
                : null
            );
          }
          const target = docs.get(url.pathname);
          if (
            !target ||
            (url.hash && !target.getElementById(decodeURIComponent(url.hash.slice(1))))
          )
            broken.push(href);
        }
        return broken;
      }, links);
      assert(!errors.length, `Broken guide links: ${errors.join(', ')}`);
    };
    await verifyLinks();
    await enter(doc.locator('a[href="#search"]').first());
    await page.waitForURL(baseUrl + scenario + '#search');
    await enter(doc.getByRole('link', { name: 'FE-ASYNC-001', exact: true }).first());
    await assertTargetAnchorBelongsToRule(
      page,
      'FE-ASYNC-001',
      new URL(baseUrl + reference('FE-ASYNC-001') + '#fe-async-001')
    );
    await page.goto(baseUrl + scenario + '#search');
    await doc.getByRole('link', { name: 'Rule Explorer', exact: true }).first().click();
    await page.waitForURL(baseUrl + '/examples.html');
    await doc.getByRole('heading', { name: '从筛选到恢复' }).waitFor();
    await enter(doc.locator('a[href$="scenarios.html#review"]').first());
    await page.waitForURL(baseUrl + '/scenarios.html#review');
    await doc.locator('#review').waitFor();
    await page.goto(baseUrl + home);
    await page.locator(`.VPHero a[href$="${ai}"]`).click();
    await page.waitForURL(baseUrl + ai);
    await doc
      .locator('h3')
      .filter({ hasText: english ? 'API consistency review' : '接口一致性审核' })
      .waitFor();
    const sections = await doc.locator('h3').allTextContents();
    const exceptionTitle = english ? 'Record a mandatory-rule exception' : '记录强制规则例外';
    assert(
      sections.length === 10 &&
        sections.filter((title) => title.includes(exceptionTitle)).length === 1,
      `Expected nine task prompts and an exception record on ${ai}`
    );
    await checkWidth();
    await verifyLinks();
    console.log(
      `  ✓ [reading] ${scenario} -> rule, example, checklist and ${ai} with keyboard at 320px`
    );
  }
  await page.setViewportSize({ width: 1280, height: 800 });
}

async function main() {
  const extraArgs = process.argv.slice(2);
  if (extraArgs.length > 0) {
    throw new Error(`Unknown CLI argument(s): ${extraArgs.join(' ')}. Usage: npm run verify:docs`);
  }

  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error(
      'Built VitePress site not found at site/.vitepress/dist/. Run `npm run docs:build` first.'
    );
  }

  const handbookRes = validateHandbook(repoRoot, { checkFileRefs: false });
  assert(
    handbookRes.valid && handbookRes.data,
    `Handbook validation failed prior to docs verification: ${JSON.stringify(handbookRes.errors)}`
  );
  const handbookData = handbookRes.data;

  const { server, origin } = await startStaticDocsServer(distDir);
  const baseUrl = `${origin}${BASE_PREFIX}`;
  let browser = null;

  try {
    // 1. 静态 HTTP 检查：首页、全部已登记章节、英文入口、门禁附录与各指南页面均返回 200
    const requiredPaths = [
      '/',
      '/getting-started.html',
      '/examples.html',
      '/scenarios.html',
      '/en/scenarios.html',
      '/en/ai.html',
      '/ai-and-skills.html',
      '/contributing.html',
      '/guide/overview.html',
      '/guide/appendix-gates.html',
      '/en/',
      '/en/getting-started.html',
      '/en/rule-reference.html'
    ];
    for (const ch of handbookData.chaptersRegistry.chapters) {
      requiredPaths.push(`/guide/ch${ch.code}.html`);
    }

    for (const rel of requiredPaths) {
      const resp = await fetch(`${baseUrl}${rel}`);
      assert(resp.status === 200, `Expected HTTP 200 for ${rel}, got ${resp.status}`);
      const html = await resp.text();
      assert(
        !/href=["'][^"']*\/editors(?:\.html|\/|["'])/.test(html),
        `Stale editors link in ${rel}`
      );
      assert(html.includes('<h1'), `Missing <h1> heading in built page ${rel}`);
    }

    const retired = await fetch(`${baseUrl}/editors.html`);
    assert(retired.status === 404, 'Retired page is still reachable');
    // 检查 404 页面
    const notFoundResp = await fetch(`${baseUrl}/non-existent-route-verify-404`);
    assert(
      notFoundResp.status === 404,
      `Expected HTTP 404 for unknown route, got ${notFoundResp.status}`
    );

    // 2. 真实 Chromium 浏览器交互、DOM 表格逐行核对与全量站内搜索验证
    browser = await chromium.launch({ headless: true, channel: 'chromium' });
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        pageErrors.push(`console.error: ${msg.text()}`);
      }
    });

    // R5: 构建后真实 HTML 表格与 handbook 唯一事实源逐行对账
    await verifyRenderedTablesAgainstHandbook(page, baseUrl, handbookData);
    await verifyReadingPaths(page, baseUrl, handbookData.rules);

    // 首页桌面端零横向溢出
    await page.goto(`${baseUrl}/`, { waitUntil: 'load' });
    const homeOverflow1280 = await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth > globalThis.window.innerWidth
    );
    assert(!homeOverflow1280, 'Docs home page overflowed horizontally at 1280px');

    // R7-A: 中文站全部完整 ID 与紧凑 ID 检索（首项精准命中对应章节锚点）
    for (const rule of handbookData.rules) {
      const meta = rule.metadata;
      const expectedHrefPart = `/guide/ch${meta.chapter}.html#${meta.id.toLowerCase()}`;

      const fullRes = await runSearchQuery(page, meta.id);
      assert(
        fullRes.count > 0 && fullRes.items[0].href.includes(expectedHrefPart),
        `ZH full-ID search "${meta.id}" expected top hit "${expectedHrefPart}", got: ${JSON.stringify(fullRes.items.slice(0, 3))}`
      );

      const compactId = meta.id.toLowerCase().replace(/-/g, '');
      const compactRes = await runSearchQuery(page, compactId);
      assert(
        compactRes.count > 0 && compactRes.items[0].href.includes(expectedHrefPart),
        `ZH compact-ID search "${compactId}" expected top hit "${expectedHrefPart}", got: ${JSON.stringify(compactRes.items.slice(0, 3))}`
      );
    }
    console.log(
      `  ✓ [docs-search:zh-all-ids] All ${handbookData.rules.length} full IDs + ${handbookData.rules.length} compact IDs ranked #1 on ZH site`
    );

    // R7-B: 事实源独有关键词、多关键词、框架 API 与工具规则键检索
    const zhKeywordCases = [
      { label: 'modal-focus', query: '弹窗焦点恢复', expectedRuleId: 'FE-A11Y-001', chapter: '13' },
      { label: 'ssot-kw-zh-1', query: '零值丢失', expectedRuleId: 'FE-GEN-001', chapter: '01' },
      {
        label: 'ssot-kw-en-1',
        query: 'zero value bug',
        expectedRuleId: 'FE-GEN-001',
        chapter: '01'
      },
      {
        label: 'ssot-kw-zh-2',
        query: 'Vue侦听器清理',
        expectedRuleId: 'FE-VUE-002',
        chapter: '08'
      },
      {
        label: 'ssot-kw-en-2',
        query: 'watchEffect teardown',
        expectedRuleId: 'FE-VUE-002',
        chapter: '08'
      },
      { label: 'zh-keyword', query: '表单按钮', expectedRuleId: 'FE-HTML-001', chapter: '02' },
      {
        label: 'en-keyword',
        query: 'floating promises',
        expectedRuleId: 'FE-TS-001',
        chapter: '05'
      },
      {
        label: 'multi-keyword-ssr',
        query: 'Next.js Server Component',
        expectedRuleId: 'FE-SSR-002',
        chapter: '11'
      },
      {
        label: 'tool-key-hyphen',
        query: 'no-unsafe-finally',
        expectedRuleId: 'FE-JS-001',
        chapter: '04'
      },
      {
        label: 'tool-key-scoped-slash',
        query: '@typescript-eslint/no-floating-promises',
        expectedRuleId: 'FE-TS-001',
        chapter: '05'
      },
      {
        label: 'tool-key-react',
        query: 'react-hooks/rules-of-hooks',
        expectedRuleId: 'FE-REACT-002',
        chapter: '07'
      },
      {
        label: 'ai-fake-export',
        query: '假导出',
        expectedRuleId: 'FE-AGT-004',
        chapter: '19'
      },
      {
        label: 'file-preview',
        query: '文件预览',
        expectedRuleId: 'FE-SEC-005',
        chapter: '15'
      },
      {
        label: 'source-map',
        query: '源码映射',
        expectedRuleId: 'FE-ENG-004',
        chapter: '16'
      },
      {
        label: 'partial-success',
        query: '部分成功',
        expectedRuleId: 'FE-API-006',
        chapter: '12'
      },
      {
        label: 'framework-api',
        query: 'onWatcherCleanup',
        expectedRuleId: 'FE-VUE-002',
        chapter: '08',
        wrongRuleId: 'FE-VUE-001',
        verifyOwnerViaNavigation: true
      }
    ];

    for (const tc of zhKeywordCases) {
      const res = await runSearchQuery(page, tc.query);
      const exactAnchor = `/guide/ch${tc.chapter}.html#${tc.expectedRuleId.toLowerCase()}`;
      const sameChapterPrefix = `/guide/ch${tc.chapter}.html#`;
      const matchedItem = res.items.find(
        (item) =>
          item.href.includes(exactAnchor) ||
          (tc.verifyOwnerViaNavigation &&
            item.href.includes(sameChapterPrefix) &&
            item.text.includes(tc.expectedRuleId))
      );
      assert(
        matchedItem !== undefined,
        `ZH search [${tc.label}] ("${tc.query}") did not hit ${tc.expectedRuleId} (${exactAnchor}). Actual: ${JSON.stringify(res.items.slice(0, 4))}`
      );
      console.log(`  ✓ [docs-search:${tc.label}] "${tc.query}" -> ${matchedItem.href}`);

      if (
        tc.verifyOwnerViaNavigation ||
        ['ai-fake-export', 'file-preview', 'source-map', 'partial-success'].includes(tc.label)
      ) {
        // 同时验证地址和正文，避免只跳到正确的章节。
        const expectedUrl = new URL(matchedItem.href, page.url());
        assert(
          expectedUrl.origin === origin &&
            expectedUrl.pathname === `${BASE_PREFIX}/guide/ch${tc.chapter}.html` &&
            expectedUrl.hash,
          `Unexpected search target: ${matchedItem.href}`
        );
        await clickSearchResult(page, matchedItem.href, expectedUrl);
        await assertTargetAnchorBelongsToRule(page, tc.expectedRuleId, expectedUrl);
        console.log(
          `  ✓ [docs-search:${tc.label}:owner] Landed URL ${page.url()} verified under #${tc.expectedRuleId.toLowerCase()}`
        );
        if (tc.verifyOwnerViaNavigation) {
          await verifyDelayedSearchLanding(page, baseUrl, tc, matchedItem.href, expectedUrl);
        }
      }
    }

    // 无结果场景
    const noRes = await runSearchQuery(page, 'xyzzzzz_nonexistent_9999', false);
    assert(noRes.count === 0, `Expected 0 results for nonexistent query, got ${noRes.count}`);
    console.log('  ✓ [docs-search:no-results] returned 0 results cleanly');

    // 键盘 Enter 导航与鼠标点击导航验证（ZH）
    await runSearchQuery(page, 'FE-API-001');
    await page.locator('#localsearch-input').press('Enter');
    await page.waitForURL(
      (u) => u.pathname.endsWith('/guide/ch12.html') && u.hash === '#fe-api-001'
    );
    await page.locator('#fe-api-001').waitFor({ state: 'visible', timeout: 10_000 });
    console.log('  ✓ [docs-nav:zh-enter] Keyboard Enter navigated to /guide/ch12.html#fe-api-001');

    // R7-C: 英文站精确规则定位搜索（禁止仅跳到 /en/rule-reference.html 顶部）
    await page.goto(`${baseUrl}/en/`, { waitUntil: 'load' });
    for (const {
      metadata: { id }
    } of handbookData.rules) {
      const anchor = `/en/rule-reference.html#${id.toLowerCase()}`;
      for (const query of [id, id.toLowerCase().replace(/-/g, '')]) {
        const result = await runSearchQuery(page, query);
        assert(
          result.count > 0 && result.items[0].href.endsWith(anchor),
          `EN search ${query}: expected first result ${anchor}, got ${JSON.stringify(result.items[0])}`
        );
      }
    }
    console.log(
      `  ✓ [docs-search:en-all-ids] All ${handbookData.rules.length} full IDs + ${handbookData.rules.length} compact IDs ranked #1 on EN site`
    );
    const enSearchCases = [
      { label: 'modal-dialog', query: 'modal dialog', expectedRuleId: 'FE-A11Y-001' },
      { label: 'en-id-gen', query: 'FE-GEN-001', expectedRuleId: 'FE-GEN-001' },
      { label: 'en-compact-api', query: 'feapi001', expectedRuleId: 'FE-API-001' },
      { label: 'en-id-vue', query: 'FE-VUE-002', expectedRuleId: 'FE-VUE-002' },
      { label: 'en-kw-ts', query: 'floating promises', expectedRuleId: 'FE-TS-001' },
      { label: 'en-api-vue', query: 'onWatcherCleanup', expectedRuleId: 'FE-VUE-002' },
      { label: 'en-ssot-kw', query: 'watchEffect teardown', expectedRuleId: 'FE-VUE-002' },
      { label: 'en-zero-bug', query: 'zero value bug', expectedRuleId: 'FE-GEN-001' },
      { label: 'en-fake-export', query: 'fake export', expectedRuleId: 'FE-AGT-004' },
      { label: 'en-file-preview', query: 'file preview', expectedRuleId: 'FE-SEC-005' }
    ];

    for (const tc of enSearchCases) {
      const res = await runSearchQuery(page, tc.query);
      const exactEnAnchor = `/en/rule-reference.html#${tc.expectedRuleId.toLowerCase()}`;
      assert(
        res.count > 0 && res.items[0].href.includes(exactEnAnchor),
        `EN search [${tc.label}] ("${tc.query}") must hit exact rule anchor "${exactEnAnchor}" as top result (not page top). Actual: ${JSON.stringify(res.items.slice(0, 4))}`
      );
      console.log(`  ✓ [docs-search:${tc.label}] "${tc.query}" -> ${res.items[0].href}`);
      if (tc.label === 'en-fake-export' || tc.label === 'en-file-preview') {
        const expectedUrl = new URL(res.items[0].href, page.url());
        await clickSearchResult(page, res.items[0].href, expectedUrl);
        await assertTargetAnchorBelongsToRule(page, tc.expectedRuleId, expectedUrl);
      }
    }

    // 英文站点击精确搜索结果 -> 落地 #fe-vue-002 -> 点击英文卡片内的权威中文条款直达链接 -> 落地 /guide/ch08.html#fe-vue-002
    await runSearchQuery(page, 'FE-VUE-002');
    await page
      .locator('#localsearch-list a.result[href*="/en/rule-reference.html#fe-vue-002"]')
      .first()
      .click();
    await page.waitForURL(
      (u) => u.pathname.endsWith('/en/rule-reference.html') && u.hash === '#fe-vue-002'
    );
    await page.locator('#fe-vue-002').waitFor({ state: 'visible', timeout: 10_000 });

    const jumpToZh = page.locator('a[href*="/guide/ch08.html#fe-vue-002"]').last();
    await jumpToZh.click();
    await page.waitForURL(
      (u) => u.pathname.endsWith('/guide/ch08.html') && u.hash === '#fe-vue-002'
    );
    await page.locator('#fe-vue-002').waitFor({ state: 'visible', timeout: 10_000 });
    console.log(
      '  ✓ [docs-i18n:en-exact-jump] EN search -> /en/rule-reference.html#fe-vue-002 -> ZH /guide/ch08.html#fe-vue-002'
    );

    // R7-D: 320px 窄屏移动端强制断言导航菜单按钮可见、打开抽屉、选取章节、抽屉关闭、零整页横向溢出
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${baseUrl}/guide/ch07.html`, { waitUntil: 'load' });
    const overflow320Ch07 = await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth > globalThis.window.innerWidth
    );
    assert(!overflow320Ch07, 'Docs chapter page /guide/ch07.html overflowed horizontally at 320px');

    const menuBtn = page.locator('button.menu').first();
    await menuBtn.waitFor({ state: 'visible', timeout: 5_000 });
    const sidebarDrawer = page.locator('.VPSidebar.open');
    await menuBtn.press('Enter');
    await sidebarDrawer.waitFor({ state: 'visible' });
    await page.waitForFunction(
      () => globalThis.document.activeElement?.closest('.VPSidebar.open') !== null
    );
    await page.keyboard.press('Tab');
    assert(
      await sidebarDrawer.evaluate((el) => el.contains(globalThis.document.activeElement)),
      'Tab lost drawer focus'
    );
    await page.keyboard.press('Escape');
    await sidebarDrawer.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => globalThis.document.activeElement?.matches('button.menu'));
    await menuBtn.click();
    await sidebarDrawer.waitFor({ state: 'visible', timeout: 5_000 });

    // 在移动抽屉中真实点击第 08 章链接并验证导航与抽屉收起
    const ch08NavLink = sidebarDrawer.locator('a[href*="/guide/ch08"]').first();
    await ch08NavLink.waitFor({ state: 'visible', timeout: 5_000 });
    await ch08NavLink.click();
    await page.waitForURL((u) => u.pathname.endsWith('/guide/ch08.html'));
    await page.waitForFunction(
      () => globalThis.document.querySelector('.VPSidebar.open') === null,
      undefined,
      { timeout: 5_000 }
    );
    await menuBtn.press('Enter');
    await sidebarDrawer.waitFor({ state: 'visible' });
    await sidebarDrawer.locator('a[href*="/guide/ch07"]').first().press('Enter');
    await page.waitForURL((u) => u.pathname.endsWith('/guide/ch07.html'));
    await sidebarDrawer.waitFor({ state: 'hidden' });
    await menuBtn.press('Enter');
    await ch08NavLink.press('Enter');
    await page.waitForURL((u) => u.pathname.endsWith('/guide/ch08.html'));
    await sidebarDrawer.waitFor({ state: 'hidden' });
    const overflow320Ch08 = await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth > globalThis.window.innerWidth
    );
    assert(!overflow320Ch08, 'Docs chapter page /guide/ch08.html overflowed horizontally at 320px');
    console.log(
      '  ✓ [docs-mobile-320] Mandatory 320px menu button visible -> Tab/Escape/refocus -> chapter link click/Enter navigates -> drawer closes -> 0 overflow'
    );

    assert(
      pageErrors.length === 0,
      `Unexpected browser errors on docs site:\n${pageErrors.join('\n')}`
    );
    console.log(
      `✓ Verified built VitePress docs site (${requiredPaths.length} HTTP 200 routes, 404, 100% rendered ZH/EN/sources HTML table parity, ${handbookData.rules.length * 4} ID queries, SSOT keywords, EN exact anchors, mandatory 320px drawer).`
    );
  } finally {
    if (browser) {
      await browser.close();
    }
    await new Promise((resolve) => server.close(() => resolve()));
  }
}

main().catch((error) => {
  console.error(
    'Docs verification FAILED:',
    error instanceof Error ? error.message : String(error)
  );
  process.exit(1);
});
