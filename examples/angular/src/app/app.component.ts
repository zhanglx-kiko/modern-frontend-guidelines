import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { RuleFilterBarComponent } from './rule-filter-bar.component';
import {
  filterAngularRules,
  parseAngularRulesPayload,
  type AngularLevelFilter,
  type AngularRuleItem
} from './rule-filter';

const RULES_FETCH_TIMEOUT_MS = 15_000;

/**
 * Angular 22 Standalone 根组件（FE-ANG-001 / FE-ANG-002 / FE-API-001 / FE-API-002 / FE-UX-001）：
 * - Signals 管理权威状态，纯 computed() 实时派生可见列表、状态提示与选中详情；
 * - 使用 DestroyRef + takeUntilDestroyed() 自动释放 RxJS 订阅、在途 AbortController 与待执行焦点帧；
 * - 显式处理加载中、超时/失败可重试恢复、空态与键盘焦点恢复。
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RuleFilterBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="page-container">
      <header class="page-header">
        <p class="eyebrow">Modern Frontend Guidelines · Angular 22 Signals Standalone 样板</p>
        <h1>前端规范目录与待复核清单（Angular 22）</h1>
      </header>

      @if (loadState() === 'loading') {
        <p role="status" data-testid="ng-loading">正在加载规范索引...</p>
      } @else if (loadState() === 'error') {
        <section class="error-box" role="alert" data-testid="ng-error">
          <p>{{ errorMessage() }}</p>
          <button type="button" (click)="reloadRules()">重试加载</button>
        </section>
      } @else {
        <app-rule-filter-bar
          [query]="query()"
          [level]="level()"
          [totalCount]="rules().length"
          [visibleCount]="visibleRules().length"
          (queryChange)="onQueryChanged($event)"
          (levelChange)="level.set($event)"
          (resetFilters)="onResetFilters(false)"
        />

        <p class="notice-line" role="status" data-testid="ng-stream-notice">
          {{ streamNotice() }} · 已收藏（本页内存）{{ bookmarkedIds().length }} 条
        </p>

        <div class="content-grid">
          <section class="list-pane" aria-label="规则列表">
            @if (visibleRules().length === 0) {
              <div class="empty-box" role="status">
                <p>未找到匹配规则。</p>
                <button type="button" (click)="onResetFilters(true)">清空筛选并恢复列表</button>
              </div>
            } @else {
              <ul class="rule-list">
                @for (rule of visibleRules(); track rule.id) {
                  <li class="rule-row" [class.selected]="selectedRule()?.id === rule.id">
                    <button
                      type="button"
                      class="rule-select-btn"
                      [attr.aria-current]="selectedRule()?.id === rule.id ? 'true' : null"
                      (click)="selectedId.set(rule.id)"
                    >
                      <span class="rule-id">{{ rule.id }}</span>
                      <span>【{{ rule.level }}】{{ rule.titleZh }}</span>
                    </button>
                    <button
                      type="button"
                      class="bookmark-btn"
                      [attr.aria-pressed]="bookmarkedSet().has(rule.id)"
                      (click)="toggleBookmark(rule.id)"
                    >
                      {{ bookmarkedSet().has(rule.id) ? '已收藏' : '收藏' }}
                    </button>
                  </li>
                }
              </ul>
            }
          </section>

          <aside class="detail-pane" aria-label="规则速览详情">
            @if (selectedRule(); as current) {
              <div>
                <h2 data-testid="ng-selected-heading">
                  {{ current.id }}【{{ current.level }}】{{ current.titleZh }}
                </h2>
                <p class="en-title">{{ current.titleEn }}</p>
                <p>
                  所属章节：第 {{ current.chapter }} 章 · 领域代码：<code>{{
                    current.domain
                  }}</code>
                </p>
              </div>
            } @else {
              <p>请从左侧列表选择一条规则。</p>
            }
          </aside>
        </div>
      }
    </main>
  `
})
export class AppComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly filterBar = viewChild(RuleFilterBarComponent);
  private readonly queryStream$ = new Subject<string>();
  private activeAbortController: AbortController | null = null;
  private pendingFocusFrame: number | null = null;
  private requestSeq = 0;

  readonly loadState = signal<'loading' | 'ready' | 'error'>('loading');
  readonly errorMessage = signal('');
  readonly rules = signal<readonly AngularRuleItem[]>([]);
  readonly query = signal('');
  readonly debouncedQuery = signal('');
  readonly level = signal<AngularLevelFilter>('ALL');
  readonly selectedId = signal<string | null>(null);
  readonly bookmarkedIds = signal<readonly string[]>([]);

  // 合规：纯 computed() 实时派生列表与状态文案，杜绝筛选等级变化后出现过期计数（FE-ANG-001）
  readonly visibleRules = computed(() =>
    filterAngularRules(this.rules(), this.query(), this.level())
  );

  readonly streamNotice = computed(() => {
    const count = this.visibleRules().length;
    const trimmedQuery = this.query().trim();
    const currentLevel = this.level();
    const levelSuffix = currentLevel === 'ALL' ? '' : `（等级：${currentLevel}）`;

    if (!trimmedQuery) {
      if (currentLevel === 'ALL') {
        return `全部规则已就绪（当前匹配 ${count} 条规则）`;
      }
      return `当前按等级“${currentLevel}”筛选出 ${count} 条规则`;
    }

    if (this.debouncedQuery() !== trimmedQuery) {
      return `正在按关键字“${trimmedQuery}”${levelSuffix}更新检索提示（当前匹配 ${count} 条规则）`;
    }

    return `已按关键字“${this.debouncedQuery()}”${levelSuffix}筛选出 ${count} 条规则`;
  });

  readonly bookmarkedSet = computed(() => new Set(this.bookmarkedIds()));

  readonly selectedRule = computed(() => {
    const list = this.visibleRules();
    if (list.length === 0) return null;
    const target = this.selectedId();
    return list.find((r) => r.id === target) ?? list[0] ?? null;
  });

  constructor() {
    // 合规：通过 takeUntilDestroyed() 自动解绑订阅，仅同步去抖关键词（FE-ANG-002）
    this.queryStream$
      .pipe(debounceTime(60), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((term) => {
        this.debouncedQuery.set(term.trim());
      });

    // 合规：组件销毁时主动取消在途请求与待执行动画帧（FE-ANG-002 / FE-PERF-003）
    this.destroyRef.onDestroy(() => {
      this.activeAbortController?.abort();
      this.activeAbortController = null;
      if (this.pendingFocusFrame !== null) {
        cancelAnimationFrame(this.pendingFocusFrame);
        this.pendingFocusFrame = null;
      }
    });
  }

  ngOnInit(): void {
    void this.fetchRules().catch(() => {
      this.loadState.set('error');
      this.errorMessage.set('加载规范索引时发生未预期异常');
    });
  }

  reloadRules(): void {
    void this.fetchRules().catch(() => {
      this.loadState.set('error');
      this.errorMessage.set('重试加载规范索引失败');
    });
  }

  private async fetchRules(): Promise<void> {
    this.activeAbortController?.abort();
    const controller = new AbortController();
    this.activeAbortController = controller;
    const seq = ++this.requestSeq;
    let timedOut = false;
    const timeoutId = globalThis.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, RULES_FETCH_TIMEOUT_MS);

    this.loadState.set('loading');
    this.errorMessage.set('');

    try {
      const response = await fetch('./rules-index.json', { signal: controller.signal });
      if (!response.ok) {
        if (seq === this.requestSeq) {
          this.loadState.set('error');
          this.errorMessage.set(`规范索引加载失败（HTTP ${response.status}）`);
        }
        return;
      }
      const raw: unknown = await response.json();
      const parsed = parseAngularRulesPayload(raw);
      if (seq === this.requestSeq) {
        this.rules.set(parsed);
        this.loadState.set('ready');
      }
    } catch (error) {
      if (seq !== this.requestSeq) {
        return;
      }
      if (timedOut) {
        this.loadState.set('error');
        this.errorMessage.set('规范索引加载超时，请点击重试');
        return;
      }
      if (controller.signal.aborted) {
        return;
      }
      this.loadState.set('error');
      this.errorMessage.set(error instanceof Error ? error.message : '网络异常，无法加载规范索引');
    } finally {
      globalThis.clearTimeout(timeoutId);
      if (this.activeAbortController === controller) {
        this.activeAbortController = null;
      }
    }
  }

  onQueryChanged(nextQuery: string): void {
    this.query.set(nextQuery);
    if (!nextQuery.trim()) {
      this.debouncedQuery.set('');
    }
    this.queryStream$.next(nextQuery);
  }

  onResetFilters(fromEmptyBox = false): void {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const focusWasInEmptyBox =
      fromEmptyBox && activeEl instanceof HTMLElement && activeEl.closest('.empty-box') !== null;

    this.query.set('');
    this.debouncedQuery.set('');
    this.level.set('ALL');
    this.queryStream$.next('');

    if (focusWasInEmptyBox) {
      if (this.pendingFocusFrame !== null) {
        cancelAnimationFrame(this.pendingFocusFrame);
      }
      this.pendingFocusFrame = requestAnimationFrame(() => {
        this.pendingFocusFrame = null;
        const currentActive = document.activeElement;
        if (
          currentActive === null ||
          currentActive === document.body ||
          !currentActive.isConnected
        ) {
          this.filterBar()?.focusSearchInput();
        }
      });
    }
  }

  toggleBookmark(ruleId: string): void {
    const current = this.bookmarkedIds();
    this.bookmarkedIds.set(
      current.includes(ruleId) ? current.filter((id) => id !== ruleId) : [...current, ruleId]
    );
  }
}
