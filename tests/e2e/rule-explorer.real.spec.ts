import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { validateHandbook } from '../../scripts/lib/rule-validator.mjs';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const handbookValidation = validateHandbook(repoRoot, { checkFileRefs: false });
if (!handbookValidation.valid || !handbookValidation.data) {
  throw new Error(
    `Handbook SSoT invalid before running real E2E tests: ${JSON.stringify(handbookValidation.errors)}`
  );
}
const ALL_HANDBOOK_RULES = handbookValidation.data.rules.map(
  (r: { metadata: { id: string; level: '强制' | '推荐' | '参考'; chapter: string } }) => ({
    id: r.metadata.id,
    level: r.metadata.level,
    chapter: r.metadata.chapter
  })
);
const ALL_RULE_IDS: readonly string[] = ALL_HANDBOOK_RULES.map((r: { id: string }) => r.id);
const TOTAL_RULES = ALL_RULE_IDS.length;
const MANDATORY_COUNT = ALL_HANDBOOK_RULES.filter(
  (r: { level: string }) => r.level === '强制'
).length;
const RECOMMENDED_COUNT = ALL_HANDBOOK_RULES.filter(
  (r: { level: string }) => r.level === '推荐'
).length;
const REFERENCE_COUNT = ALL_HANDBOOK_RULES.filter(
  (r: { level: string }) => r.level === '参考'
).length;
const ALL_CHAPTERS: ReadonlyArray<{ code: string; titleZh: string }> =
  handbookValidation.data.chaptersRegistry.chapters.map(
    (ch: { code: string; titleZh: string }) => ({
      code: ch.code,
      titleZh: ch.titleZh
    })
  );
const TOTAL_CHAPTERS = ALL_CHAPTERS.length;
const countInChapter = (code: string, level?: '强制' | '推荐' | '参考'): number =>
  ALL_HANDBOOK_RULES.filter(
    (r: { chapter: string; level: string }) =>
      r.chapter === code && (level === undefined || r.level === level)
  ).length;
const chapterTitle = (code: string): string =>
  ALL_CHAPTERS.find((c) => c.code === code)?.titleZh ?? '';
const FIRST_MANDATORY_RULE_ID =
  ALL_HANDBOOK_RULES.find((r: { level: string }) => r.level === '强制')?.id ?? 'FE-HTML-001';

async function attachErrorGuards(page: Page): Promise<string[]> {
  const unexpectedErrors: string[] = [];
  page.on('pageerror', (error) => {
    unexpectedErrors.push(`pageerror: ${error.message}`);
  });
  await page.addInitScript(() => {
    window.addEventListener('unhandledrejection', (event) => {
      throw new Error(`unhandledrejection: ${String(event.reason)}`);
    });
  });
  return unexpectedErrors;
}

async function tabUntilFocused(page: Page, targetSelector: string, maxPresses = 30): Promise<void> {
  for (let step = 0; step < maxPresses; step += 1) {
    const matched = await page.evaluate((sel) => {
      const target = document.querySelector(sel);
      return target !== null && document.activeElement === target;
    }, targetSelector);
    if (matched) return;
    await page.keyboard.press('Tab');
  }
  const activeDesc = await page.evaluate(() => {
    const el = document.activeElement;
    return el ? `${el.tagName}#${el.id}.${el.className}` : 'null';
  });
  throw new Error(
    `Failed to reach ${targetSelector} within ${maxPresses} Tab presses (current focus: ${activeDesc})`
  );
}

test.describe('Rule Explorer real-data browser verification (no network mocks)', () => {
  test('loads real generated index and fetches all formal rule details on demand via real same-origin HTTP at 1280px', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    const indexResponsePromise = page.waitForResponse(
      (res) => res.url().endsWith('/index.json') && res.status() === 200
    );
    await page.goto('/');
    await indexResponsePromise;

    await expect(page.locator('.eyebrow')).toHaveText(
      `Modern Frontend Guidelines · 二十章手册 v${handbookValidation.data!.handbookVersion}`
    );
    await expect(page.getByRole('heading', { level: 1, name: '凌霄前端规范检索器' })).toBeVisible();
    await expect(page.locator('#results-status')).toContainText(
      `当前显示 ${TOTAL_RULES} 条规则（共 ${TOTAL_RULES} 条正式规则`
    );
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
    await expect(page.locator('#chapter-filter-select option')).toHaveCount(21);

    // 逐条真实同源 HTTP 按需加载全部正式规则详情（不依赖网络 Mock），核验来源区与零横向溢出
    for (const ruleId of ALL_RULE_IDS) {
      const detailResponsePromise = page.waitForResponse(
        (res) => res.url().endsWith(`/rules/${ruleId}.json`) && res.status() === 200
      );
      await page.locator(`button.rule-card-btn[data-rule-id="${ruleId}"]`).click();
      await detailResponsePromise;

      await expect(page.locator('#detail-status')).toContainText(`已加载 ${ruleId}`);
      await expect(page.locator('#rule-detail-container .detail-id-code')).toHaveText(ruleId);
      await expect(page.locator('#detail-rule-title')).toBeVisible();
      expect(await page.locator('#rule-detail-container .source-item').count()).toBeGreaterThan(0);

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(hasOverflow, `1280px horizontal overflow on ${ruleId}`).toBe(false);

      if (ruleId === 'FE-JS-001') {
        await expect(page.locator('#rule-detail-container')).toContainText(
          'ESLint: no-unsafe-finally'
        );
      } else if (ruleId === 'FE-TS-001') {
        await expect(page.locator('#rule-detail-container')).toContainText(
          'typescript-eslint: @typescript-eslint/no-floating-promises'
        );
      } else if (ruleId === 'FE-CSS-001') {
        await expect(page.locator('#rule-detail-container')).toContainText(
          'Stylelint: declaration-block-no-duplicate-properties'
        );
      } else if (ruleId === 'FE-API-001') {
        await expect(page.locator('#rule-detail-container')).toContainText('11 个详情字段位置');
        await expect(page.locator('#rule-detail-container')).toContainText('5 个索引字段位置');
        await expect(page.locator('#rule-detail-container')).toContainText(
          'JSON Schema Validation (Draft-07)'
        );
        await expect(page.locator('#rule-detail-container')).toContainText(
          'Ajv JSON Schema Documentation'
        );
        await expect(page.locator('#rule-detail-container')).toContainText(
          'Ajv v8.20.0 Runtime Source'
        );
      }
    }

    // 核对最后一条详情关键结构与来源区完整呈现
    const detailPanel = page.locator('#rule-detail-container');
    await expect(detailPanel).toContainText('适用条件');
    await expect(detailPanel).toContainText('正文规定');
    await expect(detailPanel).toContainText('原因与典型错误后果');
    await expect(detailPanel).toContainText('正例');
    await expect(detailPanel).toContainText('反例');
    await expect(detailPanel).toContainText('检查方式与覆盖边界');
    await expect(detailPanel).toContainText('来源依据与边界');

    expect(unexpectedErrors).toEqual([]);
  });

  test('supports Chinese, English, full ID, compact ID search, level filters, empty state, and clear reset', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    const searchInput = page.getByLabel('检索规则（中文、英文或规则编号）');

    await searchInput.fill('辅助技术');
    await expect(page.locator('.rule-card-btn[data-rule-id="FE-A11Y-002"]')).toBeVisible();

    await searchInput.fill('floating promises');
    await expect(page.locator('.rule-card-btn')).toHaveCount(1);
    await expect(page.locator('.rule-card-btn').first()).toContainText('FE-TS-001');

    await searchInput.fill('FE-ASYNC-001');
    await expect(page.locator('.rule-card-btn')).toHaveCount(1);
    await expect(page.locator('.rule-card-btn').first()).toContainText('FE-ASYNC-001');

    await searchInput.fill('fehtml001');
    await expect(page.locator('.rule-card-btn')).toHaveCount(1);
    await expect(page.locator('.rule-card-btn').first()).toContainText('FE-HTML-001');

    await page.getByRole('button', { name: '清空条件' }).click();
    await expect(searchInput).toHaveValue('');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    await page.getByRole('button', { name: '强制', exact: true }).click();
    await expect(page.locator('.rule-card-btn')).toHaveCount(MANDATORY_COUNT);

    await page.getByRole('button', { name: '推荐', exact: true }).click();
    await expect(page.locator('.rule-card-btn')).toHaveCount(RECOMMENDED_COUNT);
    await expect(page.locator('.rule-card-btn[data-rule-id="FE-UX-001"]')).toBeVisible();

    await page.getByRole('button', { name: '参考', exact: true }).click();
    await expect(page.locator('.rule-card-btn')).toHaveCount(REFERENCE_COUNT);
    await expect(page.locator('.rule-card-btn[data-rule-id="FE-TEST-001"]')).toBeVisible();

    await searchInput.fill('不可能存在的规则词XYZ');
    await expect(page.locator('.rule-card-btn')).toHaveCount(0);
    await expect(page.locator('#results-status')).toContainText('未找到符合条件的规则');
    await expect(page.getByText('未找到符合当前检索与筛选条件的规则')).toBeVisible();

    await page.getByRole('button', { name: '清空筛选并恢复列表' }).click();
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
    await expect(searchInput).toBeFocused();

    expect(unexpectedErrors).toEqual([]);
  });

  test('completes full keyboard workflow from page entry with focus return on related-rule nav, clear selection, and empty reset (FE-HTML-001 / FE-A11Y-001 / FE-A11Y-002 / R5)', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    await page.evaluate(() => {
      const form = document.querySelector('#rule-search-form');
      (window as unknown as { __formSubmitCount: number }).__formSubmitCount = 0;
      form?.addEventListener('submit', () => {
        (window as unknown as { __formSubmitCount: number }).__formSubmitCount += 1;
      });
    });

    // 1. 从页面自然入口按 Tab 进入搜索框（不依赖 locator.focus() 直接跳转）
    await page.keyboard.press('Tab'); // -> 跳过导航链接 .skip-link
    await expect(page.locator('.skip-link')).toBeFocused();
    await page.keyboard.press('Tab'); // -> 搜索输入框 #rule-search-input
    const searchInput = page.locator('#rule-search-input');
    await expect(searchInput).toBeFocused();

    // 输入期间状态区域更新不抢占焦点（FE-A11Y-002）
    await page.keyboard.type('fea11y001');
    await expect(searchInput).toBeFocused();
    await expect(page.locator('#results-status')).toHaveAttribute('role', 'status');
    await expect(page.locator('#results-status')).toContainText('当前显示 1 条规则');

    // 2. Tab 至清空条件按钮，验证可见焦点轮廓并按 Space 清空（不触发表单 submit）
    await page.keyboard.press('Tab'); // -> 检索
    await expect(page.locator('#search-submit-btn')).toBeFocused();
    await page.keyboard.press('Tab'); // -> 清空条件
    const clearBtn = page.locator('#clear-filters-btn');
    await expect(clearBtn).toBeFocused();
    const outlineStyle = await clearBtn.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outlineStyle).not.toBe('none');

    await page.keyboard.press('Space');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
    await expect(clearBtn).toBeFocused();

    // 3. Tab 至“强制”按钮并用 Enter 激活，验证不触发表单 submit
    await tabUntilFocused(page, '.filter-btn[data-level="强制"]', 10);
    const mandatoryFilterBtn = page.locator('.filter-btn[data-level="强制"]');
    await expect(mandatoryFilterBtn).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(mandatoryFilterBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.rule-card-btn')).toHaveCount(MANDATORY_COUNT);

    const submitCount = await page.evaluate(
      () => (window as unknown as { __formSubmitCount: number }).__formSubmitCount
    );
    expect(submitCount).toBe(0);

    // 4. Tab 至首条强制规则并确认顺序变化兼容，随后 Tab 至 FE-HTML-001 并用 Enter 打开详情
    await tabUntilFocused(page, '.rule-card-btn', 15);
    const firstRuleBtn = page.locator('.rule-card-btn').first();
    await expect(firstRuleBtn).toBeFocused();
    await expect(firstRuleBtn).toHaveAttribute('data-rule-id', FIRST_MANDATORY_RULE_ID);

    if (FIRST_MANDATORY_RULE_ID !== 'FE-HTML-001') {
      await tabUntilFocused(page, 'button.rule-card-btn[data-rule-id="FE-HTML-001"]', 20);
    }
    const htmlDetailResp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-HTML-001.json') && res.status() === 200
    );
    await page.keyboard.press('Enter');
    await htmlDetailResp;
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-HTML-001');

    // 5. 键盘导航至详情内的关联规则按钮 FE-A11Y-001 并按 Enter 打开，验证焦点未落入 BODY（R5）
    await tabUntilFocused(page, 'button[data-related-rule-id="FE-A11Y-001"]', TOTAL_RULES + 20);
    const a11yDetailResp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-A11Y-001.json') && res.status() === 200
    );
    await page.keyboard.press('Enter');
    await a11yDetailResp;
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-A11Y-001');

    await expect(page.locator('#detail-rule-title')).toBeFocused();
    const afterRelatedTag = await page.evaluate(() => document.activeElement?.tagName);
    expect(afterRelatedTag).not.toBe('BODY');

    // 下一次 Tab 进入新详情的可交互元素，Shift+Tab 回到标题与清除选择按钮
    await page.keyboard.press('Tab');
    const nextAfterRelatedInDetail = await page.evaluate(() => {
      const container = document.querySelector('#rule-detail-container');
      return Boolean(
        container && document.activeElement && container.contains(document.activeElement)
      );
    });
    expect(nextAfterRelatedInDetail).toBe(true);

    // 6. Shift+Tab 回到“清除当前选择”按钮并按 Enter，验证焦点回到原选中规则按钮而非 BODY（R5）
    await page.keyboard.press('Shift+Tab');
    const clearSelectionBtn = page.locator('#clear-selection-btn');
    if (!(await clearSelectionBtn.evaluate((el) => document.activeElement === el))) {
      await page.keyboard.press('Shift+Tab');
    }
    await expect(clearSelectionBtn).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(clearSelectionBtn).toBeHidden();
    await expect(page.locator('#detail-status')).toContainText('尚未选择规则');
    const returnedRuleBtn = page.locator('button.rule-card-btn[data-rule-id="FE-A11Y-001"]');
    await expect(returnedRuleBtn).toBeFocused();

    // 下一次 Tab 正常流向下一条规则按钮
    await page.keyboard.press('Tab');
    await expect(page.locator('button.rule-card-btn[data-rule-id="FE-A11Y-002"]')).toBeFocused();

    // 7. 键盘验证空结果恢复：触发空结果 -> Tab 至清空筛选并恢复列表 -> Enter -> 焦点回到搜索框且下一次 Tab 到检索按钮
    await page.locator('#rule-search-input').click();
    await page.keyboard.type('绝对不存在的空结果测试词');
    await expect(page.locator('#empty-reset-btn')).toBeVisible();
    await tabUntilFocused(page, '#empty-reset-btn', 15);
    await page.keyboard.press('Enter');

    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
    await expect(searchInput).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#search-submit-btn')).toBeFocused();

    expect(unexpectedErrors).toEqual([]);
  });

  test('remains operable on desktop (1280px) and loads all formal rules at narrow mobile (320px CSS width) without page horizontal overflow', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(desktopOverflow).toBe(false);

    await page.setViewportSize({ width: 320, height: 640 });

    const clearBtnBox = await page.getByRole('button', { name: '清空条件' }).boundingBox();
    expect(clearBtnBox).not.toBeNull();
    expect((clearBtnBox?.x ?? 0) + (clearBtnBox?.width ?? 0)).toBeLessThanOrEqual(320);

    const chapterSelectBox = await page.locator('#chapter-filter-select').boundingBox();
    expect(chapterSelectBox).not.toBeNull();
    expect((chapterSelectBox?.x ?? 0) + (chapterSelectBox?.width ?? 0)).toBeLessThanOrEqual(320);

    // 窄屏 320px 下逐条真实同源加载全部正式规则，确认标题、来源区完整且零横向溢出
    for (const ruleId of ALL_RULE_IDS) {
      const detailResponse = page.waitForResponse(
        (res) => res.url().endsWith(`/rules/${ruleId}.json`) && res.status() === 200
      );
      await page.locator(`button.rule-card-btn[data-rule-id="${ruleId}"]`).click();
      await detailResponse;

      await expect(page.locator('#rule-detail-container .detail-id-code')).toHaveText(ruleId);
      await expect(page.locator('#detail-rule-title')).toBeVisible();
      expect(await page.locator('#rule-detail-container .source-item').count()).toBeGreaterThan(0);

      const narrowOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(narrowOverflow, `320px horizontal overflow on ${ruleId}`).toBe(false);
    }

    expect(unexpectedErrors).toEqual([]);
  });

  test('supports chapter filter across 20 chapters with AND level/query semantics and preserves focus on select', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    const chapterSelect = page.getByLabel('按章节筛选');
    const ch01Count = countInChapter('01');
    const ch07Count = countInChapter('07');
    const ch07MandatoryCount = countInChapter('07', '强制');
    const ch11Count = countInChapter('11');

    await expect(chapterSelect.locator('option')).toHaveCount(TOTAL_CHAPTERS + 1);
    await expect(chapterSelect.locator('option[value="01"]')).toHaveText(
      `第 01 章 ${chapterTitle('01')}（${ch01Count}）`
    );
    await expect(chapterSelect.locator('option[value="07"]')).toHaveText(
      `第 07 章 ${chapterTitle('07')}（${ch07Count}）`
    );
    await expect(chapterSelect.locator('option[value="11"]')).toHaveText(
      `第 11 章 ${chapterTitle('11')}（${ch11Count}）`
    );

    await chapterSelect.focus();
    await chapterSelect.selectOption('07');
    await expect(chapterSelect).toBeFocused();
    await expect(page.locator('.rule-card-btn')).toHaveCount(ch07Count);
    await expect(page.locator('.rule-card-btn[data-rule-id="FE-REACT-001"]')).toBeVisible();
    await expect(page.locator('.rule-card-btn[data-rule-id="FE-REACT-002"]')).toBeVisible();
    await expect(page.locator('.rule-card-btn[data-rule-id="FE-REACT-003"]')).toBeVisible();
    await expect(page.locator('#results-status')).toContainText(
      `当前显示 ${ch07Count} 条规则（共 ${TOTAL_RULES} 条正式规则，章节筛选：第 07 章 ${chapterTitle('07')}`
    );
    expect(new URL(page.url()).searchParams.get('chapter')).toBe('07');

    // 与约束等级“强制”取交集
    await page.getByRole('button', { name: '强制', exact: true }).click();
    await expect(page.locator('.rule-card-btn')).toHaveCount(ch07MandatoryCount);
    await expect(page.locator('.rule-card-btn[data-rule-id="FE-REACT-003"]')).toHaveCount(0);

    // 切换至第 11 章 SSR（先切回“全部”等级）
    await page.getByRole('button', { name: '全部', exact: true }).click();
    await chapterSelect.selectOption('11');
    await expect(page.locator('.rule-card-btn')).toHaveCount(ch11Count);
    await expect(page.locator('.rule-card-btn[data-rule-id="FE-SSR-001"]')).toBeVisible();
    await expect(page.locator('.rule-card-btn[data-rule-id="FE-SSR-004"]')).toBeVisible();
    await expect(page.locator('#results-status')).toContainText('章节筛选：第 11 章');

    // 清空条件同时重置章节筛选与 URL 查询参数
    await page.getByRole('button', { name: '清空条件' }).click();
    await expect(chapterSelect).toHaveValue('ALL');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
    expect(new URL(page.url()).search).toBe('');

    expect(unexpectedErrors).toEqual([]);
  });

  test('restores URL query state, handles invalid URL params without 404, syncs Back/Forward history, and copies ID/link without stealing focus', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);

    // 1. 合法分享 URL 还原章节筛选与规则详情
    const initialDetailResp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-REACT-002.json') && res.status() === 200
    );
    await page.goto('/?chapter=07&rule=FE-REACT-002');
    await initialDetailResp;

    const chapterSelect = page.locator('#chapter-filter-select');
    await expect(chapterSelect).toHaveValue('07');
    await expect(page.locator('.rule-card-btn')).toHaveCount(countInChapter('07'));
    await expect(page.locator('#rule-detail-container .detail-id-code')).toHaveText('FE-REACT-002');
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-REACT-002');

    // 2. 复制规则编号与直达链接：更新状态播报、验证真实剪贴板内容且不抢占按钮焦点，剪贴板失败时安全回退无未处理拒绝
    const copyIdBtn = page.locator('#copy-rule-id-btn');
    const copyLinkBtn = page.locator('#copy-rule-link-btn');
    await copyIdBtn.click();
    await expect(page.locator('#detail-status')).toContainText('已复制规则编号 FE-REACT-002');
    await expect(copyIdBtn).toBeFocused();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('FE-REACT-002');

    await copyLinkBtn.click();
    await expect(page.locator('#detail-status')).toContainText('已复制 FE-REACT-002 直达链接');
    await expect(copyLinkBtn).toBeFocused();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
      /\?rule=FE-REACT-002$/
    );

    // 模拟剪贴板权限拒绝时的安全降级
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError'))
        }
      });
    });
    await copyIdBtn.click();
    await expect(page.locator('#detail-status')).toContainText('FE-REACT-002');
    await expect(page.locator('#detail-status')).toContainText('请手动复制规则编号');
    await expect(copyIdBtn).toBeFocused();

    // 3. 切换规则后验证浏览器后退 / 前进历史同步
    const nextDetailResp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-REACT-001.json') && res.status() === 200
    );
    await page.locator('button.rule-card-btn[data-rule-id="FE-REACT-001"]').click();
    await nextDetailResp;
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-REACT-001');
    expect(new URL(page.url()).searchParams.get('rule')).toBe('FE-REACT-001');

    const backDetailResp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-REACT-002.json') && res.status() === 200
    );
    await page.goBack();
    await backDetailResp;
    expect(new URL(page.url()).searchParams.get('rule')).toBe('FE-REACT-002');
    await expect(page.locator('#rule-detail-container .detail-id-code')).toHaveText('FE-REACT-002');
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-REACT-002');
    await expect(chapterSelect).toHaveValue('07');

    const forwardDetailResp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-REACT-001.json') && res.status() === 200
    );
    await page.goForward();
    await forwardDetailResp;
    expect(new URL(page.url()).searchParams.get('rule')).toBe('FE-REACT-001');
    await expect(page.locator('#rule-detail-container .detail-id-code')).toHaveText('FE-REACT-001');
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-REACT-001');

    // 4. 非法 URL 参数降级：不发起无效规则详情 JSON 请求且无 404，不阻断页面，在 #detail-status 给出非致命提示
    const invalidRuleDetailRequests: string[] = [];
    const notFoundResponses: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/rules/') && req.url().includes('FE-NOPE-999')) {
        invalidRuleDetailRequests.push(req.url());
      }
    });
    page.on('response', (res) => {
      if (res.status() === 404) {
        notFoundResponses.push(res.url());
      }
    });

    await page.goto('/?rule=FE-NOPE-999&level=INVALID&chapter=99');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
    await expect(chapterSelect).toHaveValue('ALL');
    await expect(page.locator('.filter-btn[data-level="ALL"]')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(page.locator('#detail-error-region')).toBeHidden();
    await expect(page.locator('#detail-status')).toContainText(
      'URL 指定的规则 FE-NOPE-999 不存在或未收录，请从列表选择。'
    );
    expect(invalidRuleDetailRequests).toEqual([]);
    expect(notFoundResponses).toEqual([]);

    // 随后正常点击一条合法规则，应顺畅恢复并清除提示
    const validRecoveryResp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-HTML-001.json') && res.status() === 200
    );
    await page.locator('button.rule-card-btn[data-rule-id="FE-HTML-001"]').click();
    await validRecoveryResp;
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-HTML-001');
    await expect(page.locator('#rule-detail-container .detail-id-code')).toHaveText('FE-HTML-001');

    expect(unexpectedErrors).toEqual([]);
  });
});

test('FE-JS-002 browser legacy nullish exception and typeof coercion', async ({ page }) => {
  // Execute literal JS in Chromium so the production TypeScript lint policy remains intact.
  const result: unknown = await page.evaluate(`(() => {
    const legacy = document.all;
    const value = 42;
    return {
      loose:[legacy == null, legacy == undefined, legacy != null],
      strict:[legacy === null, legacy === undefined, legacy !== null && legacy !== undefined],
      boxed:[typeof value == new String('number'), typeof value === new String('number')],
      controls:[0,false,'',null,undefined].map(x => x == null)
    };
  })()`);
  expect(result).toEqual({
    loose: [true, true, false],
    strict: [false, false, true],
    boxed: [true, false],
    controls: [false, false, false, true, true]
  });
});
