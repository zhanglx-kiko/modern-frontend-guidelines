'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  filterRuleSummaries,
  parseChecklistValidationResponse,
  sameSortedRuleIds,
  sanitizeStoredRuleIds,
  toggleBookmarkId,
  type ChecklistValidationReceipt,
  type LevelFilter,
  type RuleSummaryItem
} from '../lib/filter';

interface RuleChecklistClientProps {
  readonly initialRules: readonly RuleSummaryItem[];
  readonly initialQuery: string;
  readonly initialLevel: LevelFilter;
  readonly viewerLabel: string;
}

const LEVELS: readonly LevelFilter[] = ['ALL', '强制', '推荐', '参考'];
const VALIDATION_TIMEOUT_MS = 10_000;

function getStorageKey(viewerLabel: string): string {
  return `lingxiao:react-next:checklist:${viewerLabel}`;
}

function createRequestId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `rn-${globalThis.crypto.randomUUID()}`;
  }
  return `rn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * 叶子客户端交互组件（FE-SSR-002 / FE-REACT-001..003 / FE-HTML-001 / FE-API-001 / FE-API-002）：
 * - 明确拆分“当前浏览器 localStorage 本地持久化收藏”与“无状态服务端清单校验”；
 * - 清单选择与已校验快照严格分离，清单变动后旧校验成功状态立即失效；
 * - 首个 await 前建立同步防重入锁（inFlightRef），并覆盖请求与响应体读取的显式超时边界。
 */
export function RuleChecklistClient({
  initialRules,
  initialQuery,
  initialLevel,
  viewerLabel
}: RuleChecklistClientProps) {
  const searchInputId = useId();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const inFlightRef = useRef(false);
  const submitSeqRef = useRef(0);
  const activeAbortRef = useRef<AbortController | null>(null);
  const latestBookmarksRef = useRef<readonly string[]>([]);

  const [query, setQuery] = useState(initialQuery);
  const [level, setLevel] = useState<LevelFilter>(initialLevel);
  const [bookmarkedIds, setBookmarkedIds] = useState<readonly string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(initialRules[0]?.id ?? null);
  const [verifiedSnapshot, setVerifiedSnapshot] = useState<{
    readonly ids: readonly string[];
    readonly receipt: ChecklistValidationReceipt;
  } | null>(null);
  const [submitState, setSubmitState] = useState<
    | { readonly kind: 'idle' }
    | { readonly kind: 'submitting' }
    | { readonly kind: 'stale-inflight'; readonly message: string }
    | { readonly kind: 'error'; readonly message: string }
  >({ kind: 'idle' });

  // 合规：派生数据直接纯计算，杜绝冗余 effect 与二次渲染（FE-CMP-001 / FE-REACT-003）
  const visibleRules = filterRuleSummaries(initialRules, query, level);
  const selectedRule = visibleRules.find((r) => r.id === selectedId) ?? visibleRules[0] ?? null;
  const isVerificationCurrent =
    verifiedSnapshot !== null &&
    verifiedSnapshot.receipt.viewer === viewerLabel &&
    sameSortedRuleIds(verifiedSnapshot.ids, bookmarkedIds);

  // 客户端挂载后从当前浏览器 localStorage 恢复该演示身份的本地清单（避免 SSR/水合首帧不一致）
  useEffect(() => {
    const allowedIds = new Set(initialRules.map((rule) => rule.id));
    try {
      const raw = window.localStorage.getItem(getStorageKey(viewerLabel));
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        const restored = sanitizeStoredRuleIds(parsed, allowedIds);
        latestBookmarksRef.current = restored;
        setBookmarkedIds(restored);
      } else {
        latestBookmarksRef.current = [];
        setBookmarkedIds([]);
      }
      setStorageNotice(null);
    } catch {
      setStorageNotice(
        '当前浏览器 localStorage 不可用或数据损坏，本地清单仅保存在本次页面内存中。'
      );
    } finally {
      setStorageReady(true);
    }
  }, [initialRules, viewerLabel]);

  // 卸载时中止在途校验请求
  useEffect(() => {
    return () => {
      submitSeqRef.current += 1;
      activeAbortRef.current?.abort();
      activeAbortRef.current = null;
    };
  }, []);

  // 合规：仅对外部全局键盘事件挂载 useEffect，并始终返回清理函数（FE-REACT-003 / FE-PERF-003）
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === '/' && document.activeElement !== searchInputRef.current) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  function updateBookmarks(nextIds: readonly string[]): void {
    latestBookmarksRef.current = nextIds;
    setBookmarkedIds(nextIds);
    setVerifiedSnapshot(null);
    if (activeAbortRef.current) {
      submitSeqRef.current += 1;
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
      inFlightRef.current = false;
      setSubmitState({
        kind: 'stale-inflight',
        message: '清单已变动，旧校验结果已忽略，请重新校验。'
      });
    } else if (verifiedSnapshot) {
      setSubmitState({
        kind: 'stale-inflight',
        message: '清单已变更，上次服务端校验结果已过期，请重新校验。'
      });
    } else if (submitState.kind === 'error' || submitState.kind === 'stale-inflight') {
      setSubmitState({ kind: 'idle' });
    }
    try {
      const key = getStorageKey(viewerLabel);
      if (nextIds.length === 0) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, JSON.stringify(nextIds));
      }
      setStorageNotice(null);
    } catch {
      setStorageNotice('写入浏览器 localStorage 失败，本次收藏更改仅在当前页面内存中有效。');
    }
  }

  function handleClearLocalChecklist(): void {
    updateBookmarks([]);
    setSubmitState({ kind: 'idle' });
  }

  function handleResetFilters(fromEmptyBox: boolean): void {
    const activeEl = document.activeElement;
    const focusWasInEmpty =
      fromEmptyBox && activeEl instanceof HTMLElement && activeEl.closest('.empty-box') !== null;
    setQuery('');
    setLevel('ALL');
    if (focusWasInEmpty || !fromEmptyBox) {
      searchInputRef.current?.focus();
    }
  }

  async function handleValidateChecklist(): Promise<void> {
    // 合规（FE-API-002）：首个 await 之前同步加锁，拦截快速双击、连按 Enter/Space 与程序化重入
    const snapshotIds = [...latestBookmarksRef.current];
    if (inFlightRef.current || snapshotIds.length === 0) {
      return;
    }

    inFlightRef.current = true;
    const seq = ++submitSeqRef.current;
    const controller = new AbortController();
    activeAbortRef.current = controller;
    let timedOut = false;
    const timerId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, VALIDATION_TIMEOUT_MS);

    setVerifiedSnapshot(null);
    setSubmitState({ kind: 'submitting' });

    try {
      const response = await fetch('/api/bookmarks', {
        method: 'POST',
        redirect: 'error',
        signal: controller.signal,
        headers: {
          'content-type': 'application/json',
          'x-request-id': createRequestId()
        },
        body: JSON.stringify({
          viewer: viewerLabel,
          ruleIds: snapshotIds
        })
      });

      const rawText = await response.text();
      if (seq !== submitSeqRef.current) return;

      if (!response.ok) {
        let serverError = `服务端校验未通过（HTTP ${response.status}）`;
        try {
          const errJson: unknown = JSON.parse(rawText);
          if (
            typeof errJson === 'object' &&
            errJson !== null &&
            'error' in errJson &&
            typeof errJson.error === 'string' &&
            errJson.error.trim().length > 0
          ) {
            serverError = `${serverError}：${errJson.error}`;
          }
        } catch {
          // 保留 HTTP 状态错误摘要
        }
        setSubmitState({ kind: 'error', message: serverError });
        return;
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(rawText) as unknown;
      } catch {
        setSubmitState({ kind: 'error', message: '服务端校验响应不是合法 JSON 格式' });
        return;
      }

      const receipt = parseChecklistValidationResponse(parsedJson, viewerLabel, snapshotIds);
      if (!receipt) {
        setSubmitState({ kind: 'error', message: '服务端校验返回结构不符合契约，已拒绝展示' });
        return;
      }

      // 若请求在途期间用户已修改清单，绝不用过期校验结果冒充当前清单状态
      if (!sameSortedRuleIds(latestBookmarksRef.current, snapshotIds)) {
        setSubmitState({
          kind: 'stale-inflight',
          message: `校验请求在途期间清单已变动（当前 ${latestBookmarksRef.current.length} 条），旧校验结果已忽略，请重新校验`
        });
        return;
      }

      setVerifiedSnapshot({ ids: snapshotIds, receipt });
      setSubmitState({ kind: 'idle' });
    } catch {
      if (seq !== submitSeqRef.current) return;
      if (timedOut) {
        setSubmitState({ kind: 'error', message: '服务端校验超时，请确认网络后重试' });
      } else if (!controller.signal.aborted) {
        setSubmitState({ kind: 'error', message: '网络异常，无法连接服务端清单校验接口' });
      }
    } finally {
      window.clearTimeout(timerId);
      if (activeAbortRef.current === controller) {
        activeAbortRef.current = null;
        inFlightRef.current = false;
        setSubmitState((prev) => (prev.kind === 'submitting' ? { kind: 'idle' } : prev));
      }
    }
  }

  return (
    <section className="explorer-shell" aria-label="React Next 规范筛选与待复核清单">
      <form
        className="filter-bar"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <div className="field-group">
          <label htmlFor={searchInputId}>按编号或关键字筛选</label>
          <input
            ref={searchInputRef}
            id={searchInputId}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
            placeholder="例如 FE-REACT-002、水合、Hook..."
          />
        </div>

        <div className="level-group" role="group" aria-label="按约束等级筛选">
          {LEVELS.map((lv) => (
            <button
              key={lv}
              type="button"
              className={level === lv ? 'pill active' : 'pill'}
              aria-pressed={level === lv}
              onClick={() => {
                setLevel(lv);
              }}
            >
              {lv === 'ALL' ? '全部等级' : lv}
            </button>
          ))}
          <button
            type="button"
            className="pill reset"
            onClick={() => {
              handleResetFilters(false);
            }}
          >
            重置筛选
          </button>
        </div>
      </form>

      <p className="status-line" role="status" aria-live="polite" data-testid="react-status">
        当前显示 {visibleRules.length} 条规则（共 {initialRules.length}{' '}
        条），本地清单（仅保存于当前浏览器）已选 {bookmarkedIds.length} 条。
      </p>

      {storageNotice && (
        <p className="save-feedback err" role="alert" data-testid="storage-notice">
          {storageNotice}
        </p>
      )}

      <div className="bookmark-toolbar">
        <button
          type="button"
          className="primary-btn"
          aria-busy={submitState.kind === 'submitting'}
          disabled={submitState.kind === 'submitting' || bookmarkedIds.length === 0}
          onClick={() => {
            void handleValidateChecklist().catch(() => {
              setSubmitState({ kind: 'error', message: '服务端清单校验流程异常中断' });
            });
          }}
        >
          {submitState.kind === 'submitting'
            ? '正在服务端校验...'
            : `服务端校验待复核清单（${bookmarkedIds.length}）`}
        </button>

        <button
          type="button"
          className="pill"
          disabled={
            !storageReady || bookmarkedIds.length === 0 || submitState.kind === 'submitting'
          }
          data-testid="clear-local-checklist-btn"
          onClick={handleClearLocalChecklist}
        >
          清空本地清单
        </button>

        {submitState.kind === 'error' && (
          <span role="alert" className="save-feedback err" data-testid="save-feedback">
            {submitState.message}
          </span>
        )}
        {submitState.kind === 'stale-inflight' && (
          <span role="status" className="save-feedback warn" data-testid="save-feedback">
            {submitState.message}
          </span>
        )}
        {submitState.kind === 'idle' && isVerificationCurrent && verifiedSnapshot && (
          <span role="status" className="save-feedback ok" data-testid="save-feedback">
            服务端校验通过（{verifiedSnapshot.receipt.viewer}）：共{' '}
            {verifiedSnapshot.receipt.validatedCount} 条有效规则（强制{' '}
            {verifiedSnapshot.receipt.levelCounts['强制']} / 推荐{' '}
            {verifiedSnapshot.receipt.levelCounts['推荐']} / 参考{' '}
            {verifiedSnapshot.receipt.levelCounts['参考']}）；收藏数据仅保存在当前浏览器。
          </span>
        )}
      </div>

      <div className="content-grid">
        <div className="rule-list-pane">
          {visibleRules.length === 0 ? (
            <div className="empty-box" role="status">
              <p>未找到匹配规则。</p>
              <button
                type="button"
                onClick={() => {
                  handleResetFilters(true);
                }}
              >
                清空筛选并恢复列表
              </button>
            </div>
          ) : (
            <ul className="rule-list">
              {visibleRules.map((rule) => {
                const isBookmarked = bookmarkedIds.includes(rule.id);
                const isSelected = selectedRule?.id === rule.id;
                return (
                  <li key={rule.id} className={isSelected ? 'rule-row selected' : 'rule-row'}>
                    <button
                      type="button"
                      className="rule-select-btn"
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={() => {
                        setSelectedId(rule.id);
                      }}
                    >
                      <span className="rule-id">{rule.id}</span>
                      <span className="rule-level">【{rule.level}】</span>
                      <span className="rule-title">{rule.titleZh}</span>
                    </button>
                    <button
                      type="button"
                      className={isBookmarked ? 'bookmark-btn active' : 'bookmark-btn'}
                      aria-pressed={isBookmarked}
                      onClick={() => {
                        updateBookmarks(toggleBookmarkId(bookmarkedIds, rule.id));
                      }}
                    >
                      {isBookmarked ? '已收藏' : '收藏'}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <aside className="detail-pane" aria-label="规则速览详情">
          {selectedRule ? (
            <div>
              <h2 data-testid="selected-rule-heading">
                {selectedRule.id}【{selectedRule.level}】{selectedRule.titleZh}
              </h2>
              <p className="en-title">{selectedRule.titleEn}</p>
              <p>
                所属章节：第 {selectedRule.chapter} 章 · 领域代码：
                <code>{selectedRule.domain}</code>
              </p>
            </div>
          ) : (
            <p>请从左侧列表选择一条规则查看速览。</p>
          )}
        </aside>
      </div>
    </section>
  );
}
