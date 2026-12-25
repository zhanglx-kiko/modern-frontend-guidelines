import fs from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import path from 'node:path';
import { expect, test as base, type Locator, type Page } from '@playwright/test';
import { parseSafeMarkdownBlocks } from '../../examples/rule-explorer/src/markdown.js';

type Section = 'compliantExamples' | 'nonCompliantExamples';

function example(id: string, lang: string, section: Section = 'compliantExamples'): string {
  const file = path.resolve(import.meta.dirname, '../../generated/explorer/rules', id + '.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as { sections: Record<Section, string> };
  const blocks = parseSafeMarkdownBlocks(data.sections[section]).filter(
    (block) => block.kind === 'code' && block.lang === lang
  );
  const block = blocks[0];
  if (blocks.length !== 1 || block?.kind !== 'code') {
    throw new Error(`Expected one ${lang} block for ${id} / ${section}`);
  }
  return block.text;
}

// 每个用例使用独立的临时端口和内存记录。保留真实的 HTTP、断连、下载和 Blob 读取行为。
const test = base.extend<{
  site: { posted: string[]; created: string[]; openedReports: string[]; release: () => void };
}>({
  site: async ({ page }, use) => {
    const posted: string[] = [];
    const created: string[] = [];
    const openedReports: string[] = [];
    const held = new Set<() => void>();
    const release = () => {
      for (const finish of held) finish();
      held.clear();
    };
    const server = createServer((request, response) => {
      response.setHeader('Cache-Control', 'no-store');
      if (request.method === 'POST' && request.url === '/invite') {
        let email = '';
        request.setEncoding('utf8');
        request.on('data', (part: string) => {
          email += part;
        });
        request.on('end', () => {
          posted.push(email);
          response.setHeader('Content-Type', 'application/json');
          if (email === 'taken@example.org') {
            held.add(() => {
              response.writeHead(422);
              response.end(JSON.stringify({ code: 'MEMBER_EXISTS' }));
            });
            return;
          }
          created.push(email);
          if (email === 'lost@example.org') {
            // 先写出响应头和不完整的定长正文，再切断回执。
            const payload = JSON.stringify({ created: email });
            const partial = payload.slice(0, Math.max(1, payload.length - 1));
            response.writeHead(201, {
              'Content-Length': Buffer.byteLength(payload),
              'Content-Type': 'application/json'
            });
            response.write(partial, () => response.destroy());
            return;
          }
          response.writeHead(201);
          response.end(JSON.stringify({ created: email }));
        });
        return;
      }
      switch (request.url) {
        case '/':
          response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          response.end('<!doctype html><title>样例验收</title>');
          return;
        case '/invitations':
          response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
          response.end(created.join('\n'));
          return;
        case '/login':
          response.writeHead(200, { 'Content-Type': 'text/html' });
          response.end('<h1>Sign in</h1>');
          return;
        case '/report/7':
          openedReports.push(request.url);
          response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
          response.end('七月报表详情');
          return;
        case '/report':
        case '/replacement':
        case '/empty':
          response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
          response.end(
            request.url === '/empty'
              ? ''
              : request.url === '/report'
                ? '入库 13 件\n'
                : '复核 7 件\n'
          );
          return;
        default:
          response.writeHead(404, { 'Content-Type': 'text/plain' });
          response.end('Unavailable');
      }
    });
    server.listen(0, '127.0.0.1');
    try {
      await once(server, 'listening');
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Missing test port');
      await page.goto(`http://127.0.0.1:${address.port}/`);
      await use({ posted, created, openedReports, release });
    } finally {
      release();
      const closed = once(server, 'close');
      server.close();
      server.closeAllConnections();
      await closed;
    }
  }
});

async function expectMarker(control: Locator, label: string, active: boolean) {
  const marker = control.getByText(label, { exact: true });
  if (active) {
    await expect(marker).toBeVisible();
    await expect(marker).toHaveAttribute('aria-hidden', 'true');
  } else {
    await expect(marker).toBeHidden();
  }
}

test('FE-A11Y-005 keeps focus separate from activation and restores the selected tab on reentry', async ({
  page
}) => {
  await page.setContent(example('FE-A11Y-005', 'html'));
  const summary = page.getByRole('tab', { name: '摘要', exact: true });
  const history = page.getByRole('tab', { name: '变更记录', exact: true });
  const panel = page.getByRole('tabpanel');
  async function expectSelection(selected: '摘要' | '变更记录') {
    const first = selected === '摘要';
    await expect(summary).toHaveAttribute('aria-selected', String(first));
    await expect(history).toHaveAttribute('aria-selected', String(!first));
    await expect(panel).toHaveAccessibleName(selected);
    await expect(panel).toHaveText(first ? '待复核' : '昨日提交');
    await expectMarker(summary, '当前', first);
    await expectMarker(history, '当前', !first);
  }
  await page.keyboard.press('Tab');
  await expect(summary).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(history).toBeFocused();
  await expect(history).not.toHaveCSS('outline-style', 'none');
  await expectSelection('摘要');
  await page.keyboard.press('Tab');
  await expect(panel).toBeFocused();
  await expectSelection('摘要');
  await page.keyboard.press('Shift+Tab');
  await expect(summary).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(history).toBeFocused();
  await expectSelection('摘要');
  await page.keyboard.press('Space');
  await expectSelection('变更记录');
  await page.keyboard.press('ArrowRight');
  await expect(summary).toBeFocused();
  await expectSelection('变更记录');
  await page.keyboard.press('Tab');
  await expect(panel).toBeFocused();
  await expectSelection('变更记录');
  await page.keyboard.press('Shift+Tab');
  await expect(history).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(summary).toBeFocused();
  await page.keyboard.press('Enter');
  await expectSelection('摘要');
});

test('FE-REACT-001 sorts frozen input and shows selection independently of focus', async ({
  page
}) => {
  // 在样板目录解析锁定的 React 和 React DOM，直接编译手册 TSX，不写入样板或产物目录。
  const { build, normalizePath } = await import('vite');
  const root = path.resolve(import.meta.dirname, '../../examples/react-next');
  const entry = normalizePath(path.join(root, 'FE-REACT-001.tsx'));
  const source =
    example('FE-REACT-001', 'tsx') +
    `
    import { createRoot } from 'react-dom/client';
    const items = Object.freeze([
      Object.freeze({ id: 'b', title: '排序', priority: 2 }),
      Object.freeze({ id: 'a', title: '键盘', priority: 1 })
    ]);
    createRoot(document.querySelector('main')).render(
      <RuleList items={items} activeCategory="基础" />
    );
  `;
  const built = await build({
    root,
    configFile: false,
    envDir: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'handbook-react-example',
        resolveId: (id) => (normalizePath(id) === entry ? entry : null),
        load: (id) => (normalizePath(id) === entry ? source : null)
      }
    ],
    build: { write: false, lib: { entry, name: 'RuleExample', formats: ['iife'] } }
  });
  const result = Array.isArray(built) ? built[0] : built;
  if (!result || !('output' in result)) throw new Error('Missing React example bundle');
  const chunk = result.output.find((file) => file.type === 'chunk' && file.isEntry);
  if (chunk?.type !== 'chunk') throw new Error('Missing React example entry');
  await page.setContent('<main></main>');
  await page.addScriptTag({ content: chunk.code });
  const buttons = page.getByRole('button');
  const keyboard = buttons.nth(0);
  const sort = buttons.nth(1);
  async function expectToggle(pressed: boolean) {
    await expect(keyboard).toHaveAccessibleName('键盘 (基础:1)');
    await expect(sort).toHaveAccessibleName('排序 (基础:2)');
    await expect(keyboard).toHaveAttribute('aria-pressed', String(pressed));
    await expect(sort).toHaveAttribute('aria-pressed', 'false');
    await expectMarker(keyboard, '已选', pressed);
    await expectMarker(sort, '已选', false);
  }
  await expectToggle(false);
  await keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(sort).toBeFocused();
  await expectToggle(true);
  await keyboard.press('Enter');
  await expectToggle(false);
});

// 同时统计状态写入和实际冒泡的点击，防止多次切换恰好得到正确终态。
async function observeReportActions(page: Page) {
  const counts = await page.locator('#reports').evaluateHandle((list) => {
    const totals = { writes: 0, clicks: 0 };
    new MutationObserver((records) => {
      totals.writes += records.length;
    }).observe(list, { subtree: true, attributeFilter: ['aria-pressed'] });
    document.addEventListener('click', () => totals.clicks++);
    return totals;
  });
  return () => counts.evaluate((totals) => totals);
}

test('FE-HTML-005 toggles once per label, icon or key activation and only the link navigates', async ({
  page,
  site
}) => {
  await page.setContent(example('FE-HTML-005', 'html'));
  const start = page.url();
  const counts = await observeReportActions(page);
  const favorite = page.getByRole('button', { name: /^收藏\s*七月报表$/ });
  const title = page.getByRole('link', { name: '七月报表' });
  async function expectFavorite(pressed: boolean, activations: number) {
    await expect(favorite).toHaveAttribute('aria-pressed', String(pressed));
    await expectMarker(favorite, '已收藏', pressed);
    expect(await counts()).toEqual({ writes: activations, clicks: activations });
    await expect(page).toHaveURL(start);
    expect(site.openedReports).toEqual([]);
  }
  await expectFavorite(false, 0);
  await favorite.getByText('收藏', { exact: true }).click();
  await page.keyboard.press('Shift+Tab');
  await expect(title).toBeFocused();
  await expectFavorite(true, 1);
  await favorite.getByText('★', { exact: true }).click();
  await expectFavorite(false, 2);
  await favorite.press('Enter');
  await expectFavorite(true, 3);
  await favorite.press('Space');
  await expectFavorite(false, 4);
  await title.press('Enter');
  await expect(page).toHaveURL(new URL('/report/7', start).href);
  await expect(page.locator('body')).toHaveText('七月报表详情');
  expect(site.openedReports).toEqual(['/report/7']);
});

test('FE-HTML-005 ignores unrelated row actions and nested ul and ol buttons', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.setContent(example('FE-HTML-005', 'html'));
  const row = page.locator('#reports > li');
  await row.evaluate((outer) => {
    function addAction(parent: Element, name: string, favorite: boolean) {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      if (favorite) button.dataset.action = 'favorite';
      const label = document.createElement('span');
      label.textContent = name;
      button.append(label);
      parent.append(button);
    }
    addAction(outer, '其他操作', false);
    for (const tag of ['ul', 'ol']) {
      const list = document.createElement(tag);
      const item = document.createElement('li');
      addAction(item, tag + ' 内层操作', false);
      addAction(item, tag + ' 内层收藏', true);
      list.append(item);
      outer.append(list);
    }
  });
  const counts = await observeReportActions(page);
  for (const label of ['其他操作', 'ul 内层操作', 'ul 内层收藏', 'ol 内层操作', 'ol 内层收藏']) {
    await row.getByText(label, { exact: true }).click();
  }
  const pressed = await row.locator('button[aria-pressed="true"]').allTextContents();
  expect({ ...(await counts()), pressed }).toEqual({ writes: 0, clicks: 5, pressed: [] });
  await expect(row.locator('button[aria-pressed="false"]')).toHaveCount(6);
  expect(errors).toEqual([]);
});

async function invite(page: Page, section: Section) {
  await page.setContent(example('FE-UX-002', 'html'));
  await page.addScriptTag({
    content:
      example('FE-UX-002', 'js', section) +
      `
      let calls = 0;
      bindInviteForm(document.querySelector('form'), async (email) => {
        calls++;
        const response = await fetch('/invite', {
          method: 'POST', body: email, redirect: 'error', signal: AbortSignal.timeout(10000)
        });
        const receipt = await response.json();
        if (response.status === 201 && receipt.created === email) return { kind: 'created' };
        if (response.status === 422 && receipt.code === 'MEMBER_EXISTS') {
          return { kind: 'rejected', emailError: '该邮箱已加入团队，请更换工作邮箱' };
        }
        throw new Error('Unknown receipt');
      });
      window.callCount = () => calls;
    `
  });
  const email = page.getByRole('textbox', { name: '工作邮箱（必填）' });
  const submit = page.getByRole('button', { name: '发送邀请' });
  const status = page.getByRole('status');
  const calls = () =>
    page.evaluate(() => {
      const target: Window & { callCount?: () => number } = window;
      if (!target.callCount) throw new Error('Missing call counter');
      return target.callCount();
    });
  return { email, submit, status, calls };
}

test('FE-UX-002 validates, guards repeated submissions, preserves rejected input and creates once', async ({
  page,
  site
}) => {
  const { email, submit, status, calls } = await invite(page, 'compliantExamples');
  await email.fill('bad@');
  await submit.click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAccessibleDescription('请输入工作邮箱，例如 name@example.com');
  expect(await calls()).toBe(0);
  await email.fill('taken@example.org');
  await email.press('Enter');
  await expect(status).toHaveText('正在发送邀请…');
  await expect(submit).toBeDisabled();
  await expect(email).not.toBeEditable();
  await email.press('Enter');
  await page.locator('form').evaluate((form: HTMLFormElement) => form.requestSubmit());
  expect(await calls()).toBe(1);
  await expect.poll(() => site.posted).toEqual(['taken@example.org']);
  site.release();
  await expect(email).toHaveAccessibleDescription('该邮箱已加入团队，请更换工作邮箱');
  await expect(email).toHaveValue('taken@example.org');
  await expect(email).toBeFocused();
  await expect(submit).toBeEnabled();
  expect(site.created).toEqual([]);
  await email.fill('new@example.org');
  await expect(email).not.toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAccessibleDescription('');
  await submit.click();
  await expect(status).toHaveText('邀请已创建，可查看邀请记录。');
  await expect(submit).toBeDisabled();
  expect(site.posted).toEqual(['taken@example.org', 'new@example.org']);
  expect(site.created).toEqual(['new@example.org']);
});

test('FE-UX-002 loses the receipt after a write and reconciles without replay', async ({
  page,
  site
}) => {
  const { email, submit, status, calls } = await invite(page, 'compliantExamples');
  await email.fill('lost@example.org');
  const failed = page.waitForEvent('requestfailed', (request) => request.url().endsWith('/invite'));
  await submit.click();
  await failed;
  await expect(status).toHaveText('发送结果未确认，请先查看邀请记录。');
  await expect(page.locator('form')).not.toHaveAttribute('aria-busy', 'true');
  await expect(submit).toBeDisabled();
  await page.locator('form').evaluate((form: HTMLFormElement) => form.requestSubmit());
  expect(await calls()).toBe(1);
  await page.getByRole('link', { name: '查看邀请记录' }).click();
  await expect(page.locator('body')).toHaveText('lost@example.org');
  expect(site.posted).toEqual(['lost@example.org']);
  expect(site.created).toEqual(['lost@example.org']);
});

test('FE-UX-002 counterexample sends the same request twice and discards the rejected value', async ({
  page,
  site
}) => {
  const { email, status } = await invite(page, 'nonCompliantExamples');
  await email.fill('taken@example.org');
  await email.press('Enter');
  await email.press('Enter');
  await expect.poll(() => site.posted).toEqual(['taken@example.org', 'taken@example.org']);
  site.release();
  await expect(status).toHaveText('参数错误');
  await expect(email).toHaveValue('');
  expect(site.created).toEqual([]);
});

for (const section of ['compliantExamples', 'nonCompliantExamples'] as const) {
  test(`FE-UX-005 ${section} sorts real rows after keyboard selection`, async ({ page }) => {
    await page.setContent(example('FE-UX-005', 'html'));
    await page.addScriptTag({
      content:
        example('FE-UX-005', 'js', section) +
        "mountSelection(document.querySelector('table'),document.querySelector('#selection'));"
    });
    const orderB = page.getByRole('checkbox', { name: '选择订单 B' });
    const orderA = page.getByRole('checkbox', { name: '选择订单 A' });
    const sort = page.getByRole('button', { name: '订单号' });
    await orderB.press('Space');
    await expect(orderB).toBeChecked();
    await expect(orderA).not.toBeChecked();
    await page.keyboard.press('Shift+Tab');
    await expect(sort).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('rowheader')).toHaveText(['A', 'B']);
    if (section === 'compliantExamples') {
      await expect(page.getByRole('columnheader', { name: '订单号' })).toHaveAttribute(
        'aria-sort',
        'ascending'
      );
      await expect(orderA).not.toBeChecked();
      await expect(orderB).toBeChecked();
      await expect(page.getByRole('status')).toHaveText('本页已选 B');
      await orderA.press('Space');
      await sort.press('Enter');
      await expect(page.getByRole('rowheader')).toHaveText(['B', 'A']);
      await expect(page.getByRole('status')).toHaveText('本页已选 B、A');
    } else {
      await expect(orderA).toBeChecked();
      await expect(orderB).not.toBeChecked();
      await expect(page.getByRole('status')).toHaveText('本页已选 A');
    }
  });
}

async function report(page: Page, section: Section) {
  await page.setContent(example('FE-API-008', 'html'));
  await page.addScriptTag({
    content:
      example('FE-API-008', 'js', section) +
      "window.reportView = bindReport(document.querySelector('a'));"
  });
  const view = await page.evaluateHandle(() => {
    const target: Window & {
      reportView?: { show: (response: Response) => Promise<boolean>; clear: () => void };
    } = window;
    if (!target.reportView) throw new Error('Missing report binding');
    return target.reportView;
  });
  const link = page.getByRole('link', { name: '下载报表' });
  const show = (url: string) =>
    view.evaluate(async (report, url) => report.show(await fetch(url)), url);
  const clear = () => view.evaluate((report) => report.clear());
  const address = () => link.evaluate((element: HTMLAnchorElement) => element.href);
  const read = (url: string) => page.evaluate(async (url) => (await fetch(url)).text(), url);
  const download = async () => {
    const event = page.waitForEvent('download');
    await link.click();
    const file = await event;
    if (section === 'compliantExamples') expect(file.suggestedFilename()).toBe('report.txt');
    expect(await file.failure()).toBeNull();
    const bytes = await fs.promises.readFile(await file.path());
    await file.delete();
    return bytes.toString('utf8');
  };
  return { link, show, clear, address, read, download };
}

test('FE-API-008 validates the download, transfers exact bytes and revokes old URLs', async ({
  page,
  site
}) => {
  const { link, show, clear, address, read, download } = await report(page, 'compliantExamples');
  for (const url of ['/login', '/missing', '/empty']) {
    await expect(show(url)).rejects.toThrow(
      url === '/empty' ? '报表内容为空' : '报表响应不符合约定'
    );
    await expect(link).toBeHidden();
    expect(await page.locator('a').getAttribute('href')).toBeNull();
  }
  expect(await show('/report')).toBe(true);
  const first = await address();
  expect(first).toMatch(/^blob:/);
  expect(await download()).toBe('入库 13 件\n');
  expect(await read(first)).toBe('入库 13 件\n');
  expect(await show('/replacement')).toBe(true);
  const next = await address();
  expect(next).not.toBe(first);
  await expect(read(first)).rejects.toThrow(/TypeError/);
  expect(await read(next)).toBe('复核 7 件\n');
  await clear();
  await expect(link).toBeHidden();
  await expect(read(next)).rejects.toThrow(/TypeError/);
  expect(site.posted).toEqual([]);
});

test('FE-API-008 counterexample downloads an HTML page and retains its URL after removal', async ({
  page,
  site
}) => {
  const { show, clear, address, read, download } = await report(page, 'nonCompliantExamples');
  await show('/login');
  const stale = await address();
  expect(await download()).toBe('<h1>Sign in</h1>');
  await clear();
  expect(await read(stale)).toBe('<h1>Sign in</h1>');
  await page.evaluate((url) => URL.revokeObjectURL(url), stale);
  expect(site.posted).toEqual([]);
});
