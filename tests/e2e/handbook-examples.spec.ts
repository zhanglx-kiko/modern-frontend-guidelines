import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { parseSafeMarkdownBlocks } from '../../examples/rule-explorer/src/markdown.js';

function positiveExample(id: string, language: string, marker: string): string {
  const file = path.resolve(import.meta.dirname, '../../generated/explorer/rules', id + '.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as {
    sections: { compliantExamples: string };
  };
  for (const block of parseSafeMarkdownBlocks(data.sections.compliantExamples)) {
    if (block.kind === 'code' && block.lang === language && block.text.includes(marker))
      return block.text;
  }
  throw new Error('Missing executable example in ' + id);
}

async function openRemovalDialog(page: Page) {
  await page.setContent(positiveExample('FE-A11Y-001', 'html', 'showModal'));
  const trigger = page.getByRole('button', { name: '移除草稿 A' });
  const dialog = page.getByRole('dialog', { name: '从清单移除草稿 A？' });
  const cancel = dialog.getByRole('button', { name: '取消' });
  const accept = dialog.getByRole('button', { name: '确认移除' });

  async function expectModalFocus(button: Locator) {
    const state = await dialog.evaluate((element) => ({
      open: element.matches('[open]:modal'),
      hasFocus: document.hasFocus(),
      active: document.activeElement?.id || document.activeElement?.tagName
    }));
    expect(state).toEqual({ open: true, hasFocus: true, active: await button.getAttribute('id') });
    await expect(button).toBeFocused();
  }

  await page.keyboard.press('Tab');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  await expectModalFocus(cancel);
  return { trigger, dialog, cancel, accept, expectModalFocus };
}

test('FE-A11Y-001 modal wraps Tab in both directions and restores focus on Escape', async ({
  page
}) => {
  const { trigger, dialog, cancel, accept, expectModalFocus } = await openRemovalDialog(page);
  await page.keyboard.press('Tab');
  await expectModalFocus(accept);
  await page.keyboard.press('Tab');
  await expectModalFocus(cancel);
  await page.keyboard.press('Shift+Tab');
  await expectModalFocus(accept);
  await page.keyboard.press('Shift+Tab');
  await expectModalFocus(cancel);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('FE-A11Y-001 modal wraps backwards on entry and blocks background clicks', async ({
  page
}) => {
  const { trigger, dialog, cancel, accept, expectModalFocus } = await openRemovalDialog(page);
  await page.keyboard.press('Shift+Tab');
  await expectModalFocus(accept);

  const background = page.locator('#remove');
  const clicks = await background.evaluateHandle((button) => {
    const counter = { count: 0 };
    button.addEventListener('click', () => counter.count++);
    return counter;
  });
  const box = await background.boundingBox();
  if (!box) throw new Error('Missing background button');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  expect(await clicks.evaluate((counter) => counter.count)).toBe(0);
  await expect(dialog).toBeVisible();
  await cancel.click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Space');
  await expectModalFocus(cancel);
  expect(await clicks.evaluate((counter) => counter.count)).toBe(1);
  await page.keyboard.press('Tab');
  await expectModalFocus(accept);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(trigger).toHaveCount(0);
  await expect(background).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '待选清单' })).toBeFocused();
});

type SearchProbe = {
  pending: {
    query: string;
    signal: AbortSignal;
    resolve: (items: string[]) => void;
    reject: () => void;
  }[];
  request: (index: number) => SearchProbe['pending'][number];
  dispose: () => void;
};

test('FE-AGT-003 renders real rows, ignores stale work and recovers without losing focus', async ({
  page
}) => {
  await page.setContent(positiveExample('FE-AGT-003', 'html', 'id="tasks"'));
  await page.addScriptTag({
    content:
      positiveExample('FE-AGT-003', 'js', 'mountSearch') +
      `
    // Deliberately keep cancelled requests pending to exercise the generation guard.
    const pending = [];
    const dispose = mountSearch((query,signal) =>
      new Promise((resolve,reject) => pending.push({query,signal,resolve,reject})));
    window.probe = {pending,dispose,request(index) {
      if(!pending[index]) throw new Error('Missing request ' + index);
      return pending[index];
    }};
  `
  });
  const probe = await page.evaluateHandle(() => {
    const target: Window & { probe?: SearchProbe } = window;
    if (!target.probe) throw new Error('No mounted search example');
    return target.probe;
  });
  const field = page.getByRole('searchbox', { name: '任务名称' });
  const status = page.getByRole('status');
  const rows = page.getByRole('listitem');
  await expect(status).toHaveText('正在查询…');
  await probe.evaluate((p) => p.request(0).resolve([]));
  await expect(status).toHaveText('暂无任务');
  for (const query of ['甲', '乙', '甲']) {
    await field.fill(query);
    await field.press('Enter');
  }
  expect(await probe.evaluate((p) => p.pending.map((r) => [r.query, r.signal.aborted]))).toEqual([
    ['', true],
    ['甲', true],
    ['乙', true],
    ['甲', false]
  ]);
  await probe.evaluate((p) => p.request(2).reject());
  await expect(status).toHaveText('正在查询…');
  await probe.evaluate((p) => p.request(3).resolve(['新甲', '<草稿>']));
  await probe.evaluate((p) => p.request(1).resolve(['旧甲']));
  await expect(rows).toHaveText(['新甲', '<草稿>']);
  await expect(status).toHaveText('找到 2 项');
  await field.press('Enter');
  await probe.evaluate((p) => p.request(4).reject());
  await expect(rows).toHaveCount(0);
  await expect(status).toContainText('查询失败');
  await expect(field).toHaveValue('甲');
  const retry = page.getByRole('button', { name: '重试查询' });
  await retry.press('Enter');
  await expect(field).toBeFocused();
  await expect(status).toHaveText('正在查询…');
  await page.keyboard.press('Tab');
  await probe.evaluate((p) => p.request(5).resolve([]));
  await expect(page.getByRole('button', { name: '查询', exact: true })).toBeFocused();
  await expect(status).toHaveText('没有匹配的任务');
  await expect(retry).toBeHidden();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '清空筛选' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('');
  await probe.evaluate((p) => p.request(6).resolve(['恢复项']));
  await expect(rows).toHaveText(['恢复项']);
  await field.press('Enter');
  await probe.evaluate((p) => {
    p.dispose();
    p.request(7).resolve(['不应回填']);
  });
  await expect(rows).toHaveCount(0);
  expect(await probe.evaluate((p) => p.request(7).signal.aborted)).toBe(true);
});

test('FE-A11Y-004 closes the menu and follows the native Tab order in both directions', async ({
  page
}) => {
  const menu = positiveExample('FE-A11Y-004', 'html', 'more-actions-menu');
  await page.setContent(
    '<button type="button">之前</button>' + menu + '<button type="button">之后</button>'
  );
  const trigger = page.getByRole('button', { name: '更多操作' });
  await trigger.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: '归档' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '之后' })).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Shift+Tab');
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await expect(page.getByRole('menuitem', { name: '导出' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: '之前' })).toBeFocused();
  await trigger.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(page.getByRole('menu')).toBeHidden();
});

test('FE-A11Y-004 follows the active city ID when suggestions move or disappear', async ({
  page
}) => {
  await page.setContent(positiveExample('FE-A11Y-004', 'html', 'city-listbox'));
  const field = page.getByRole('combobox');
  const list = page.getByRole('listbox');
  await list.evaluate((el) => el.append(el.firstElementChild!));
  await expect(field).toHaveAttribute('aria-activedescendant', 'city-opt-shanghai');
  await field.press('Enter');
  await expect(field).toHaveValue('上海');
  await field.press('ArrowDown');
  await expect(field).toHaveAttribute('aria-activedescendant', 'city-opt-beijing');
  await list.evaluate((el) => el.firstElementChild!.remove());
  await field.fill('北');
  await field.press('Enter');
  await expect(field).toHaveValue('北');
  await expect(field).not.toHaveAttribute('aria-activedescendant');
  await field.press('ArrowDown');
  await expect(field).toHaveAttribute('aria-activedescendant', 'city-opt-shanghai');
  await expect(page.getByRole('option', { selected: true })).toHaveText('上海');
});

test('FE-A11Y-004 keeps the active suggestion valid after the list empties and refills', async ({
  page
}) => {
  await page.setContent(positiveExample('FE-A11Y-004', 'html', 'city-listbox'));
  const field = page.getByRole('combobox');
  await field.press('Escape');
  await field.press('ArrowUp');
  await expect(field).toHaveAttribute('aria-activedescendant', 'city-opt-beijing');
  const list = page.getByRole('listbox');
  const items = await list.evaluateHandle((el) => Array.from(el.children));
  await list.evaluate((el) => el.replaceChildren());
  await field.press('ArrowDown');
  await expect(field).not.toHaveAttribute('aria-activedescendant');
  await field.press('Enter');
  await expect(field).toHaveValue('');
  await list.evaluate((el, options) => el.replaceChildren(...options), items);
  await field.press('ArrowUp');
  await expect(field).toHaveAttribute('aria-activedescendant', 'city-opt-beijing');
  await field.press('Enter');
  await expect(field).toHaveValue('北京');
  await expect(field).toHaveAttribute('aria-expanded', 'false');
  await expect(field).toBeFocused();
});
