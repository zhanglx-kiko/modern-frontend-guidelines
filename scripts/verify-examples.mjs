import {
  checkSvelteRecovery,
  checkNativeAction,
  checkNuxtRecovery,
  checkLateResponses
} from './lib/example-network-checks.mjs';
import { spawn, spawnSync } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { validateHandbook } from './lib/rule-validator.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

export const VALID_EXAMPLE_TARGETS = ['react-next', 'vue-nuxt', 'angular', 'svelte-kit'];

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

export function parseVerifyExamplesArgs(argv) {
  const validSet = new Set(VALID_EXAMPLE_TARGETS);
  const selected = [];

  for (const arg of argv) {
    if (arg.startsWith('--only=')) {
      const rawValue = arg.slice('--only='.length);
      if (rawValue.trim().length === 0) {
        throw new Error(
          `Invalid empty "--only=" flag. Valid targets: ${VALID_EXAMPLE_TARGETS.join(', ')}`
        );
      }
      const parts = rawValue.split(',');
      for (const part of parts) {
        const trimmed = part.trim();
        if (!validSet.has(trimmed)) {
          throw new Error(
            `Unknown example target "${trimmed}" in "${arg}". Valid targets: ${VALID_EXAMPLE_TARGETS.join(', ')}`
          );
        }
        if (!selected.includes(trimmed)) {
          selected.push(trimmed);
        }
      }
      continue;
    }

    throw new Error(
      `Unknown argument "${arg}". Supported usage: node ./scripts/verify-examples.mjs [--only=<${VALID_EXAMPLE_TARGETS.join('|')}>]`
    );
  }

  const targets = selected.length > 0 ? selected : [...VALID_EXAMPLE_TARGETS];
  assert(targets.length > 0, 'No example targets selected for verification.');
  return targets;
}

export async function assertPortAvailable(port, host = '127.0.0.1') {
  await new Promise((resolve, reject) => {
    const tester = net.createServer();
    tester.unref();
    tester.once('error', (err) => {
      reject(
        new Error(
          `Port ${host}:${port} is already occupied (${err.code ?? err.message}). Refusing to reuse or terminate an external process.`
        )
      );
    });
    tester.once('listening', () => {
      tester.close((closeErr) => {
        if (closeErr) reject(closeErr);
        else resolve();
      });
    });
    tester.listen(port, host);
  });
}

async function waitForPortReleased(port, host = '127.0.0.1', timeoutMs = 8_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      await assertPortAvailable(port, host);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  throw new Error(`Port ${host}:${port} remained occupied after stopping child process.`);
}

function attachBoundedOutput(childProc, maxBytes = 64 * 1024) {
  let stdoutBuf = '';
  let stderrBuf = '';
  const append = (current, chunk) => {
    const combined = current + chunk.toString('utf8');
    return combined.length > maxBytes ? combined.slice(combined.length - maxBytes) : combined;
  };
  childProc.stdout?.on('data', (chunk) => {
    stdoutBuf = append(stdoutBuf, chunk);
  });
  childProc.stderr?.on('data', (chunk) => {
    stderrBuf = append(stderrBuf, chunk);
  });
  return () => ({
    stdout: stdoutBuf.trim(),
    stderr: stderrBuf.trim()
  });
}

function formatChildDiagnostics(label, childProc, getOutput) {
  const out = getOutput();
  const lines = [
    `[${label}] child exitCode=${String(childProc.exitCode)} signal=${String(childProc.signalCode)}`
  ];
  if (out.stderr) lines.push(`stderr tail:\n${out.stderr.slice(-1500)}`);
  if (out.stdout) lines.push(`stdout tail:\n${out.stdout.slice(-1500)}`);
  return lines.join('\n');
}

function runNpmSync(cwd, args, label) {
  console.log(`\n▶ [${label}] npm ${args.join(' ')}`);
  const cmd = process.platform === 'win32' ? 'cmd.exe' : 'npm';
  const cmdArgs = process.platform === 'win32' ? ['/d', '/s', '/c', 'npm', ...args] : args;
  const res = spawnSync(cmd, cmdArgs, {
    cwd,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NUXT_TELEMETRY_DISABLED: '1' },
    stdio: 'inherit'
  });
  if (res.error) {
    throw new Error(`[${label}] Failed to spawn npm: ${res.error.message}`);
  }
  if (res.status !== 0) {
    throw new Error(`[${label}] Command "npm ${args.join(' ')}" exited with code ${res.status}`);
  }
}

async function waitForHttpReady(
  url,
  { label, expectedMarker, childProc, getOutput, timeoutMs = 45_000 }
) {
  const start = Date.now();
  let lastError = 'not ready';
  while (Date.now() - start < timeoutMs) {
    if (childProc.exitCode !== null) {
      throw new Error(
        `[${label}] Server process exited prematurely before ${url} became ready.\n${formatChildDiagnostics(label, childProc, getOutput)}`
      );
    }
    try {
      const resp = await fetch(url);
      if (resp.status === 200) {
        const body = await resp.text();
        if (!expectedMarker || body.includes(expectedMarker)) {
          return;
        }
        lastError = `HTTP 200 missing expected marker "${expectedMarker}"`;
      } else {
        lastError = `HTTP ${resp.status}`;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(
    `[${label}] Timed out waiting for HTTP 200 at ${url} (${lastError}).\n${formatChildDiagnostics(label, childProc, getOutput)}`
  );
}

async function stopChildProcessTree(child, port) {
  try {
    if (child && child.exitCode === null) {
      if (process.platform === 'win32' && child.pid) {
        spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' });
      } else {
        child.kill('SIGTERM');
      }
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 4_000);
        child.once('exit', () => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
  } finally {
    if (typeof port === 'number') {
      await waitForPortReleased(port);
    }
  }
}

async function getNormalizedText(locator) {
  return ((await locator.textContent()) ?? '').replace(/\s+/g, ' ').trim();
}

async function waitForCondition(checkFn, description, timeoutMs = 6_000) {
  const start = Date.now();
  let lastVal = '';
  while (Date.now() - start < timeoutMs) {
    const res = await checkFn();
    if (res === true) return;
    if (typeof res === 'string') lastVal = res;
    await new Promise((r) => setTimeout(r, 40));
  }
  throw new Error(
    `Condition timed out (${timeoutMs}ms): ${description}${lastVal ? ` [last: ${lastVal}]` : ''}`
  );
}

async function verifyReactNext(browser, expectedTotalRules) {
  const dir = path.join(repoRoot, 'examples/react-next');
  runNpmSync(dir, ['run', 'typecheck'], 'react-next');
  runNpmSync(dir, ['run', 'test'], 'react-next');
  runNpmSync(dir, ['run', 'build'], 'react-next');

  const port = 3101;
  await assertPortAvailable(port);
  const origin = `http://127.0.0.1:${port}`;
  const serverProc = spawn(
    process.execPath,
    [
      path.join(dir, 'node_modules/next/dist/bin/next'),
      'start',
      '-H',
      '127.0.0.1',
      '-p',
      String(port)
    ],
    { cwd: dir, env: { ...process.env, NODE_ENV: 'production' }, stdio: 'pipe' }
  );
  const getOutput = attachBoundedOutput(serverProc);

  try {
    await waitForHttpReady(`${origin}/?viewer=warmup`, {
      label: 'react-next',
      expectedMarker: 'FE-REACT-002',
      childProc: serverProc,
      getOutput
    });

    // 1. SSR HTML 隔离、请求头、冲突优先级、非法值回退（FE-SSR-001 / FE-SSR-002）
    const [r1, r2, rHdr, rConflict, rInvalid] = await Promise.all([
      fetch(`${origin}/?viewer=react_alice`),
      fetch(`${origin}/?viewer=react_bob`),
      fetch(`${origin}/`, { headers: { 'x-demo-viewer': 'react_hdr_reader' } }),
      fetch(`${origin}/?viewer=react_query_wins`, {
        headers: { 'x-demo-viewer': 'react_hdr_loses' }
      }),
      fetch(`${origin}/?viewer=%3Cscript%3E`)
    ]);
    for (const [label, resp] of [
      ['alice', r1],
      ['bob', r2],
      ['header', rHdr],
      ['conflict', rConflict],
      ['invalid', rInvalid]
    ]) {
      assert(
        resp.status === 200,
        `react-next SSR (${label}) expected HTTP 200, got ${resp.status}`
      );
    }
    const [h1, h2, hHdr, hConflict, hInvalid] = await Promise.all([
      r1.text(),
      r2.text(),
      rHdr.text(),
      rConflict.text(),
      rInvalid.text()
    ]);
    assert(
      h1.includes('react_alice') && !h1.includes('react_bob'),
      'react-next SSR isolation failed for alice'
    );
    assert(
      h2.includes('react_bob') && !h2.includes('react_alice'),
      'react-next SSR isolation failed for bob'
    );
    assert(hHdr.includes('react_hdr_reader'), 'react-next SSR header-only viewer failed');
    assert(
      hConflict.includes('react_query_wins') && !hConflict.includes('react_hdr_loses'),
      'react-next SSR query-over-header priority failed'
    );
    assert(hInvalid.includes('>guest<'), 'react-next SSR invalid viewer did not fallback to guest');

    // 2. 服务端清单校验接口真实契约验证（拒绝未知编号/空清单，通过真实目录规则）
    const badUnknown = await fetch(`${origin}/api/bookmarks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-request-id': 'req-bad-unknown-01' },
      body: JSON.stringify({ viewer: 'api_check', ruleIds: ['FE-UNKNOWN-999'] }),
      signal: AbortSignal.timeout(10_000)
    });
    assert(badUnknown.status === 422, `Expected 422 for unknown rule ID, got ${badUnknown.status}`);

    const badEmpty = await fetch(`${origin}/api/bookmarks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-request-id': 'req-bad-empty-001' },
      body: JSON.stringify({ viewer: 'api_check', ruleIds: [] }),
      signal: AbortSignal.timeout(10_000)
    });
    assert(badEmpty.status === 422, `Expected 422 for empty ruleIds, got ${badEmpty.status}`);

    const goodResp = await fetch(`${origin}/api/bookmarks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-request-id': 'req-good-valid-01' },
      body: JSON.stringify({ viewer: 'api_check', ruleIds: ['FE-REACT-002'] }),
      signal: AbortSignal.timeout(10_000)
    });
    assert(goodResp.status === 200, `Expected 200 for valid ruleIds, got ${goodResp.status}`);
    const goodJson = await goodResp.json();
    assert(
      goodJson.ok === true && goodJson.validated === true && goodJson.validatedCount === 1,
      `Unexpected valid API response: ${JSON.stringify(goodJson)}`
    );

    // 3. 无 JS 场景 SSR 可用性验证
    const noJsCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      javaScriptEnabled: false
    });
    const noJsPage = await noJsCtx.newPage();
    await noJsPage.goto(`${origin}/?viewer=nojs_react`, { waitUntil: 'domcontentloaded' });
    assert(
      (await noJsPage.getByTestId('ssr-viewer-banner').textContent())?.includes('nojs_react'),
      'react-next no-JS SSR viewer mismatch'
    );
    await noJsCtx.close();

    // 4. Chromium 真实交互：本地持久化 + 刷新恢复 + 受控延迟双击单请求 + 取消勾选即时失效 + 在途变更失效 + 500 恢复 + 焦点 + 320px
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
    });

    await page.goto(`${origin}/?viewer=e2e_react`, { waitUntil: 'networkidle' });
    assert(
      (await page.getByTestId('ssr-viewer-banner').textContent())?.includes('e2e_react'),
      'react-next hydrated viewer banner mismatch'
    );
    assert(
      (await page.getByTestId('react-status').textContent())?.includes(
        `共 ${expectedTotalRules} 条`
      ),
      `react-next initial total count mismatch (expected ${expectedTotalRules})`
    );

    // 4a. 筛选、收藏、刷新恢复（真实浏览器 localStorage）
    await page.getByLabel('按编号或关键字筛选').fill('fereact002');
    assert(
      (await page.getByTestId('react-status').textContent())?.includes('当前显示 1 条规则'),
      'react-next filter did not narrow to 1 rule'
    );
    await page.locator('.bookmark-btn').first().click();
    await waitForCondition(
      async () =>
        ((await page.getByTestId('react-status').textContent()) ?? '').includes('已选 1 条'),
      'react-next status reflects 1 bookmarked rule'
    );
    await page.reload({ waitUntil: 'networkidle' });
    await waitForCondition(
      async () =>
        ((await page.getByTestId('react-status').textContent()) ?? '').includes('已选 1 条'),
      'react-next localStorage persistence survived reload'
    );

    // 4b. 受控延迟下快速双击 + 键盘连按只发 1 次 POST，提交中按钮禁用且展示忙碌文案
    let postCount = 0;
    let releaseFirstPost;
    const firstPostArrived = new Promise((resolve) => {
      releaseFirstPost = resolve;
    });
    let allowContinue;
    const continueGate = new Promise((resolve) => {
      allowContinue = resolve;
    });

    await page.route('**/api/bookmarks', async (route) => {
      postCount += 1;
      releaseFirstPost();
      await continueGate;
      await route.continue();
    });

    const validateBtn = page.locator('.primary-btn');
    await validateBtn.click();
    await firstPostArrived;
    assert(
      await validateBtn.isDisabled(),
      'react-next validate button must be disabled while submitting'
    );
    assert(
      (await validateBtn.getAttribute('aria-busy')) === 'true',
      'react-next validate button must set aria-busy="true" while submitting'
    );
    // 尝试再次点击与键盘连按，确认被同步锁与 disabled 拦截
    await validateBtn.click({ force: true });
    await page.keyboard.press('Enter');
    allowContinue();

    await page.getByTestId('save-feedback').waitFor({ state: 'visible' });
    assert(postCount === 1, `react-next rapid double submit sent ${postCount} POSTs instead of 1`);
    const okFeedback = (await page.getByTestId('save-feedback').textContent()) ?? '';
    assert(
      okFeedback.includes('服务端校验通过（e2e_react）：共 1 条有效规则') &&
        okFeedback.includes('仅保存在当前浏览器'),
      `react-next validation feedback mismatch: "${okFeedback}"`
    );
    await page.unroute('**/api/bookmarks');

    const feedback = page.getByTestId('save-feedback');
    await page.route('**/api/bookmarks', (route) => route.fulfill({ json: {} }), { times: 1 });
    await validateBtn.click();
    await expect(feedback).toContainText('不符合契约');
    await checkLateResponses(page, /\/api\/bookmarks$/, validateBtn, feedback, async () =>
      expect(feedback).toContainText('服务端校验通过（e2e_react）：共 1 条有效规则')
    );

    // 4c. 取消勾选后旧校验成功提示必须立即失效（变为过期提示）
    await page.getByLabel('按编号或关键字筛选').fill('fereact002');
    await page.locator('.bookmark-btn').first().click();
    await waitForCondition(
      async () =>
        ((await page.getByTestId('save-feedback').textContent()) ?? '').includes('已过期'),
      'react-next unchecking bookmark immediately invalidated previous validation banner'
    );
    assert(
      !((await page.getByTestId('save-feedback').textContent()) ?? '').includes('服务端校验通过'),
      'react-next still showed stale green validation text after unchecking'
    );

    // 4d. 在途期间修改清单，过期响应不得冒充当前清单已校验
    await page.getByRole('button', { name: '重置筛选' }).click();
    await page.locator('.bookmark-btn').nth(0).click();
    await page.locator('.bookmark-btn').nth(1).click();
    let releaseMidFlight;
    const midFlightStarted = new Promise((resolve) => {
      releaseMidFlight = resolve;
    });
    let allowMidFlight;
    const midFlightGate = new Promise((resolve) => {
      allowMidFlight = resolve;
    });
    await page.route('**/api/bookmarks', async (route) => {
      releaseMidFlight();
      await midFlightGate;
      await route.continue();
    });
    await validateBtn.click();
    await midFlightStarted;
    // 在途取消勾选第一条规则
    await page.locator('.bookmark-btn').nth(0).click();
    allowMidFlight();
    await waitForCondition(
      async () =>
        ((await page.getByTestId('save-feedback').textContent()) ?? '').includes(
          '旧校验结果已忽略'
        ),
      'react-next ignored stale in-flight validation response after mid-flight edit'
    );
    await page.unroute('**/api/bookmarks');

    // 4e. HTTP 500 错误告警与重试恢复
    let failOnce = true;
    await page.route('**/api/bookmarks', async (route) => {
      if (failOnce) {
        failOnce = false;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ ok: false, error: 'Simulated upstream error' })
        });
        return;
      }
      await route.continue();
    });
    await validateBtn.click();
    await waitForCondition(
      async () =>
        ((await page.getByTestId('save-feedback').textContent()) ?? '').includes('HTTP 500'),
      'react-next displayed HTTP 500 validation failure'
    );
    await validateBtn.click();
    await waitForCondition(
      async () =>
        ((await page.getByTestId('save-feedback').textContent()) ?? '').includes('服务端校验通过'),
      'react-next recovered cleanly on retry after HTTP 500'
    );
    await page.unroute('**/api/bookmarks');

    // 4f. 清空本地清单并验证刷新保持为 0
    await page.getByTestId('clear-local-checklist-btn').click();
    await page.reload({ waitUntil: 'networkidle' });
    await waitForCondition(
      async () =>
        ((await page.getByTestId('react-status').textContent()) ?? '').includes('已选 0 条'),
      'react-next clear local checklist persisted across reload'
    );

    // 4g. 空态重置键盘焦点不落回 BODY + 320px 无横向溢出
    await page.getByLabel('按编号或关键字筛选').fill('xyzzzzz-no-match');
    const emptyBtn = page.locator('.empty-box button');
    await emptyBtn.waitFor({ state: 'visible' });
    await emptyBtn.focus();
    await page.keyboard.press('Enter');
    await waitForCondition(
      async () =>
        (await page.evaluate(() => globalThis.document.activeElement?.tagName ?? '')) === 'INPUT',
      'react-next empty reset restored focus to search input'
    );

    await page.setViewportSize({ width: 320, height: 640 });
    const overflow320 = await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth > globalThis.window.innerWidth
    );
    assert(!overflow320, 'react-next overflowed horizontally at 320px');

    const unexpected = errors.filter((e) => !e.includes('500 (Internal Server Error)'));
    assert(unexpected.length === 0, `react-next browser errors:\n${unexpected.join('\n')}`);
    await context.close();

    // 4h. localStorage 不可用时显式告警且不崩溃
    const brokenStorageCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await brokenStorageCtx.addInitScript(() => {
      Object.defineProperty(globalThis.window, 'localStorage', {
        get() {
          throw new Error('QuotaExceededError simulated');
        }
      });
    });
    const brokenPage = await brokenStorageCtx.newPage();
    await brokenPage.goto(`${origin}/?viewer=storage_fail`, { waitUntil: 'networkidle' });
    await brokenPage.getByTestId('storage-notice').waitFor({ state: 'visible' });
    await brokenStorageCtx.close();

    console.log(
      '✓ [react-next] typecheck + unit + build + SSR matrix + localStorage/validation/double-submit/stale-invalidation/500-recovery/storage-error/focus/320px PASSED.'
    );
  } finally {
    await stopChildProcessTree(serverProc, port);
  }
}

async function verifyVueNuxt(browser, expectedTotalRules) {
  const dir = path.join(repoRoot, 'examples/vue-nuxt');
  runNpmSync(dir, ['run', 'typecheck'], 'vue-nuxt');
  runNpmSync(dir, ['run', 'test'], 'vue-nuxt');
  runNpmSync(dir, ['run', 'build'], 'vue-nuxt');

  const port = 3102;
  await assertPortAvailable(port);
  const origin = `http://127.0.0.1:${port}`;
  const serverProc = spawn(process.execPath, [path.join(dir, 'scripts/start.mjs')], {
    cwd: dir,
    env: { ...process.env, NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(port) },
    stdio: 'pipe'
  });
  const getOutput = attachBoundedOutput(serverProc);

  try {
    await waitForHttpReady(`${origin}/?viewer=warmup`, {
      label: 'vue-nuxt',
      expectedMarker: 'FE-VUE-001',
      childProc: serverProc,
      getOutput
    });

    // 1. 完整 8 类 Nuxt 身份矩阵（SSR HTML + 水合后 0 重复 /api/rules + 0 hydration warning）
    const identityMatrix = [
      { name: 'default-guest', path: '/', headers: {}, expected: 'guest' },
      {
        name: 'query-only',
        path: '/?viewer=nuxt_query_only',
        headers: {},
        expected: 'nuxt_query_only'
      },
      {
        name: 'header-only',
        path: '/',
        headers: { 'x-demo-viewer': 'header_reader' },
        expected: 'header_reader'
      },
      {
        name: 'both-equal',
        path: '/?viewer=same_reader',
        headers: { 'x-demo-viewer': 'same_reader' },
        expected: 'same_reader'
      },
      {
        name: 'both-conflict-query-wins',
        path: '/?viewer=query_wins',
        headers: { 'x-demo-viewer': 'header_loses' },
        expected: 'query_wins'
      },
      {
        name: 'invalid-query-fallback',
        path: '/?viewer=%3Cscript%3E',
        headers: { 'x-demo-viewer': 'ignored_hdr' },
        expected: 'guest'
      },
      {
        name: 'empty-query-fallback',
        path: '/?viewer=',
        headers: { 'x-demo-viewer': 'ignored_hdr' },
        expected: 'guest'
      },
      {
        name: 'duplicate-query-first-wins',
        path: '/?viewer=first_dup&viewer=second_dup',
        headers: {},
        expected: 'first_dup'
      }
    ];

    for (const tc of identityMatrix) {
      // 1a. 原始 SSR HTML 校验
      const ssrResp = await fetch(`${origin}${tc.path}`, { headers: tc.headers });
      assert(
        ssrResp.status === 200,
        `vue-nuxt SSR (${tc.name}) expected HTTP 200, got ${ssrResp.status}`
      );
      const ssrHtml = await ssrResp.text();
      assert(
        ssrHtml.includes(`>${tc.expected}<`) && ssrHtml.includes('FE-VUE-001'),
        `vue-nuxt SSR HTML (${tc.name}) missing expected viewer "${tc.expected}" or catalog`
      );

      // 1b. Chromium 真实水合验证（0 客户端 /api/rules 重复请求 + 0 console.error + 0 hydration warning）
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        extraHTTPHeaders: tc.headers
      });
      const page = await ctx.newPage();
      const errors = [];
      const hydrationWarnings = [];
      const clientApiCalls = [];
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
        if (m.type() === 'warning' && /hydrat/i.test(m.text())) {
          hydrationWarnings.push(`console.warn: ${m.text()}`);
        }
      });
      page.on('request', (req) => {
        if (req.url().includes('/api/rules')) {
          clientApiCalls.push(req.url());
        }
      });

      await page.goto(`${origin}${tc.path}`, { waitUntil: 'networkidle' });
      const bannerText = (await page.getByTestId('nuxt-ssr-viewer').textContent()) ?? '';
      assert(
        bannerText.includes(tc.expected) && bannerText.includes(`${expectedTotalRules} 条正式规则`),
        `vue-nuxt hydrated banner (${tc.name}) mismatch: "${bannerText}"`
      );
      assert(
        clientApiCalls.length === 0,
        `vue-nuxt (${tc.name}) violated FE-SSR-003: client refetched /api/rules (${JSON.stringify(clientApiCalls)})`
      );
      assert(
        hydrationWarnings.length === 0,
        `vue-nuxt (${tc.name}) emitted hydration warnings:\n${hydrationWarnings.join('\n')}`
      );
      assert(errors.length === 0, `vue-nuxt (${tc.name}) browser errors:\n${errors.join('\n')}`);
      await ctx.close();
    }

    // 2. 仅请求头无 JS 场景 + 并发双视角请求隔离验证
    const noJsCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      javaScriptEnabled: false,
      extraHTTPHeaders: { 'x-demo-viewer': 'nojs_hdr_reader' }
    });
    const noJsPage = await noJsCtx.newPage();
    await noJsPage.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
    assert(
      ((await noJsPage.getByTestId('nuxt-ssr-viewer').textContent()) ?? '').includes(
        'nojs_hdr_reader'
      ),
      'vue-nuxt no-JS header-only SSR failed'
    );
    await noJsCtx.close();

    const [rConcA, rConcB] = await Promise.all([
      fetch(`${origin}/`, { headers: { 'x-demo-viewer': 'nuxt_conc_hdr_a' } }),
      fetch(`${origin}/?viewer=nuxt_conc_qry_b`)
    ]);
    const [hConcA, hConcB] = await Promise.all([rConcA.text(), rConcB.text()]);
    assert(
      hConcA.includes('nuxt_conc_hdr_a') && !hConcA.includes('nuxt_conc_qry_b'),
      'vue-nuxt concurrent isolation failed for viewer A'
    );
    assert(
      hConcB.includes('nuxt_conc_qry_b') && !hConcB.includes('nuxt_conc_hdr_a'),
      'vue-nuxt concurrent isolation failed for viewer B'
    );

    // 3. 水合后交互回归（R6：筛选等级切换后 watchNotice 不得陈旧 + 空态 Enter 焦点恢复 + 320px）
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      extraHTTPHeaders: { 'x-demo-viewer': 'header_interact' }
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
    });

    await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
    await page.getByLabel('按编号或关键字筛选').fill('fevue001');
    assert(
      ((await page.getByTestId('nuxt-status').textContent()) ?? '').includes('当前显示 1 条规则'),
      'vue-nuxt computed filter did not narrow to 1 rule'
    );
    await waitForCondition(
      async () =>
        ((await page.getByTestId('nuxt-watch-note').textContent()) ?? '').includes(
          '已按关键字“fevue001”筛选出 1 条规则'
        ),
      'vue-nuxt watch debounced notice updated to 1 rule'
    );

    // R6 关键回归：保持关键字 fevue001，点击“参考”等级，两条状态必须一致显示 0 条规则
    await page.getByRole('button', { name: '参考', exact: true }).click();
    await waitForCondition(async () => {
      const status = (await page.getByTestId('nuxt-status').textContent()) ?? '';
      const watchText = (await page.getByTestId('nuxt-watch-note').textContent()) ?? '';
      return status.includes('当前显示 0 条规则') && watchText.includes('筛选出 0 条规则');
    }, 'vue-nuxt status and watchNotice both updated to 0 rules after level filter change');

    // R6 关键回归：空态按钮纯键盘 Enter 重置后，焦点恢复到 #nuxt-rule-search（绝不落回 BODY）
    const emptyResetBtn = page.locator('.empty-box button');
    await emptyResetBtn.waitFor({ state: 'visible' });
    await emptyResetBtn.focus();
    await page.keyboard.press('Enter');
    await waitForCondition(
      async () =>
        ((await page.getByTestId('nuxt-status').textContent()) ?? '').includes(
          `当前显示 ${expectedTotalRules} 条规则`
        ) &&
        (await page.evaluate(() => globalThis.document.activeElement?.id ?? '')) ===
          'nuxt-rule-search',
      'vue-nuxt empty reset restored full list and moved focus to #nuxt-rule-search'
    );

    // 确认顶部“重置筛选”不会强行抢走用户焦点到搜索框
    const topResetBtn = page.getByRole('button', { name: '重置筛选' });
    await topResetBtn.focus();
    await page.keyboard.press('Enter');
    const focusedTextAfterTopReset = await page.evaluate(
      () => globalThis.document.activeElement?.textContent?.trim() ?? ''
    );
    assert(
      focusedTextAfterTopReset === '重置筛选',
      `vue-nuxt top reset unexpectedly stole focus to "${focusedTextAfterTopReset}"`
    );

    await page.setViewportSize({ width: 320, height: 640 });
    const overflow320 = await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth > globalThis.window.innerWidth
    );
    assert(!overflow320, 'vue-nuxt overflowed horizontally at 320px');
    assert(errors.length === 0, `vue-nuxt browser errors:\n${errors.join('\n')}`);
    await ctx.close();

    await checkNuxtRecovery(browser, origin, expectedTotalRules);
    console.log(
      '✓ [vue-nuxt] typecheck + unit + build + 8-case SSR/header hydration matrix (0 client refetch, 0 hydration warn) + R6 derived notice/focus + 320px PASSED.'
    );
  } finally {
    await stopChildProcessTree(serverProc, port);
  }
}

async function verifyAngular(browser, expectedTotalRules) {
  const dir = path.join(repoRoot, 'examples/angular');
  runNpmSync(dir, ['run', 'lint'], 'angular');
  runNpmSync(dir, ['run', 'typecheck'], 'angular');
  runNpmSync(dir, ['run', 'test'], 'angular');
  runNpmSync(dir, ['run', 'build'], 'angular');

  const port = 3103;
  await assertPortAvailable(port);
  const origin = `http://127.0.0.1:${port}`;
  const serverProc = spawn(process.execPath, [path.join(dir, 'scripts/preview.mjs')], {
    cwd: dir,
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port) },
    stdio: 'pipe'
  });
  const getOutput = attachBoundedOutput(serverProc);

  try {
    await waitForHttpReady(`${origin}/`, {
      label: 'angular',
      expectedMarker: '<app-root>',
      childProc: serverProc,
      getOutput
    });

    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
    });

    // 1. 故障注入验证错误恢复路径（首次 500 -> 重试 200）
    let interceptedOnce = false;
    await page.route('**/rules-index.json', async (route) => {
      if (!interceptedOnce) {
        interceptedOnce = true;
        await route.fulfill({ status: 500, body: 'Internal Server Error' });
        return;
      }
      await route.continue();
    });

    await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
    await page.getByTestId('ng-error').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: '重试加载' }).click();
    await page.getByTestId('ng-status').waitFor({ state: 'visible' });
    assert(
      ((await page.getByTestId('ng-status').textContent()) ?? '').includes(
        `共 ${expectedTotalRules} 条正式规则`
      ),
      `angular retry recovery did not load ${expectedTotalRules} rules`
    );

    // 2. Signals 筛选 + R6 回归（切换等级后 streamNotice 实时同步 0 条，不得陈旧）
    await page.getByLabel('按编号或关键字筛选').fill('feang002');
    assert(
      ((await page.getByTestId('ng-status').textContent()) ?? '').includes('当前显示 1 条规则'),
      'angular Signals filter did not narrow to 1 rule'
    );
    await waitForCondition(
      async () =>
        ((await page.getByTestId('ng-stream-notice').textContent()) ?? '').includes(
          '已按关键字“feang002”筛选出 1 条规则'
        ),
      'angular RxJS stream notice updated to 1 rule'
    );

    await page.getByRole('button', { name: '参考', exact: true }).click();
    await waitForCondition(async () => {
      const status = (await page.getByTestId('ng-status').textContent()) ?? '';
      const notice = (await page.getByTestId('ng-stream-notice').textContent()) ?? '';
      return status.includes('当前显示 0 条规则') && notice.includes('筛选出 0 条规则');
    }, 'angular status and streamNotice both updated to 0 rules after level filter change');

    // 3. R6 回归：空态按钮纯键盘 Enter 恢复后焦点回到 #ng-rule-search（绝不落回 BODY）
    const emptyResetBtn = page.locator('.empty-box button');
    await emptyResetBtn.waitFor({ state: 'visible' });
    await emptyResetBtn.focus();
    await page.keyboard.press('Enter');
    await waitForCondition(
      async () =>
        ((await page.getByTestId('ng-status').textContent()) ?? '').includes(
          `当前显示 ${expectedTotalRules} 条规则`
        ) &&
        (await page.evaluate(() => globalThis.document.activeElement?.id ?? '')) ===
          'ng-rule-search',
      'angular empty reset restored full list and moved focus to #ng-rule-search'
    );

    // 顶部重置筛选按钮不抢走用户焦点
    const topResetBtn = page.getByRole('button', { name: '重置筛选' });
    await topResetBtn.focus();
    await page.keyboard.press('Enter');
    const focusedTextAfterTopReset = await page.evaluate(
      () => globalThis.document.activeElement?.textContent?.trim() ?? ''
    );
    assert(
      focusedTextAfterTopReset === '重置筛选',
      `angular top reset unexpectedly stole focus to "${focusedTextAfterTopReset}"`
    );

    // 4. 收藏交互与 320px 响应式检查
    await page.locator('.bookmark-btn').first().click();
    await waitForCondition(
      async () =>
        ((await page.getByTestId('ng-stream-notice').textContent()) ?? '').includes(
          '已收藏（本页内存）1 条'
        ),
      'angular bookmark toggle reflected in notice'
    );

    await page.setViewportSize({ width: 320, height: 640 });
    const overflow320 = await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth > globalThis.window.innerWidth
    );
    assert(!overflow320, 'angular overflowed horizontally at 320px');

    const unexpected = errors.filter((e) => !e.includes('500 (Internal Server Error)'));
    assert(unexpected.length === 0, `angular browser errors:\n${unexpected.join('\n')}`);
    await context.close();
    console.log(
      '✓ [angular] angular-eslint + typecheck + unit + build + preview server + 500 recovery + R6 derived notice/focus + 320px PASSED.'
    );
  } finally {
    await stopChildProcessTree(serverProc, port);
  }
}

async function verifySvelteKit(browser, expectedTotalRules) {
  const dir = path.join(repoRoot, 'examples/svelte-kit');
  runNpmSync(dir, ['run', 'check'], 'svelte-kit');
  runNpmSync(dir, ['run', 'lint'], 'svelte-kit');
  runNpmSync(dir, ['run', 'test'], 'svelte-kit');
  runNpmSync(dir, ['run', 'build'], 'svelte-kit');

  const port = 3104;
  await assertPortAvailable(port);
  const origin = `http://127.0.0.1:${port}`;
  const serverProc = spawn(process.execPath, [path.join(dir, 'scripts/start.mjs')], {
    cwd: dir,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      HOST: '127.0.0.1',
      PORT: String(port),
      ORIGIN: origin
    },
    stdio: 'pipe'
  });
  const getOutput = attachBoundedOutput(serverProc);

  try {
    await waitForHttpReady(`${origin}/?viewer=warmup`, {
      label: 'svelte-kit',
      expectedMarker: 'FE-SVELTE-001',
      childProc: serverProc,
      getOutput
    });

    // 1. 并发 SSR HTML 请求隔离 + 请求头 + 冲突优先级 + 非法值回退（FE-SSR-001 / FE-SSR-004）
    const [r1, r2, rHdr, rConflict, rInvalid] = await Promise.all([
      fetch(`${origin}/?viewer=sk_alice`),
      fetch(`${origin}/?viewer=sk_bob`),
      fetch(`${origin}/`, { headers: { 'x-demo-viewer': 'sk_hdr_reader' } }),
      fetch(`${origin}/?viewer=sk_query_wins`, {
        headers: { 'x-demo-viewer': 'sk_hdr_loses' }
      }),
      fetch(`${origin}/?viewer=%3Cscript%3E`)
    ]);
    for (const [label, resp] of [
      ['alice', r1],
      ['bob', r2],
      ['header', rHdr],
      ['conflict', rConflict],
      ['invalid', rInvalid]
    ]) {
      assert(
        resp.status === 200,
        `svelte-kit SSR (${label}) expected HTTP 200, got ${resp.status}`
      );
    }
    const [h1, h2, hHdr, hConflict, hInvalid] = await Promise.all([
      r1.text(),
      r2.text(),
      rHdr.text(),
      rConflict.text(),
      rInvalid.text()
    ]);
    assert(
      h1.includes('sk_alice') && !h1.includes('sk_bob'),
      'svelte-kit SSR isolation failed for alice'
    );
    assert(
      h2.includes('sk_bob') && !h2.includes('sk_alice'),
      'svelte-kit SSR isolation failed for bob'
    );
    assert(hHdr.includes('sk_hdr_reader'), 'svelte-kit SSR header-only viewer failed');
    assert(
      hConflict.includes('sk_query_wins') && !hConflict.includes('sk_hdr_loses'),
      'svelte-kit SSR query-over-header priority failed'
    );
    assert(hInvalid.includes('>guest<'), 'svelte-kit SSR invalid viewer did not fallback to guest');

    // 2. 无 JS 场景 SSR 检查
    const noJsCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      javaScriptEnabled: false
    });
    const noJsPage = await noJsCtx.newPage();
    await noJsPage.goto(`${origin}/?viewer=nojs_svelte`, { waitUntil: 'domcontentloaded' });
    assert(
      ((await noJsPage.getByTestId('svelte-ssr-viewer').textContent()) ?? '').includes(
        'nojs_svelte'
      ),
      'svelte-kit no-JS SSR viewer mismatch'
    );
    await checkNativeAction(noJsPage, expectedTotalRules);
    await noJsCtx.close();

    // 3. Chromium 真实交互：localStorage 持久化/刷新恢复 + form action 延迟双击仅 1 POST + 取消勾选即时失效 + 在途变更失效 + 500 恢复 + 焦点 + 320px
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
    });

    await page.goto(`${origin}/?viewer=e2e_svelte`, { waitUntil: 'networkidle' });
    assert(
      ((await page.getByTestId('svelte-status').textContent()) ?? '').includes(
        `共 ${expectedTotalRules} 条`
      ),
      `svelte-kit initial total count mismatch (expected ${expectedTotalRules})`
    );

    // 3a. 筛选、收藏、刷新恢复
    await page.getByLabel('按编号或关键字筛选').fill('fesvelte001');
    assert(
      ((await page.getByTestId('svelte-status').textContent()) ?? '').includes('当前显示 1 条规则'),
      'svelte-kit $derived filter did not narrow to 1 rule'
    );
    await page.locator('.bookmark-btn').first().click();
    await waitForCondition(
      async () =>
        (await getNormalizedText(page.getByTestId('svelte-status'))).includes('已选 1 条'),
      'svelte-kit status reflects 1 bookmarked rule'
    );
    await page.reload({ waitUntil: 'networkidle' });
    await waitForCondition(
      async () =>
        (await getNormalizedText(page.getByTestId('svelte-status'))).includes('已选 1 条'),
      'svelte-kit localStorage persistence survived reload'
    );

    // 3b. 受控延迟下快速双击 + 键盘连按只发 1 次 POST，按钮禁用且显示忙碌文案
    let postCount = 0;
    let firstArrived;
    const arrivedPromise = new Promise((resolve) => {
      firstArrived = resolve;
    });
    let releasePost;
    const gatePromise = new Promise((resolve) => {
      releasePost = resolve;
    });
    await page.route('**/*?/validate', async (route) => {
      if (route.request().method() === 'POST') {
        postCount += 1;
        firstArrived();
        await gatePromise;
      }
      await route.continue();
    });

    const submitBtn = page.getByTestId('svelte-validate-btn');
    await submitBtn.click();
    await arrivedPromise;
    assert(
      await submitBtn.isDisabled(),
      'svelte-kit submit button must be disabled while submitting'
    );
    assert(
      (await submitBtn.getAttribute('aria-busy')) === 'true',
      'svelte-kit submit button must set aria-busy="true" while submitting'
    );
    assert(
      ((await submitBtn.textContent()) ?? '').includes('正在服务端校验'),
      'svelte-kit submit button missing busy feedback text'
    );
    await submitBtn.click({ force: true });
    await page.keyboard.press('Enter');
    releasePost();

    await page.getByTestId('svelte-save-feedback').waitFor({ state: 'visible' });
    assert(postCount === 1, `svelte-kit rapid double submit sent ${postCount} POSTs instead of 1`);
    const okFeedback = await getNormalizedText(page.getByTestId('svelte-save-feedback'));
    assert(
      okFeedback.includes('服务端校验通过（e2e_svelte）：共 1 条有效规则') &&
        okFeedback.includes('仅保存在当前浏览器'),
      `svelte-kit validation feedback mismatch: "${okFeedback}"`
    );
    await page.unroute('**/*?/validate');

    // 3c. 取消勾选后旧成功提示立即失效
    await page.getByLabel('按编号或关键字筛选').fill('fesvelte001');
    await page.locator('.bookmark-btn').first().click();
    await waitForCondition(
      async () =>
        (await getNormalizedText(page.getByTestId('svelte-save-feedback'))).includes('已过期'),
      'svelte-kit unchecking immediately invalidated old validation success'
    );
    assert(
      !(await getNormalizedText(page.getByTestId('svelte-save-feedback'))).includes(
        '服务端校验通过'
      ),
      'svelte-kit still showed stale green validation text after unchecking'
    );

    // 3d. 在途期间修改清单，旧响应被忽略
    await page.getByRole('button', { name: '重置筛选' }).click();
    await page.locator('.bookmark-btn').nth(0).click();
    await page.locator('.bookmark-btn').nth(1).click();
    let midArrived;
    const midArrivedPromise = new Promise((resolve) => {
      midArrived = resolve;
    });
    let releaseMid;
    const midGatePromise = new Promise((resolve) => {
      releaseMid = resolve;
    });
    await page.route('**/*?/validate', async (route) => {
      if (route.request().method() === 'POST') {
        midArrived();
        await midGatePromise;
      }
      await route.continue();
    });
    await submitBtn.click();
    await midArrivedPromise;
    await page.locator('.bookmark-btn').nth(0).click();
    releaseMid();
    await waitForCondition(
      async () =>
        ((await page.getByTestId('svelte-save-feedback').textContent()) ?? '').includes(
          '旧校验结果已忽略'
        ),
      'svelte-kit ignored stale in-flight validation response after mid-flight edit'
    );
    await page.unroute('**/*?/validate');

    // 3e. 500 错误提示与重试恢复
    let failOnce = true;
    await page.route('**/*?/validate', async (route) => {
      if (route.request().method() === 'POST' && failOnce) {
        failOnce = false;
        await route.fulfill({
          status: 500,
          contentType: 'text/plain',
          body: 'Internal Server Error'
        });
        return;
      }
      await route.continue();
    });
    await submitBtn.click();
    await waitForCondition(
      async () =>
        ((await page.getByTestId('svelte-save-feedback').textContent()) ?? '').includes('校验失败'),
      'svelte-kit displayed validation error on HTTP 500'
    );
    await submitBtn.click();
    await waitForCondition(
      async () =>
        ((await page.getByTestId('svelte-save-feedback').textContent()) ?? '').includes(
          '服务端校验通过'
        ),
      'svelte-kit recovered cleanly on retry after HTTP 500'
    );
    await page.unroute('**/*?/validate');

    // 3f. 清空本地清单并验证刷新保持为 0
    await page.getByTestId('svelte-clear-local-btn').click();
    await page.reload({ waitUntil: 'networkidle' });
    await waitForCondition(
      async () =>
        (await getNormalizedText(page.getByTestId('svelte-status'))).includes('已选 0 条'),
      'svelte-kit clear local checklist persisted across reload'
    );

    // 3g. 空态 Enter 重置焦点恢复 + 320px 无溢出
    await page.getByLabel('按编号或关键字筛选').fill('xyzzzzz-no-match');
    const emptyResetBtn = page.locator('.empty-box button');
    await emptyResetBtn.waitFor({ state: 'visible' });
    await emptyResetBtn.focus();
    await page.keyboard.press('Enter');
    await waitForCondition(
      async () =>
        (await page.evaluate(() => globalThis.document.activeElement?.id ?? '')) ===
        'sk-rule-search',
      'svelte-kit empty reset restored focus to #sk-rule-search'
    );

    await page.setViewportSize({ width: 320, height: 640 });
    const overflow320 = await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth > globalThis.window.innerWidth
    );
    assert(!overflow320, 'svelte-kit overflowed horizontally at 320px');

    const unexpected = errors.filter((e) => !e.includes('500 (Internal Server Error)'));
    assert(unexpected.length === 0, `svelte-kit browser errors:\n${unexpected.join('\n')}`);
    await context.close();

    // 3h. localStorage 不可用告警
    const brokenStorageCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await brokenStorageCtx.addInitScript(() => {
      Object.defineProperty(globalThis.window, 'localStorage', {
        get() {
          throw new Error('QuotaExceededError simulated');
        }
      });
    });
    const brokenPage = await brokenStorageCtx.newPage();
    await brokenPage.goto(`${origin}/?viewer=storage_fail`, { waitUntil: 'networkidle' });
    await brokenPage.getByTestId('svelte-storage-notice').waitFor({ state: 'visible' });
    await brokenStorageCtx.close();
    await checkSvelteRecovery(browser, origin);

    console.log(
      '✓ [svelte-kit] svelte-check + eslint-plugin-svelte + unit + build + SSR matrix + localStorage/form action/double-submit/stale-invalidation/500-recovery/storage-error/focus/320px PASSED.'
    );
  } finally {
    await stopChildProcessTree(serverProc, port);
  }
}

async function main() {
  const targets = parseVerifyExamplesArgs(process.argv.slice(2));
  const handbook = validateHandbook(repoRoot, { checkFileRefs: false });
  assert(
    handbook.valid && handbook.data,
    `Handbook validation failed prior to examples verification: ${JSON.stringify(handbook.errors)}`
  );
  const expectedTotalRules = handbook.data.rules.length;

  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  let executedCount = 0;

  try {
    for (const target of targets) {
      if (target === 'react-next') {
        await verifyReactNext(browser, expectedTotalRules);
        executedCount += 1;
      } else if (target === 'vue-nuxt') {
        await verifyVueNuxt(browser, expectedTotalRules);
        executedCount += 1;
      } else if (target === 'angular') {
        await verifyAngular(browser, expectedTotalRules);
        executedCount += 1;
      } else if (target === 'svelte-kit') {
        await verifySvelteKit(browser, expectedTotalRules);
        executedCount += 1;
      }
    }
    assert(
      executedCount === targets.length && executedCount > 0,
      'Mismatch in executed example count'
    );
    console.log(
      `\n✓ All ${executedCount} requested framework example verifications PASSED (${targets.join(', ')}). SSR request-isolation checks cover Next, Nuxt, and SvelteKit; Angular uses a built CSR static preview.`
    );
  } finally {
    await browser.close();
  }
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(
      '\nFramework examples verification FAILED:',
      error instanceof Error ? error.message : String(error)
    );
    process.exit(1);
  });
}
