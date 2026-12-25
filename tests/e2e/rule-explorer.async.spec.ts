import { once } from 'node:events';
import fs from 'node:fs';
import { createServer, get } from 'node:http';
import path from 'node:path';
import { expect, test, type Page, type Route } from '@playwright/test';
import { validateHandbook } from '../../scripts/lib/rule-validator.mjs';
import { createClientAbortTracker, fulfillControlledRoute } from './route-control.js';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const handbookValidation = validateHandbook(repoRoot, { checkFileRefs: false });
if (!handbookValidation.valid || !handbookValidation.data) {
  throw new Error(
    `Handbook SSoT invalid before running async E2E tests: ${JSON.stringify(handbookValidation.errors)}`
  );
}
const TOTAL_RULES = handbookValidation.data.rules.length;

function readGeneratedRuleJson(ruleId: string): string {
  return fs.readFileSync(path.join(repoRoot, 'generated/explorer/rules', `${ruleId}.json`), 'utf8');
}

function readGeneratedIndexJson(): string {
  return fs.readFileSync(path.join(repoRoot, 'generated/explorer/index.json'), 'utf8');
}

interface DeferredSignal {
  readonly promise: Promise<void>;
  resolve: () => void;
}

function createSignal(): DeferredSignal {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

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

async function shiftTabUntilFocused(
  page: Page,
  targetSelector: string,
  maxPresses = 30
): Promise<void> {
  for (let step = 0; step < maxPresses; step += 1) {
    const matched = await page.evaluate((sel) => {
      const target = document.querySelector(sel);
      return target !== null && document.activeElement === target;
    }, targetSelector);
    if (matched) return;
    await page.keyboard.press('Shift+Tab');
  }
  const activeDesc = await page.evaluate(() => {
    const el = document.activeElement;
    return el ? `${el.tagName}#${el.id}.${el.className}` : 'null';
  });
  throw new Error(
    `Failed to reach ${targetSelector} within ${maxPresses} Shift+Tab presses (current focus: ${activeDesc})`
  );
}

test.describe('Rule Explorer deterministic async ordering, error recovery, focus & contract guards', () => {
  for (const endpoint of ['index', 'detail']) {
    for (const invalidType of ['text/html', undefined]) {
      test(`rejects ${endpoint} Content-Type ${invalidType ?? 'missing'} and retries over real HTTP without cache pollution`, async ({
        page,
        baseURL
      }) => {
        if (!baseURL) throw new Error('Missing Vite preview URL');
        const unexpectedErrors = await attachErrorGuards(page);
        const index = endpoint === 'index';
        const target = index ? '/index.json' : '/rules/FE-API-001.json';
        const bytes = Buffer.from(
          index ? readGeneratedIndexJson() : readGeneratedRuleJson('FE-API-001')
        );
        const validType = 'application/json; charset=utf-8';
        let attempts = 0;

        // page.route 会禁用 HTTP 缓存。用同源临时服务保留浏览器缓存行为，页面和其他资源仍由 Vite 提供。
        const server = createServer((request, response) => {
          if (request.url === target) {
            const type = ++attempts === 1 ? invalidType : validType;
            response.setHeader('Cache-Control', 'public, max-age=3600');
            if (type) response.setHeader('Content-Type', type);
            response.end(bytes);
            return;
          }
          get(baseURL, { path: request.url }, (source) => {
            response.writeHead(source.statusCode ?? 502, source.headers);
            source.pipe(response);
          }).on('error', (error) => response.destroy(error));
        });
        server.listen(0, '127.0.0.1');
        try {
          await once(server, 'listening');
          const address = server.address();
          if (!address || typeof address === 'string') throw new Error('Missing test port');
          const origin = `http://127.0.0.1:${address.port}`;
          const received: Array<[number, string | undefined]> = [];
          page.on('response', (response) => {
            if (response.url() === origin + target) {
              received.push([response.status(), response.headers()['content-type']]);
            }
          });
          await page.goto(origin);
          if (!index) await page.locator('.rule-card-btn[data-rule-id="FE-API-001"]').click();
          const error = page.locator(`#${endpoint}-error-region`);
          await expect(error).toBeVisible();
          await expect(error).toContainText('Content-Type');
          expect(received).toEqual([[200, invalidType]]);
          if (index) {
            await expect(page.locator('.rule-card-btn')).toHaveCount(0);
            await expect(page.locator('#results-status')).toContainText('规则索引加载失败');
          } else {
            await expect(page.locator('#detail-rule-title')).toHaveCount(0);
            await expect(page.locator('#detail-status')).toContainText('未能加载 FE-API-001 详情');
          }

          await page.locator(`#retry-${endpoint}-btn`).click();
          if (index) {
            await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
          } else {
            await expect(page.locator('#detail-status')).toContainText('已加载 FE-API-001');
            await expect(page.locator('#detail-rule-title')).toHaveText(
              '使用外部响应数据前验证 HTTP 结果及数据契约'
            );
          }
          await expect(error).toBeHidden();
          expect(attempts).toBe(2);
          expect(received).toEqual([
            [200, invalidType],
            [200, validType]
          ]);
          expect(unexpectedErrors).toEqual([]);
        } finally {
          const closed = once(server, 'close');
          server.close();
          server.closeAllConnections();
          await closed;
        }
      });
    }
  }

  test('recovers focus via keyboard after initial index HTTP 500 retry (R5)', async ({ page }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    let attempts = 0;

    await page.route('**/index.json', async (route) => {
      attempts += 1;
      if (attempts === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'index unavailable' })
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: readGeneratedIndexJson()
      });
    });

    await page.goto('/');
    await expect(page.locator('#index-error-region')).toBeVisible();
    await expect(page.locator('#retry-index-btn')).toBeVisible();

    // 从页面入口纯键盘 Tab 到“重试加载索引”按钮并按 Enter
    await tabUntilFocused(page, '#retry-index-btn', 20);
    const secondIndexResp = page.waitForResponse(
      (res) => res.url().endsWith('/index.json') && res.status() === 200
    );
    await page.keyboard.press('Enter');
    await secondIndexResp;

    await expect(page.locator('#index-error-region')).toBeHidden();
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
    // 焦点必须落在首条规则按钮上，而非掉回 BODY
    await expect(page.locator('.rule-card-btn').first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('.rule-card-btn').nth(1)).toBeFocused();

    expect(attempts).toBe(2);
    expect(unexpectedErrors).toEqual([]);
  });

  test('rejects duplicate-ID index payload with retryable error and recovers on valid index (R4)', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    const realIndex = JSON.parse(readGeneratedIndexJson()) as {
      rules: Array<Record<string, unknown>>;
    } & Record<string, unknown>;
    const duplicatedRules = [...realIndex.rules];
    duplicatedRules[1] = { ...realIndex.rules[0] };
    const invalidIndex = { ...realIndex, rules: duplicatedRules };

    let attempts = 0;
    await page.route('**/index.json', async (route) => {
      attempts += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: attempts === 1 ? JSON.stringify(invalidIndex) : readGeneratedIndexJson()
      });
    });

    await page.goto('/');
    await expect(page.locator('#index-error-region')).toBeVisible();
    await expect(page.locator('#index-error-region')).toContainText('重复规则 ID');
    await expect(page.locator('.rule-card-btn')).toHaveCount(0);

    await page.locator('#retry-index-btn').click();
    await expect(page.locator('#index-error-region')).toBeHidden();
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
    expect(attempts).toBe(2);
    expect(unexpectedErrors).toEqual([]);
  });

  test('shows loading feedback, preserves context on HTTP 500, and restores focus cleanly on keyboard detail retry (R4 / R5)', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);

    let attemptCount = 0;
    const firstArrived = createSignal();
    const firstRelease = createSignal();

    await page.route('**/rules/FE-API-001.json', async (route: Route) => {
      attemptCount += 1;
      if (attemptCount === 1) {
        firstArrived.resolve();
        await firstRelease.promise;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'simulated outage' })
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: readGeneratedRuleJson('FE-API-001')
      });
    });

    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    const searchInput = page.getByLabel('检索规则（中文、英文或规则编号）');
    await searchInput.fill('数据契约');
    await page.getByRole('button', { name: '强制', exact: true }).click();
    await expect(page.locator('.rule-card-btn')).toHaveCount(1);

    await page.getByRole('button', { name: /FE-API-001/ }).click();
    await firstArrived.promise;

    await expect(page.locator('#detail-status')).toContainText('正在加载 FE-API-001 详情');
    await expect(page.locator('#rule-detail-container')).toHaveAttribute('aria-busy', 'true');

    firstRelease.resolve();

    const alertRegion = page.locator('#detail-error-region');
    await expect(alertRegion).toBeVisible();
    await expect(alertRegion).toHaveAttribute('role', 'alert');
    await expect(alertRegion).toContainText('500');
    await expect(searchInput).toHaveValue('数据契约');
    await expect(page.locator('.filter-btn[data-level="强制"]')).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    // 键盘 Tab 至详情重试按钮并按 Enter，验证重试成功、清除错误且焦点落于详情标题而非 BODY
    await tabUntilFocused(page, '#retry-detail-btn', TOTAL_RULES + 20);
    const retryResp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-API-001.json') && res.status() === 200
    );
    await page.keyboard.press('Enter');
    await retryResp;

    await expect(alertRegion).toBeHidden();
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-API-001');
    await expect(page.locator('#detail-rule-title')).toContainText(
      '使用外部响应数据前验证 HTTP 结果及数据契约'
    );
    await expect(page.locator('#detail-rule-title')).toBeFocused();

    // 下一次 Tab 进入详情区域内的首个可聚焦元素
    await page.keyboard.press('Tab');
    const focusedInsideDetail = await page.evaluate(() => {
      const container = document.querySelector('#rule-detail-container');
      return Boolean(
        container && document.activeElement && container.contains(document.activeElement)
      );
    });
    expect(focusedInsideDetail).toBe(true);

    expect(attemptCount).toBe(2);
    expect(unexpectedErrors).toEqual([]);
  });

  test('distinguishes invalid JSON, HTTP 204, body-read stream error, and mismatched-ID contract (R4)', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);

    // 为 FE-ASYNC-001 注入一个 HTTP 200 但在读体阶段抛出 TypeError 的受控 ReadableStream
    await page.addInitScript(() => {
      const origFetch = window.fetch.bind(window);
      window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.endsWith('/rules/FE-ASYNC-001.json')) {
          const brokenStream = new ReadableStream<Uint8Array>({
            start(controller) {
              controller.error(new TypeError('Simulated stream read interruption'));
            }
          });
          return Promise.resolve(
            new Response(brokenStream, {
              status: 200,
              headers: { 'content-type': 'application/json' }
            })
          );
        }
        return origFetch(input, init);
      };
    });

    await page.route('**/rules/FE-JS-001.json', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{invalid-json'
      });
    });

    await page.route('**/rules/FE-TS-001.json', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: readGeneratedRuleJson('FE-HTML-001')
      });
    });

    await page.route('**/rules/FE-CSS-001.json', async (route) => {
      await route.fulfill({
        status: 204,
        body: ''
      });
    });

    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    // 1. 非法 JSON
    await page.getByRole('button', { name: /FE-JS-001/ }).click();
    await expect(page.locator('#detail-error-region')).toBeVisible();
    await expect(page.locator('#detail-error-region')).toContainText('不是合法的 JSON 格式');

    // 2. ID 契约错配
    await page.getByRole('button', { name: /FE-TS-001/ }).click();
    await expect(page.locator('#detail-error-region')).toBeVisible();
    await expect(page.locator('#detail-error-region')).toContainText('响应数据与请求目标不匹配');

    // 3. HTTP 204 无响应体拒绝
    await page.getByRole('button', { name: /FE-CSS-001/ }).click();
    await expect(page.locator('#detail-error-region')).toBeVisible();
    await expect(page.locator('#detail-error-region')).toContainText('非预期 HTTP 状态 204');

    // 4. HTTP 200 读体流中断 -> 归类为读取响应体失败，绝不误报为非法 JSON
    await page.getByRole('button', { name: /FE-ASYNC-001/ }).click();
    await expect(page.locator('#detail-error-region')).toBeVisible();
    await expect(page.locator('#detail-error-region')).toContainText(
      '读取规则 FE-ASYNC-001 详情响应体失败'
    );
    await expect(page.locator('#detail-error-region')).not.toContainText('不是合法的 JSON 格式');

    expect(unexpectedErrors).toEqual([]);
  });

  test('protects active selection against stale switch (A -> B) and prevents repopulation after clear with strict route-error propagation (R3 / FE-ASYNC-001)', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    const routeErrors: Error[] = [];
    const sequenceLog: string[] = [];
    const tracker = createClientAbortTracker(page);

    const aArrived = createSignal();
    const aRelease = createSignal();
    const aRouteSettled = createSignal();

    await page.route('**/rules/FE-HTML-001.json', async (route) => {
      sequenceLog.push('A-requested');
      aArrived.resolve();
      try {
        await fulfillControlledRoute({
          route,
          waitRelease: aRelease.promise,
          buildPayload: () => ({
            status: 200,
            contentType: 'application/json',
            body: readGeneratedRuleJson('FE-HTML-001')
          }),
          tracker,
          onEvent: (outcome) => sequenceLog.push(`A-${outcome}`),
          onRouteError: (err) => routeErrors.push(err)
        });
      } finally {
        aRouteSettled.resolve();
      }
    });

    await page.route('**/rules/FE-CSS-001.json', async (route) => {
      sequenceLog.push('B-requested');
      await fulfillControlledRoute({
        route,
        waitRelease: Promise.resolve(),
        buildPayload: () => ({
          status: 200,
          contentType: 'application/json',
          body: readGeneratedRuleJson('FE-CSS-001')
        }),
        tracker,
        onEvent: (outcome) => sequenceLog.push(`B-${outcome}`),
        onRouteError: (err) => routeErrors.push(err)
      });
    });

    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    await page.getByRole('button', { name: /FE-HTML-001/ }).click();
    await aArrived.promise;
    await expect(page.locator('#detail-status')).toContainText('正在加载 FE-HTML-001 详情');

    const bClientResponse = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-CSS-001.json') && res.status() === 200
    );
    await page.getByRole('button', { name: /FE-CSS-001/ }).click();
    await bClientResponse;
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-CSS-001');
    await expect(page.locator('#detail-rule-title')).toContainText('避免无意义的重复普通属性声明');

    aRelease.resolve();
    await aRouteSettled.promise;

    expect(routeErrors).toEqual([]);
    expect(sequenceLog[0]).toBe('A-requested');
    expect(sequenceLog).toContain('B-fulfilled');
    expect(sequenceLog.some((e) => e === 'A-aborted-by-client' || e === 'A-fulfilled')).toBe(true);
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-CSS-001');
    await expect(page.locator('#detail-rule-title')).toContainText('避免无意义的重复普通属性声明');
    await expect(page.locator('#detail-error-region')).toBeHidden();

    // 验证清空选择后旧请求不能回填详情（同样严格区分路由错误与客户端取消）
    const clearArrived = createSignal();
    const clearRelease = createSignal();
    const clearSettled = createSignal();
    let clearOutcome: string | null = null;

    await page.route('**/rules/FE-UX-001.json', async (route) => {
      clearArrived.resolve();
      try {
        clearOutcome = await fulfillControlledRoute({
          route,
          waitRelease: clearRelease.promise,
          buildPayload: () => ({
            status: 200,
            contentType: 'application/json',
            body: readGeneratedRuleJson('FE-UX-001')
          }),
          tracker,
          onRouteError: (err) => routeErrors.push(err)
        });
      } finally {
        clearSettled.resolve();
      }
    });

    await page.getByRole('button', { name: /FE-UX-001/ }).click();
    await clearArrived.promise;
    await expect(page.locator('#detail-status')).toContainText('正在加载 FE-UX-001 详情');

    await page.getByRole('button', { name: '清除当前选择' }).click();
    await expect(page.locator('#detail-status')).toContainText('尚未选择规则');

    clearRelease.resolve();
    await clearSettled.promise;

    expect(routeErrors).toEqual([]);
    expect(clearOutcome === 'aborted-by-client' || clearOutcome === 'fulfilled').toBe(true);
    await expect(page.locator('#detail-status')).toContainText('尚未选择规则');
    await expect(page.locator('#rule-detail-container')).not.toContainText('FE-UX-001');
    expect(unexpectedErrors).toEqual([]);
  });

  test('handles rapid A -> B -> A switching in browser with strict route-error propagation (R3)', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    const routeErrors: Error[] = [];
    const tracker = createClientAbortTracker(page);

    const realA = JSON.parse(readGeneratedRuleJson('FE-HTML-001')) as Record<string, unknown>;
    const staleA = { ...realA, titleZh: '【早期A过期标题】绝不应显示' };
    const freshA = {
      ...realA,
      titleZh: '【最新A有效标题】普通业务表单中的按钮必须明确声明操作类型'
    };

    let aCalls = 0;
    const firstAArrived = createSignal();
    const firstARelease = createSignal();
    const firstASettled = createSignal();
    let firstAOutcome: string | null = null;

    await page.route('**/rules/FE-HTML-001.json', async (route) => {
      aCalls += 1;
      if (aCalls === 1) {
        firstAArrived.resolve();
        try {
          firstAOutcome = await fulfillControlledRoute({
            route,
            waitRelease: firstARelease.promise,
            buildPayload: () => ({
              status: 200,
              contentType: 'application/json',
              body: JSON.stringify(staleA)
            }),
            tracker,
            onRouteError: (err) => routeErrors.push(err)
          });
        } finally {
          firstASettled.resolve();
        }
        return;
      }
      await fulfillControlledRoute({
        route,
        waitRelease: Promise.resolve(),
        buildPayload: () => ({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(freshA)
        }),
        tracker,
        onRouteError: (err) => routeErrors.push(err)
      });
    });

    await page.route('**/rules/FE-CSS-001.json', async (route) => {
      await fulfillControlledRoute({
        route,
        waitRelease: Promise.resolve(),
        buildPayload: () => ({
          status: 200,
          contentType: 'application/json',
          body: readGeneratedRuleJson('FE-CSS-001')
        }),
        tracker,
        onRouteError: (err) => routeErrors.push(err)
      });
    });

    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    await page.getByRole('button', { name: /FE-HTML-001/ }).click();
    await firstAArrived.promise;

    await page.getByRole('button', { name: /FE-CSS-001/ }).click();
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-CSS-001');

    const secondAResp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-HTML-001.json') && res.status() === 200
    );
    await page.getByRole('button', { name: /FE-HTML-001/ }).click();
    await secondAResp;
    await expect(page.locator('#detail-rule-title')).toContainText('【最新A有效标题】');

    firstARelease.resolve();
    await firstASettled.promise;

    expect(routeErrors).toEqual([]);
    expect(firstAOutcome === 'aborted-by-client' || firstAOutcome === 'fulfilled').toBe(true);
    await expect(page.locator('#detail-rule-title')).toContainText('【最新A有效标题】');
    expect(aCalls).toBe(2);
    expect(unexpectedErrors).toEqual([]);
  });

  test('does not steal focus when user actively moves focus away during pending async retry (R5)', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    let attempts = 0;
    const secondArrived = createSignal();
    const secondRelease = createSignal();

    await page.route('**/rules/FE-HTML-001.json', async (route) => {
      attempts += 1;
      if (attempts === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'temporary failure' })
        });
        return;
      }
      secondArrived.resolve();
      await secondRelease.promise;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: readGeneratedRuleJson('FE-HTML-001')
      });
    });

    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    await page.locator('button.rule-card-btn[data-rule-id="FE-HTML-001"]').click();
    await expect(page.locator('#retry-detail-btn')).toBeVisible();

    await tabUntilFocused(page, '#retry-detail-btn', TOTAL_RULES + 20);
    await page.keyboard.press('Enter');
    await secondArrived.promise;

    // 异步等待期间，用户主动将焦点移到搜索框
    const searchInput = page.locator('#rule-search-input');
    await searchInput.click();
    await expect(searchInput).toBeFocused();

    // 放行详情响应并等待渲染完成
    const resp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-HTML-001.json') && res.status() === 200
    );
    secondRelease.resolve();
    await resp;
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-HTML-001');

    // 焦点必须继续留在搜索框，绝不被异步完成强行抢走
    await expect(searchInput).toBeFocused();
    expect(unexpectedErrors).toEqual([]);
  });

  test('isolates a single injected DOM render failure without stale loaded status and recovers cleanly (R5)', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);

    // 仅在首次向 #rule-detail-container 提交 DocumentFragment 时单次注入受控渲染异常
    await page.addInitScript(() => {
      const origReplaceChildren = Element.prototype.replaceChildren;
      let injectedOnce = false;
      Element.prototype.replaceChildren = function (
        this: Element,
        ...nodes: Array<Node | string>
      ): void {
        if (
          !injectedOnce &&
          this.id === 'rule-detail-container' &&
          nodes.length === 1 &&
          nodes[0] instanceof DocumentFragment
        ) {
          injectedOnce = true;
          throw new Error('SECRET_INTERNAL_STACK_MARKER: simulated DOM commit failure');
        }
        origReplaceChildren.apply(this, nodes);
      };
    });

    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    const detailResp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-HTML-001.json') && res.status() === 200
    );
    await page.locator('button.rule-card-btn[data-rule-id="FE-HTML-001"]').click();
    await detailResp;

    // 渲染失败后：绝不可同时出现“已加载”与“正在读取”，不可伪报为网络故障，也不可泄露内部堆栈标记
    const alertRegion = page.locator('#detail-error-region');
    await expect(alertRegion).toBeVisible();
    await expect(alertRegion).toHaveAttribute('role', 'alert');
    await expect(alertRegion).toContainText('页面视图渲染发生异常（非网络或接口故障）');
    await expect(alertRegion).not.toContainText('SECRET_INTERNAL_STACK_MARKER');
    await expect(page.locator('#detail-status')).not.toContainText('已加载');
    await expect(page.locator('#rule-detail-container')).not.toContainText('正在读取');

    // 通过键盘触发“重试渲染当前视图”完成恢复，且缓存未被污染
    await tabUntilFocused(page, '#retry-render-btn', TOTAL_RULES + 20);
    await page.keyboard.press('Enter');

    await expect(alertRegion).toBeHidden();
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-HTML-001');
    await expect(page.locator('#detail-rule-title')).toContainText(
      '普通业务表单中的按钮必须明确声明操作类型'
    );
    await expect(page.locator('#detail-rule-title')).toBeFocused();
    expect(unexpectedErrors).toEqual([]);
  });

  test('renders extended Markdown code fences with info strings safely in browser without hanging (R2)', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    const realJs = JSON.parse(readGeneratedRuleJson('FE-JS-001')) as {
      sections: Record<string, string>;
    } & Record<string, unknown>;
    const extendedJs = {
      ...realJs,
      sections: {
        ...realJs.sections,
        compliantExamples: [
          '```js title="example"',
          'const safeFence = "<img src=x onerror=alert(1)>";',
          '```',
          '',
          '~~~ts meta="tilde-fence"',
          '## NotAnH2InsideCodeBlock',
          'export const tildeOk = true;',
          '~~~'
        ].join('\n')
      }
    };

    await page.route('**/rules/FE-JS-001.json', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(extendedJs)
      });
    });

    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    await page.locator('button.rule-card-btn[data-rule-id="FE-JS-001"]').click();
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-JS-001');
    await expect(page.locator('#rule-detail-container')).toContainText(
      'const safeFence = "<img src=x onerror=alert(1)>";'
    );
    await expect(page.locator('#rule-detail-container')).toContainText(
      'export const tildeOk = true;'
    );
    // 确认未将字符串作为未转义 HTML 注入 DOM
    await expect(page.locator('#rule-detail-container img')).toHaveCount(0);
    expect(unexpectedErrors).toEqual([]);
  });

  test('rejects schema-invalid short-title detail and index payloads without showing loaded title or poisoning cache, and recovers on valid retry (D)', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);

    const realIndex = JSON.parse(readGeneratedIndexJson()) as {
      rules: Array<Record<string, unknown>>;
    } & Record<string, unknown>;
    const shortTitleIndex = {
      ...realIndex,
      rules: realIndex.rules.map((r, i) => (i === 0 ? { ...r, titleZh: 'X' } : r))
    };

    const realApiDetail = JSON.parse(readGeneratedRuleJson('FE-API-001')) as Record<
      string,
      unknown
    >;
    const shortTitleApiDetail = { ...realApiDetail, titleZh: 'X' };

    const realJsDetail = JSON.parse(readGeneratedRuleJson('FE-JS-001')) as Record<string, unknown>;
    const extraFieldJsDetail = { ...realJsDetail, unexpectedExtraProp: true };

    let indexAttempts = 0;
    await page.route('**/index.json', async (route) => {
      indexAttempts += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: indexAttempts === 1 ? JSON.stringify(shortTitleIndex) : readGeneratedIndexJson()
      });
    });

    let apiDetailAttempts = 0;
    await page.route('**/rules/FE-API-001.json', async (route) => {
      apiDetailAttempts += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body:
          apiDetailAttempts === 1
            ? JSON.stringify(shortTitleApiDetail)
            : readGeneratedRuleJson('FE-API-001')
      });
    });

    await page.route('**/rules/FE-JS-001.json', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(extraFieldJsDetail)
      });
    });

    // 1. 短标题索引必须被拒绝且可重试恢复
    await page.goto('/');
    await expect(page.locator('#index-error-region')).toBeVisible();
    await expect(page.locator('#index-error-region')).toContainText('titleZh');
    await expect(page.locator('.rule-card-btn')).toHaveCount(0);

    await page.locator('#retry-index-btn').click();
    await expect(page.locator('#index-error-region')).toBeHidden();
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    // 2. 短标题详情（titleZh: "X"）必须被拒绝，绝不能出现“已加载 FE-API-001：X”或进入缓存
    await page.locator('button.rule-card-btn[data-rule-id="FE-API-001"]').click();
    await expect(page.locator('#detail-error-region')).toBeVisible();
    await expect(page.locator('#detail-error-region')).toContainText('titleZh');
    await expect(page.locator('#detail-status')).not.toContainText('已加载 FE-API-001：X');
    await expect(page.locator('#detail-rule-title')).toHaveCount(0);

    // 重试获取合法响应后立即恢复正确标题
    const retryResp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-API-001.json') && res.status() === 200
    );
    await page.locator('#retry-detail-btn').click();
    await retryResp;

    await expect(page.locator('#detail-error-region')).toBeHidden();
    await expect(page.locator('#detail-status')).toContainText(
      '已加载 FE-API-001：使用外部响应数据前验证 HTTP 结果及数据契约'
    );
    await expect(page.locator('#detail-rule-title')).toHaveText(
      '使用外部响应数据前验证 HTTP 结果及数据契约'
    );

    // 3. 含未声明额外字段（additionalProperties: false）的详情同样必须被拒绝
    await page.locator('button.rule-card-btn[data-rule-id="FE-JS-001"]').click();
    await expect(page.locator('#detail-error-region')).toBeVisible();
    await expect(page.locator('#detail-error-region')).toContainText('unexpectedExtraProp');
    await expect(page.locator('#detail-status')).not.toContainText('已加载 FE-JS-001');

    expect(indexAttempts).toBe(2);
    expect(apiDetailAttempts).toBe(2);
    expect(unexpectedErrors).toEqual([]);
  });

  for (const scenario of [
    { width: 1280, height: 800, status: 200, activateKey: 'Enter' as const },
    { width: 1280, height: 800, status: 500, activateKey: 'Space' as const },
    { width: 320, height: 640, status: 200, activateKey: 'Enter' as const },
    { width: 320, height: 640, status: 500, activateKey: 'Space' as const }
  ]) {
    test(`preserves keyboard focus on #empty-reset-btn when in-flight detail resolves HTTP ${scenario.status} at ${scenario.width}px and restores via ${scenario.activateKey} (E)`, async ({
      page
    }) => {
      const unexpectedErrors = await attachErrorGuards(page);
      await page.setViewportSize({ width: scenario.width, height: scenario.height });

      const detailArrived = createSignal();
      const detailRelease = createSignal();
      await page.route('**/rules/FE-HTML-001.json', async (route) => {
        detailArrived.resolve();
        await detailRelease.promise;
        if (scenario.status === 200) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: readGeneratedRuleJson('FE-HTML-001')
          });
          return;
        }
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'simulated detail 500 during empty-state focus' })
        });
      });

      await page.goto('/');
      await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

      // 1. 纯键盘导航至 FE-HTML-001 并按 Enter 触发挂起中的详情请求
      await tabUntilFocused(page, 'button.rule-card-btn[data-rule-id="FE-HTML-001"]', 30);
      await page.keyboard.press('Enter');
      await detailArrived.promise;
      await expect(page.locator('#detail-status')).toContainText('正在加载 FE-HTML-001 详情');

      // 2. 纯键盘 Shift+Tab 返回搜索框并输入 xyzzzzz 触发空结果态
      await shiftTabUntilFocused(page, '#rule-search-input', 20);
      await page.keyboard.type('xyzzzzz');
      const emptyResetBtn = page.locator('#empty-reset-btn');
      await expect(emptyResetBtn).toHaveCount(1);
      await expect(emptyResetBtn).toBeVisible();

      // 3. 纯键盘 Tab 到“清空筛选并恢复列表”按钮，记录响应前的活动节点与 DOM 身份
      await tabUntilFocused(page, '#empty-reset-btn', 20);
      const beforeFocusId = await page.evaluate(() => {
        (window as unknown as { __trackedEmptyBtn: Element | null }).__trackedEmptyBtn =
          document.activeElement;
        return document.activeElement?.id ?? document.activeElement?.tagName ?? 'null';
      });
      expect(beforeFocusId).toBe('empty-reset-btn');

      // 4. 放行挂起的详情响应（200 或 500）并等待详情区域完成更新
      const settledResp = page.waitForResponse(
        (res) => res.url().endsWith('/rules/FE-HTML-001.json') && res.status() === scenario.status
      );
      detailRelease.resolve();
      await settledResp;

      if (scenario.status === 200) {
        await expect(page.locator('#detail-status')).toContainText('已加载 FE-HTML-001');
      } else {
        await expect(page.locator('#detail-error-region')).toBeVisible();
        await expect(page.locator('#detail-error-region')).toContainText('500');
      }

      // 5. 断言响应后焦点仍留在原 #empty-reset-btn（绝不掉回 BODY），按钮唯一、可见、可操作
      const afterFocusCheck = await page.evaluate(() => {
        const active = document.activeElement;
        const tracked = (window as unknown as { __trackedEmptyBtn: Element | null })
          .__trackedEmptyBtn;
        return {
          tag: active?.tagName ?? 'null',
          id: active?.id ?? '',
          sameNode: active !== null && active === tracked,
          overflow: document.documentElement.scrollWidth > window.innerWidth
        };
      });
      expect(afterFocusCheck.tag).toBe('BUTTON');
      expect(afterFocusCheck.id).toBe('empty-reset-btn');
      expect(afterFocusCheck.sameNode).toBe(true);
      expect(afterFocusCheck.overflow).toBe(false);
      await expect(emptyResetBtn).toHaveCount(1);
      await expect(emptyResetBtn).toBeVisible();

      // 6. 直接按 Enter 或 Space 激活恢复按钮，断言列表恢复、无隐藏重复按钮、焦点回到搜索框且下一 Tab 落至检索按钮
      await page.keyboard.press(scenario.activateKey);
      await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
      await expect(emptyResetBtn).toHaveCount(0);
      await expect(page.locator('#rule-search-input')).toHaveValue('');
      await expect(page.locator('#rule-search-input')).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(page.locator('#search-submit-btn')).toBeFocused();

      expect(unexpectedErrors).toEqual([]);
    });
  }

  test('does not steal focus to #empty-reset-btn when user moved focus to another control before in-flight detail settles (E)', async ({
    page
  }) => {
    const unexpectedErrors = await attachErrorGuards(page);
    const detailArrived = createSignal();
    const detailRelease = createSignal();

    await page.route('**/rules/FE-HTML-001.json', async (route) => {
      detailArrived.resolve();
      await detailRelease.promise;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: readGeneratedRuleJson('FE-HTML-001')
      });
    });

    await page.goto('/');
    await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);

    await tabUntilFocused(page, 'button.rule-card-btn[data-rule-id="FE-HTML-001"]', 30);
    await page.keyboard.press('Enter');
    await detailArrived.promise;

    await shiftTabUntilFocused(page, '#rule-search-input', 20);
    await page.keyboard.type('xyzzzzz');
    await expect(page.locator('#empty-reset-btn')).toBeVisible();

    // 用户将焦点移到“清空条件”按钮，而非空态恢复按钮
    await tabUntilFocused(page, '#clear-filters-btn', 10);
    await expect(page.locator('#clear-filters-btn')).toBeFocused();

    const resp = page.waitForResponse(
      (res) => res.url().endsWith('/rules/FE-HTML-001.json') && res.status() === 200
    );
    detailRelease.resolve();
    await resp;
    await expect(page.locator('#detail-status')).toContainText('已加载 FE-HTML-001');

    // 焦点必须继续留在 #clear-filters-btn，绝不抢回空态按钮或详情标题
    await expect(page.locator('#clear-filters-btn')).toBeFocused();
    expect(unexpectedErrors).toEqual([]);
  });

  for (const viewport of [
    { width: 320, height: 640 },
    { width: 1280, height: 800 }
  ]) {
    test(`rejects Unicode code-point invalid index & detail titles ("𠮷规则", "😀😀") at ${viewport.width}px and recovers via real retry without retaining invalid state (P1-R3)`, async ({
      page
    }) => {
      const unexpectedErrors = await attachErrorGuards(page);
      const consoleErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      await page.setViewportSize(viewport);

      const realIndex = JSON.parse(readGeneratedIndexJson()) as {
        rules: Array<Record<string, unknown>>;
      } & Record<string, unknown>;
      // 索引注入 UTF-16 长度为 4 但 Unicode 码点数不足 4 的非法标题："𠮷规则"（3 码点）与 "😀😀"（2 码点）
      const unicodeInvalidIndex = {
        ...realIndex,
        rules: realIndex.rules.map((r, i) =>
          i === 0 ? { ...r, titleZh: '𠮷规则' } : i === 1 ? { ...r, titleZh: '😀😀' } : r
        )
      };

      const realApiDetail = JSON.parse(readGeneratedRuleJson('FE-API-001')) as Record<
        string,
        unknown
      >;
      const supplementaryInvalidDetail = { ...realApiDetail, titleZh: '𠮷规则' };
      const emojiInvalidDetail = { ...realApiDetail, titleZh: '😀😀' };

      let indexAttempts = 0;
      await page.route('**/index.json', async (route) => {
        indexAttempts += 1;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: indexAttempts === 1 ? JSON.stringify(unicodeInvalidIndex) : readGeneratedIndexJson()
        });
      });

      let detailAttempts = 0;
      await page.route('**/rules/FE-API-001.json', async (route) => {
        detailAttempts += 1;
        if (detailAttempts === 1) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(supplementaryInvalidDetail)
          });
          return;
        }
        if (detailAttempts === 2) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(emojiInvalidDetail)
          });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: readGeneratedRuleJson('FE-API-001')
        });
      });

      // 1. 索引首次返回 "𠮷规则"/"😀😀" -> 必须拒绝、不渲染列表、状态非成功、出现重试入口且无横向溢出
      await page.goto('/');
      await expect(page.locator('#index-error-region')).toBeVisible();
      await expect(page.locator('#index-error-region')).toHaveAttribute('role', 'alert');
      await expect(page.locator('#index-error-region')).toContainText('titleZh');
      await expect(page.locator('#index-error-region')).toContainText('Unicode 码点');
      await expect(page.locator('#results-status')).toContainText('规则索引加载失败');
      await expect(page.locator('#results-status')).not.toContainText('当前显示');
      await expect(page.locator('.rule-card-btn')).toHaveCount(0);
      await expect(page.locator('#rule-list-container')).not.toContainText('𠮷规则');
      await expect(page.locator('#rule-list-container')).not.toContainText('😀😀');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      ).toBe(false);

      // 2. 点击真实索引重试按钮 -> 收到合法响应并恢复全部 11 条规则
      const retryIndexResp = page.waitForResponse(
        (res) => res.url().endsWith('/index.json') && res.status() === 200
      );
      await page.locator('#retry-index-btn').click();
      await retryIndexResp;
      await expect(page.locator('#index-error-region')).toBeHidden();
      await expect(page.locator('.rule-card-btn')).toHaveCount(TOTAL_RULES);
      await expect(page.locator('#results-status')).toContainText(`当前显示 ${TOTAL_RULES} 条规则`);

      // 3. 详情首次返回 "𠮷规则"（3 码点、UTF-16 长度 4）-> 必须拒绝且不渲染为已加载内容
      await page.locator('button.rule-card-btn[data-rule-id="FE-API-001"]').click();
      await expect(page.locator('#detail-error-region')).toBeVisible();
      await expect(page.locator('#detail-error-region')).toHaveAttribute('role', 'alert');
      await expect(page.locator('#detail-error-region')).toContainText('titleZh');
      await expect(page.locator('#detail-error-region')).toContainText('Unicode 码点');
      await expect(page.locator('#detail-status')).toContainText('未能加载 FE-API-001 详情');
      await expect(page.locator('#detail-status')).not.toContainText('已加载');
      await expect(page.locator('#detail-status')).not.toContainText('𠮷规则');
      await expect(page.locator('#detail-rule-title')).toHaveCount(0);
      await expect(page.locator('#rule-detail-container')).not.toContainText('𠮷规则');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      ).toBe(false);

      // 4. 首次重试返回 "😀😀"（2 码点、UTF-16 长度 4）-> 仍拒绝且不保留为有效详情
      const secondDetailResp = page.waitForResponse(
        (res) => res.url().endsWith('/rules/FE-API-001.json') && res.status() === 200
      );
      await page.locator('#retry-detail-btn').click();
      await secondDetailResp;
      await expect(page.locator('#detail-error-region')).toBeVisible();
      await expect(page.locator('#detail-error-region')).toContainText('Unicode 码点长度（2）');
      await expect(page.locator('#detail-status')).not.toContainText('已加载');
      await expect(page.locator('#detail-status')).not.toContainText('😀😀');
      await expect(page.locator('#detail-rule-title')).toHaveCount(0);

      // 5. 再次点击真实重试按钮 -> 收到合法 FE-API-001.json 后完整恢复，前两次非法响应未残留
      const thirdDetailResp = page.waitForResponse(
        (res) => res.url().endsWith('/rules/FE-API-001.json') && res.status() === 200
      );
      await page.locator('#retry-detail-btn').click();
      await thirdDetailResp;

      await expect(page.locator('#detail-error-region')).toBeHidden();
      await expect(page.locator('#detail-status')).toContainText(
        '已加载 FE-API-001：使用外部响应数据前验证 HTTP 结果及数据契约'
      );
      await expect(page.locator('#detail-rule-title')).toHaveText(
        '使用外部响应数据前验证 HTTP 结果及数据契约'
      );
      await expect(page.locator('#detail-status')).not.toContainText('𠮷规则');
      await expect(page.locator('#detail-status')).not.toContainText('😀😀');
      await expect(page.locator('#rule-detail-container .detail-header')).not.toContainText(
        '𠮷规则'
      );
      await expect(page.locator('#rule-detail-container .detail-header')).not.toContainText('😀😀');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      ).toBe(false);

      expect(indexAttempts).toBe(2);
      expect(detailAttempts).toBe(3);
      expect(consoleErrors).toEqual([]);
      expect(unexpectedErrors).toEqual([]);
    });
  }
});
