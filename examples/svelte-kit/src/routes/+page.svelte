<script lang="ts">
  import { tick } from 'svelte';
  import { deserialize } from '$app/forms';
  import {
    filterSvelteRules,
    parseSvelteValidationActionData,
    sameSortedRuleIds,
    sanitizeStoredRuleIds,
    type SvelteLevelFilter,
    type SvelteValidationReceipt
  } from '../lib/filter';
  import type { ActionData, PageData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  const levels: readonly SvelteLevelFilter[] = ['ALL', '强制', '推荐', '参考'];

  function getStorageKey(viewer: string): string {
    return `lingxiao:svelte-kit:checklist:${viewer}`;
  }

  // Only the owner may commit a result or release the next submission's lock.
  let active: { controller: AbortController; timer: number } | null = null;
  let submitButton: HTMLButtonElement;

  // 合规：权威状态使用 $state，派生筛选与校验有效性使用纯 $derived（FE-SVELTE-001）
  let query = $state('');
  let level = $state<SvelteLevelFilter>('ALL');
  let selectedId = $state<string | null>(null);
  let bookmarkedIds = $state<readonly string[]>([]);
  let storageReady = $state(false);
  let storageNotice = $state<string | null>(null);
  let submitting = $state(false);
  let verifiedSnapshot = $state<{
    readonly ids: readonly string[];
    readonly receipt: SvelteValidationReceipt;
  } | null>(null);
  let feedbackError = $state<string | null>(null);
  let staleInFlightNotice = $state<string | null>(null);
  let searchInputEl = $state<HTMLInputElement | null>(null);

  const visibleRules = $derived(filterSvelteRules(data.rules, query, level));
  const selectedRule = $derived(
    visibleRules.find((r) => r.id === selectedId) ?? visibleRules[0] ?? null
  );
  const isVerificationCurrent = $derived(
    verifiedSnapshot !== null &&
      verifiedSnapshot.receipt.viewer === data.viewer &&
      sameSortedRuleIds(verifiedSnapshot.ids, bookmarkedIds)
  );

  // 客户端挂载或切换演示视角时，从当前浏览器 localStorage 恢复本地收藏（避免 SSR 水合不一致）
  $effect(() => {
    const viewer = data.viewer;
    bookmarkedIds = [];
    verifiedSnapshot = null;
    feedbackError = null;
    staleInFlightNotice = null;
    submitting = false;
    const allowedIds = new Set(data.rules.map((rule) => rule.id));
    try {
      const raw = window.localStorage.getItem(getStorageKey(viewer));
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        bookmarkedIds = sanitizeStoredRuleIds(parsed, allowedIds);
      } else {
        bookmarkedIds = [];
      }
      storageNotice = null;
    } catch {
      storageNotice = '当前浏览器 localStorage 不可用或数据损坏，本地清单仅保存在本次页面内存中。';
    } finally {
      storageReady = true;
    }
    return () => stopValidation();
  });

  // 合规：仅对外部全局键盘事件挂载 $effect，并返回清理函数（FE-SVELTE-002 / FE-PERF-003）
  $effect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === '/' && document.activeElement !== searchInputEl) {
        event.preventDefault();
        searchInputEl?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  });

  function updateBookmarks(nextIds: readonly string[]): void {
    bookmarkedIds = nextIds;
    feedbackError = null;
    staleInFlightNotice = active
      ? '清单已变动，旧校验结果已忽略，请重新校验。'
      : verifiedSnapshot ? '清单已变动，上次服务端校验结果已过期，请重新校验。' : null;
    verifiedSnapshot = null;
    stopValidation();
    try {
      const key = getStorageKey(data.viewer);
      if (nextIds.length === 0) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, JSON.stringify(nextIds));
      }
      storageNotice = null;
    } catch {
      storageNotice = '写入浏览器 localStorage 失败，本次收藏更改仅在当前页面内存中有效。';
    }
  }

  function toggleBookmark(ruleId: string): void {
    const next = bookmarkedIds.includes(ruleId)
      ? bookmarkedIds.filter((id) => id !== ruleId)
      : [...bookmarkedIds, ruleId];
    updateBookmarks(next);
  }

  function clearLocalChecklist(): void {
    updateBookmarks([]);
  }

  function resetFilters(fromEmptyBox = false): void {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const focusWasInEmptyBox =
      fromEmptyBox && activeEl instanceof HTMLElement && activeEl.closest('.empty-box') !== null;

    query = '';
    level = 'ALL';

    if (focusWasInEmptyBox) {
      void tick().then(() => {
        const currentActive = document.activeElement;
        if (
          currentActive === null ||
          currentActive === document.body ||
          !currentActive.isConnected
        ) {
          searchInputEl?.focus();
        }
      });
    }
  }

  function stopValidation(): void {
    if (!active) return;
    const { controller, timer } = active;
    active = null;
    window.clearTimeout(timer);
    controller.abort();
    submitting = false;
  }

  function cancelValidation(): void {
    stopValidation();
    feedbackError = '已取消本次校验，可重新校验。';
    void tick().then(() => submitButton?.focus());
  }

  async function validate(event: SubmitEvent & { currentTarget: HTMLFormElement }): Promise<void> {
    event.preventDefault();
    if (active || bookmarkedIds.length === 0) return;
    const ids = [...bookmarkedIds];
    const viewer = data.viewer;
    const controller = new AbortController();
    const current = () => active?.controller === controller && viewer === data.viewer &&
      sameSortedRuleIds(ids, bookmarkedIds);
    const timer = window.setTimeout(() => {
      if (!current()) return;
      stopValidation();
      feedbackError = '服务端校验超时，请重试。';
    }, 8_000);
    active = { controller, timer };
    submitting = true;
    verifiedSnapshot = null;
    staleInFlightNotice = null;
    feedbackError = null;
    try {
      const response = await fetch(event.currentTarget.action, {
        method: 'POST',
        body: new FormData(event.currentTarget),
        headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
        redirect: 'error',
        signal: controller.signal
      });
      if (!current()) return;
      const text = await response.text();
      if (!current()) return;
      if (response.redirected || response.headers.get('content-type')?.split(';')[0] !== 'application/json') {
        feedbackError = `服务端校验失败（HTTP ${response.status}），请重试。`;
        return;
      }
      const result = deserialize(text);
      if (!result || Object.keys(result).length !== 4) {
        feedbackError = '服务端校验失败，回执不符合契约，请重试。';
        return;
      }
      if (result.type === 'success' && result.status === 200 && response.status === 200 &&
          result.location === window.location.pathname) {
        const receipt = parseSvelteValidationActionData(result.data, viewer, ids, data.rules);
        if (receipt) {
          verifiedSnapshot = { ids, receipt };
          return;
        }
      }
      if (result.type === 'failure' && response.status === 422 && result.status === 422 &&
          result.location === window.location.pathname && result.data?.ok === false &&
          result.data.viewer === viewer && Array.isArray(result.data.ruleIds) &&
          result.data.ruleIds.every((id: unknown) => typeof id === 'string') &&
          sameSortedRuleIds(result.data.ruleIds, ids) && typeof result.data.error === 'string' &&
          result.data.error.trim() && Object.keys(result.data).length === 4) {
        feedbackError = `服务端校验未通过（HTTP 422）：${result.data.error}`;
        return;
      }
      feedbackError = '服务端校验失败，回执不符合契约，请重试。';
    } catch {
      if (current()) feedbackError = '服务端校验失败，连接中断或回执无效，请重试。';
    } finally {
      window.clearTimeout(timer);
      if (active?.controller === controller) {
        active = null;
        submitting = false;
      }
    }
  }
</script>

<svelte:head>
  <title>Svelte 5 + SvelteKit 3 规范样板 · 现代前端开发手册（凌霄版）</title>
</svelte:head>

<main class="page-container">
  <header class="page-header">
    <p class="eyebrow">Modern Frontend Guidelines · Svelte 5 Runes + SvelteKit 3 SSR 样板</p>
    <h1>前端规范目录与待复核清单（Svelte / SvelteKit）</h1>
    <p class="viewer-banner" data-testid="svelte-ssr-viewer">
      演示筛选视角（非真实鉴权）：<strong>{data.viewer}</strong> · 已由
      <code>+page.server.ts</code> 载入 <strong>{data.totalRules}</strong> 条正式规则
    </p>
  </header>

  {#if storageReady}
    <form
      class="filter-bar"
      onsubmit={(event) => {
        event.preventDefault();
      }}
    >
      <div class="field-group">
        <label for="sk-rule-search">按编号或关键字筛选</label>
        <input
          bind:this={searchInputEl}
          id="sk-rule-search"
          type="search"
          bind:value={query}
          placeholder="例如 FE-SVELTE-001、FE-SSR-004、Runes..."
        />
      </div>

      <div class="level-group" role="group" aria-label="按约束等级筛选">
        {#each levels as lv (lv)}
          <button
            type="button"
            class={level === lv ? 'pill active' : 'pill'}
            aria-pressed={level === lv}
            onclick={() => {
              level = lv;
            }}
          >
            {lv === 'ALL' ? '全部等级' : lv}
          </button>
        {/each}
        <button type="button" class="pill" onclick={() => resetFilters(false)}>重置筛选</button>
      </div>
    </form>

    <p class="status-line" role="status" aria-live="polite" data-testid="svelte-status">
      当前显示 {visibleRules.length} 条规则（共 {data.rules.length} 条），本地清单（仅保存于当前浏览器）已选 {bookmarkedIds.length} 条。
    </p>

  {:else}
    <p>勾选下方规则后提交校验。服务端不保存清单。</p>
  {/if}

  {#if storageNotice}
    <p class="save-feedback err" role="alert" data-testid="svelte-storage-notice">
      {storageNotice}
    </p>
  {/if}

  <form
    id="checklist"
    method="POST"
    action={storageReady ? '?/validate' : `?/validate&viewer=${encodeURIComponent(data.viewer)}`}
    onsubmit={validate}
    class="bookmark-form"
  >
    <input type="hidden" name="viewer" value={data.viewer} />
    {#each bookmarkedIds as bid (bid)}
      <input type="hidden" name="ruleId" value={bid} />
    {/each}
    <button
      bind:this={submitButton}
      type="submit"
      class="primary-btn"
      aria-busy={submitting}
      disabled={submitting || (storageReady && bookmarkedIds.length === 0)}
      data-testid="svelte-validate-btn"
    >
      {submitting
        ? '正在服务端校验...'
        : storageReady ? `服务端校验待复核清单（${bookmarkedIds.length}）` : '校验所选规则'}
    </button>

    {#if submitting}
      <button type="button" class="pill" onclick={cancelValidation}>取消校验</button>
    {/if}
    {#if storageReady}
      <button
        type="button"
        class="pill"
        disabled={!storageReady || bookmarkedIds.length === 0 || submitting}
        data-testid="svelte-clear-local-btn"
        onclick={clearLocalChecklist}
      >
        清空本地清单
      </button>

    {/if}

    {#if feedbackError}
      <span role="alert" class="save-feedback err" data-testid="svelte-save-feedback">
        {feedbackError}
      </span>
    {:else if staleInFlightNotice}
      <span role="status" class="save-feedback warn" data-testid="svelte-save-feedback">
        {staleInFlightNotice}
      </span>
    {:else if !submitting && isVerificationCurrent && verifiedSnapshot}
      <span role="status" class="save-feedback ok" data-testid="svelte-save-feedback">
        服务端校验通过（{verifiedSnapshot.receipt.viewer}）：共 {verifiedSnapshot.receipt.validatedCount} 条有效规则（强制 {verifiedSnapshot.receipt.levelCounts['强制']} / 推荐 {verifiedSnapshot.receipt.levelCounts['推荐']} / 参考 {verifiedSnapshot.receipt.levelCounts['参考']}）；收藏数据仅保存在当前浏览器。
      </span>
    {:else if !storageReady && form && form.viewer === data.viewer && 'validated' in form && form.validated}
      <span role="status" class="save-feedback ok" data-testid="svelte-save-feedback">
        服务端校验通过（{form.viewer}）：共 {form.validatedCount} 条有效规则。
      </span>
    {:else if !storageReady && form && form.viewer === data.viewer && 'error' in form && form.error}
      <span role="alert" class="save-feedback err" data-testid="svelte-save-feedback">
        {form.error}
      </span>
    {/if}
  </form>

  <div class="content-grid">
    <section class="list-pane" aria-label="规则列表">
      {#if visibleRules.length === 0}
        <div class="empty-box" role="status">
          <p>未找到匹配规则。</p>
          <button type="button" onclick={() => resetFilters(true)}>清空筛选并恢复列表</button>
        </div>
      {:else}
        <ul class="rule-list">
          {#each visibleRules as rule (rule.id)}
            <li class={selectedRule?.id === rule.id ? 'rule-row selected' : 'rule-row'}>
              {#if !storageReady}
                <label>
                  <input type="checkbox" form="checklist" name="ruleId" value={rule.id}
                    checked={form?.viewer === data.viewer && 'validatedRuleIds' in form && form.validatedRuleIds?.includes(rule.id)} />
                  {rule.id}【{rule.level}】{rule.titleZh}
                </label>
              {:else}
                <button
                  type="button"
                  class="rule-select-btn"
                  aria-current={selectedRule?.id === rule.id ? 'true' : undefined}
                  onclick={() => {
                    selectedId = rule.id;
                  }}
                >
                  <span class="rule-id">{rule.id}</span>
                  <span>【{rule.level}】{rule.titleZh}</span>
                </button>
                <button
                  type="button"
                  class={bookmarkedIds.includes(rule.id) ? 'bookmark-btn active' : 'bookmark-btn'}
                  aria-pressed={bookmarkedIds.includes(rule.id)}
                  onclick={() => toggleBookmark(rule.id)}
                >
                  {bookmarkedIds.includes(rule.id) ? '已收藏' : '收藏'}
                </button>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </section>

    <aside class="detail-pane" aria-label="规则速览详情">
      {#if selectedRule}
        <div>
          <h2 data-testid="svelte-selected-heading">
            {selectedRule.id}【{selectedRule.level}】{selectedRule.titleZh}
          </h2>
          <p class="en-title">{selectedRule.titleEn}</p>
          <p>
            所属章节：第 {selectedRule.chapter} 章 · 领域代码：<code>{selectedRule.domain}</code>
          </p>
        </div>
      {:else}
        <p>请选择一条规则查看速览。</p>
      {/if}
    </aside>
  </div>
</main>

<style>
  :global(*),
  :global(*::before),
  :global(*::after) {
    box-sizing: border-box;
  }

  :global(body) {
    margin: 0;
    font-family:
      system-ui,
      -apple-system,
      'Segoe UI',
      sans-serif;
    background: #f8fafc;
    color: #0f172a;
  }

  .page-container {
    max-width: 72rem;
    margin: 0 auto;
    padding: 1.25rem;
  }

  .page-header {
    margin-bottom: 1rem;
    border-bottom: 1px solid #cbd5e1;
    padding-bottom: 0.75rem;
  }

  .eyebrow {
    margin: 0 0 0.25rem;
    font-size: 0.85rem;
    color: #c2410c;
    font-weight: 600;
  }

  .filter-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    align-items: flex-end;
    margin-bottom: 0.5rem;
  }

  .field-group {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    flex: 1 1 16rem;
    min-width: 0;
  }

  .field-group input {
    padding: 0.5rem 0.65rem;
    border: 1px solid #94a3b8;
    border-radius: 0.375rem;
    font-size: 1rem;
  }

  .level-group,
  .bookmark-form {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
    margin-bottom: 0.75rem;
  }

  button {
    cursor: pointer;
    border: 1px solid #94a3b8;
    background: #ffffff;
    color: #0f172a;
    border-radius: 0.375rem;
    padding: 0.45rem 0.75rem;
  }

  button:focus-visible,
  input:focus-visible {
    outline: 2px solid #c2410c;
    outline-offset: 2px;
  }

  button.active,
  .primary-btn {
    background: #c2410c;
    color: #ffffff;
    border-color: #c2410c;
  }

  button:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  .save-feedback.ok {
    color: #166534;
    font-weight: 600;
  }

  .save-feedback.warn {
    color: #92400e;
    font-weight: 600;
  }

  .save-feedback.err {
    color: #991b1b;
    font-weight: 600;
  }

  .content-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    gap: 1rem;
  }

  .list-pane,
  .detail-pane {
    min-width: 0;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 0.5rem;
    padding: 0.75rem;
  }

  .rule-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    max-height: 28rem;
    overflow-y: auto;
  }

  .rule-row {
    display: flex;
    gap: 0.5rem;
    border: 1px solid #e2e8f0;
    border-radius: 0.375rem;
    padding: 0.35rem;
  }

  .rule-row.selected {
    border-color: #c2410c;
    background: #fff7ed;
  }

  .rule-select-btn {
    flex: 1 1 auto;
    min-width: 0;
    border: none;
    background: transparent;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .rule-id {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-weight: 700;
    margin-right: 0.35rem;
  }

  @media (max-width: 48rem) {
    .content-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
