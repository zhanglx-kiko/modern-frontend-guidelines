import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { expect } from '@playwright/test';

// Only requests under test are redirected. Keep a real TCP response open before
// headers or after the first JSON byte. Playwright fulfill() buffers the whole body.
async function checkDeadlines(page, pattern, submit, recover) {
  let phase;
  let requests = 0;
  const server = createServer((req, res) => {
    req.resume();
    res.setHeader('Access-Control-Allow-Origin', new URL(page.url()).origin);
    res.setHeader(
      'Access-Control-Allow-Headers',
      'x-sveltekit-action, content-type, x-demo-viewer'
    );
    if (req.method === 'OPTIONS') {
      res.writeHead(204).end();
      return;
    }
    requests++;
    if (phase === 'body') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.write('{');
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/slow`;
  try {
    for (phase of ['headers', 'body']) {
      requests = 0;
      let intercepted = 0;
      const slow = async (route) => {
        intercepted++;
        await route.continue({ url });
      };
      await page.route(pattern, slow);
      const start = Date.now();
      const received =
        phase === 'body'
          ? page.waitForResponse(
              (response) => response.url() === url || pattern.test(response.url()),
              { timeout: 4000 }
            )
          : null;
      await submit.click();
      if (received) assert.equal((await received).status(), 200);
      await expect(submit).toBeDisabled();
      await expect(submit).toHaveAttribute('aria-busy', 'true');
      await expect(page.getByRole('alert')).toContainText('超时', { timeout: 10000 });
      const elapsed = Date.now() - start;
      assert(elapsed >= 7500 && elapsed < 10500, `unexpected ${phase} deadline: ${elapsed}ms`);
      assert.equal(intercepted, 1);
      assert.equal(requests, 1);
      await expect(submit).toBeEnabled();
      await expect(submit).toHaveAttribute('aria-busy', 'false');
      await page.unroute(pattern, slow);
      const restored = page.waitForResponse(pattern);
      await submit.click();
      assert.equal((await restored).status(), 200);
      await recover();
      console.log(
        `  ✓ [deadline:${phase}] ${elapsed} ms, one request, unlocked and recovered from real server`
      );
    }
  } finally {
    server.close();
    server.closeAllConnections();
    await once(server, 'close');
  }
}

export async function checkNuxtRecovery(browser, origin, total) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    extraHTTPHeaders: { 'x-demo-viewer': 'deadline_hdr' }
  });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  const api = /\/api\/rules(?:\?|$)/;
  let calls = 0;
  page.on('request', (req) => {
    if (api.test(req.url())) calls++;
  });
  try {
    await page.goto(origin, { waitUntil: 'networkidle' });
    assert.equal(calls, 0);
    const banner = page.getByTestId('nuxt-ssr-viewer');
    await expect(banner).toContainText('deadline_hdr');
    await checkDeadlines(page, api, page.locator('header button'), async () => {
      await expect(banner).toContainText('deadline_hdr');
      await expect(page.locator('.rule-row')).toHaveCount(total);
      await expect(page.getByRole('alert')).toHaveCount(0);
    });
    assert.equal(calls, 4);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

export async function checkNativeAction(page, total) {
  const options = page.locator('input[type=checkbox][name=ruleId]');
  const submit = page.getByTestId('svelte-validate-btn');
  const feedback = page.getByTestId('svelte-save-feedback');
  await expect(options).toHaveCount(total);
  await expect(submit).toBeEnabled();
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [status, message] of [
    [422, '待复核清单不能为空'],
    [200, '服务端校验通过（nojs_svelte）：共 1 条有效规则']
  ]) {
    if (status === 200) await options.first().check();
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.request().method() === 'POST' && r.url().includes('?/validate')
      ),
      submit.click()
    ]);
    assert.equal(response.status(), status);
    await expect(feedback).toContainText(message);
    await expect(page.getByTestId('svelte-ssr-viewer')).toContainText('nojs_svelte');
    assert(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= 320));
  }
  await expect(options.first()).toBeChecked();
  console.log(
    '  ✓ [native] JavaScript disabled, native POST 422 → corrected POST 200, selection and viewer retained, 320px'
  );
}

const action = /\?\/validate$/;
export async function checkSvelteRecovery(browser, origin) {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let posts = 0;
  page.on('request', (req) => {
    if (req.method() === 'POST' && action.test(req.url())) posts++;
  });
  const button = page.getByTestId('svelte-validate-btn');
  const feedback = page.getByTestId('svelte-save-feedback');
  const success = async () =>
    expect(feedback).toContainText('服务端校验通过（fault_viewer）：共 1 条有效规则');
  try {
    await page.goto(`${origin}/?viewer=fault_viewer`, { waitUntil: 'networkidle' });
    await page.getByLabel('按编号或关键字筛选').fill('fesvelte001');
    await page.locator('.bookmark-btn').click();
    async function rejectFault(handler) {
      const before = posts;
      await page.route(action, handler, { times: 1 });
      await button.click();
      await expect(feedback).toHaveAttribute('role', 'alert');
      await expect(feedback).toContainText('校验失败');
      await expect(feedback).not.toContainText('通过');
      await expect(button).toBeEnabled();
      await expect(button).toHaveAttribute('aria-busy', 'false');
      assert.equal(posts, before + 1);
    }
    const empty = (route) => route.fulfill({ json: {} });
    await rejectFault(empty);
    await button.click();
    await success();
    await rejectFault(empty);
    for (const body of [
      '',
      '{',
      '{"type":"unknown"}',
      '{"type":"redirect","status":303,"location":"/"}'
    ]) {
      await rejectFault((route) => route.fulfill({ contentType: 'application/json', body }));
    }
    await rejectFault((route) => route.fulfill({ status: 303, headers: { location: '/' } }));
    await rejectFault((route) => route.abort('failed'));
    // Mutate a real serialized Kit receipt, including contradictory HTTP/action statuses.
    for (const mutation of ['viewer', 'ids', 'action-status', 'http-status', 'location', 'extra']) {
      await rejectFault(async (route) => {
        const response = await route.fetch();
        const json = await response.json();
        const original = JSON.stringify(json);
        if (mutation === 'viewer') json.data = json.data.replace('fault_viewer', 'other');
        if (mutation === 'ids') json.data = json.data.replace('FE-SVELTE-001', 'FE-SSR-004');
        if (mutation === 'action-status') json.status = 422;
        if (mutation === 'location') json.location = '/other';
        if (mutation === 'extra') json.error = 'conflict';
        if (mutation !== 'http-status') assert.notEqual(JSON.stringify(json), original);
        await route.fulfill({ status: mutation === 'http-status' ? 422 : 200, json });
      });
    }
    await button.click();
    await success();
    // Exercise the real fail(422) serialization, mapping the unknown ID back to
    // the current selection to simulate an outdated catalog on the server.
    const rejection = await page.request.post(`${origin}/?/validate`, {
      headers: { origin, accept: 'application/json', 'x-sveltekit-action': 'true' },
      form: { viewer: 'fault_viewer', ruleId: 'FE-UNKNOWN-999' }
    });
    assert.equal(rejection.status(), 422);
    const refusal = await rejection.json();
    refusal.data = refusal.data.replaceAll('FE-UNKNOWN-999', 'FE-SVELTE-001');
    await page.route(action, (route) => route.fulfill({ status: 422, json: refusal }), {
      times: 1
    });
    await button.click();
    await expect(feedback).toContainText('校验未通过（HTTP 422）');
    await expect(feedback).toContainText('不在当前正式目录');
    await button.click();
    await success();
    await checkDeadlines(page, action, button, success);
    await checkLateResponses(page, action, button, feedback, success, true);
    await expect(page.getByTestId('svelte-status')).toContainText('已选 0 条');
    await expect(feedback).toHaveCount(0);
    await expect(button).toBeDisabled();
    await page.goto(`${origin}/?viewer=fault_viewer`, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('svelte-status')).toContainText('已选 1 条');
    await expect(feedback).toHaveCount(0);
    assert.deepEqual(errors, []);
    console.log(
      '  ✓ [action] 200 {} before/after success, empty/malformed/unknown, redirects, disconnect, conflicting receipts, cancellation, stale success/failure, viewer isolation'
    );
  } finally {
    await page.close();
  }
}

// Delay delivery to the component *after* the real fetch has settled. Aborting the
// transport alone cannot prevent these late continuations from changing a newer UI.
export async function checkLateResponses(page, pattern, button, feedback, success, svelte = false) {
  await page.evaluate((source) => {
    const original = globalThis.fetch;
    const match = new RegExp(source);
    const queued = [];
    globalThis.releaseResponse = () => queued.shift()();
    globalThis.pendingResponses = () => queued.length;
    globalThis.fetch = async (...args) => {
      const response = await original(...args);
      if (match.test(response.url)) {
        const text = await response.text();
        globalThis.lastSignal = args[1]?.signal;
        return new Promise((resolve) =>
          queued.push(() =>
            resolve(new Response(text, { status: response.status, headers: response.headers }))
          )
        );
      }
      return response;
    };
    globalThis.restoreFetch = () => {
      globalThis.fetch = original;
    };
  }, pattern.source);
  const pending = async (n) =>
    page.waitForFunction((count) => globalThis.pendingResponses() === count, n, { timeout: 4000 });
  const release = async () => page.evaluate(() => globalThis.releaseResponse());
  try {
    for (const fail of [false, true]) {
      if (fail)
        await page.route(pattern, (route) => route.fulfill({ status: 500, body: 'failed' }), {
          times: 1
        });
      await button.click();
      await pending(1);
      if (svelte && !fail) {
        await page.getByRole('button', { name: '取消校验' }).click();
        await expect(feedback).toContainText('已取消');
        await expect(button).toBeFocused();
      } else {
        const bookmark = page.locator('.bookmark-btn[aria-pressed=true]');
        const selected = await bookmark.elementHandle();
        await selected.click();
        await expect(feedback).toContainText('旧校验结果已忽略');
        await selected.click();
      }
      await button.press('Enter');
      await pending(2);
      await release();
      await expect(button).toBeDisabled();
      await expect(button).toHaveAttribute('aria-busy', 'true');
      await expect(feedback).toHaveCount(0);
      await release();
      await success();
      await expect(button).toBeEnabled();
    }
    if (svelte) {
      // Same-page navigation reuses the component. The old viewer's signal and
      // callback must be invalidated even without a full document reload.
      await button.click();
      await pending(1);
      await page.evaluate(() => {
        const link = globalThis.document.createElement('a');
        link.href = '/?viewer=other';
        globalThis.document.body.append(link);
        link.click();
        link.remove();
      });
      await expect(page.getByTestId('svelte-ssr-viewer')).toContainText('other');
      assert.equal(await page.evaluate(() => globalThis.lastSignal.aborted), true);
      await release();
      await expect(feedback).toHaveCount(0);
    }
  } finally {
    await page.evaluate(() => globalThis.restoreFetch());
  }
}
