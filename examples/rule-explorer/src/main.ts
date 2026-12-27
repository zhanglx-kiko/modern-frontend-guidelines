import { RuleExplorerController } from './controller.js';
import { createHttpRuleDataLoader } from './loader.js';
import type {
  ChapterFilter,
  ExplorerState,
  LevelFilter,
  RuleIndexItem,
  RuleLevel
} from './types.js';
import { mountRuleExplorerView } from './view.js';

const VALID_LEVELS: ReadonlySet<string> = new Set<RuleLevel>(['强制', '推荐', '参考']);

interface ParsedLocationQuery {
  readonly query: string;
  readonly levelFilter: LevelFilter;
  readonly chapterFilter: ChapterFilter;
  readonly matchedRuleId: string | null;
  readonly invalidRuleParam: string | null;
}

interface SyncedUrlState {
  readonly query: string;
  readonly levelFilter: LevelFilter;
  readonly chapterFilter: ChapterFilter;
  readonly selectedRuleId: string | null;
}

function parseLocationQuery(search: string, rules: readonly RuleIndexItem[]): ParsedLocationQuery {
  const params = new URLSearchParams(search);
  const query = params.get('q') ?? '';

  const rawLevel = params.get('level');
  const levelFilter: LevelFilter =
    rawLevel !== null && VALID_LEVELS.has(rawLevel) ? (rawLevel as RuleLevel) : 'ALL';

  const availableChapters = new Set(rules.map((rule) => rule.chapter));
  const rawChapter = params.get('chapter')?.trim() ?? '';
  const chapterFilter: ChapterFilter =
    rawChapter.length > 0 && availableChapters.has(rawChapter) ? rawChapter : 'ALL';

  const rawRule = params.get('rule')?.trim() ?? '';
  if (rawRule.length === 0) {
    return {
      query,
      levelFilter,
      chapterFilter,
      matchedRuleId: null,
      invalidRuleParam: null
    };
  }

  const matched =
    rules.find((rule) => rule.id === rawRule) ??
    rules.find((rule) => rule.id.toUpperCase() === rawRule.toUpperCase());
  if (matched) {
    return {
      query,
      levelFilter,
      chapterFilter,
      matchedRuleId: matched.id,
      invalidRuleParam: null
    };
  }

  return {
    query,
    levelFilter,
    chapterFilter,
    matchedRuleId: null,
    invalidRuleParam: rawRule
  };
}

function buildRelativeExplorerUrl(state: SyncedUrlState): string {
  const url = new URL(window.location.href);
  const params = new URLSearchParams();
  const trimmedQuery = state.query.trim();
  if (trimmedQuery.length > 0) {
    params.set('q', trimmedQuery);
  }
  if (state.levelFilter !== 'ALL') {
    params.set('level', state.levelFilter);
  }
  if (state.chapterFilter !== 'ALL') {
    params.set('chapter', state.chapterFilter);
  }
  if (state.selectedRuleId !== null) {
    params.set('rule', state.selectedRuleId);
  }
  const search = params.toString();
  url.search = search.length > 0 ? `?${search}` : '';
  return `${url.pathname}${url.search}${url.hash}`;
}

function safeUpdateHistory(mode: 'push' | 'replace', relativeUrl: string): void {
  const currentRelative = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (relativeUrl === currentRelative) {
    return;
  }
  try {
    if (mode === 'push') {
      window.history.pushState(null, '', relativeUrl);
    } else {
      window.history.replaceState(null, '', relativeUrl);
    }
  } catch {
    // History API 在受限上下文不可用时静默降级，不中断核心检索流程
  }
}

const loader = createHttpRuleDataLoader();
const controller = new RuleExplorerController(loader);
const view = mountRuleExplorerView(controller);

let initialUrlApplied = window.location.search.length === 0;
let suppressHistorySync = false;
let prevSynced: SyncedUrlState = {
  query: '',
  levelFilter: 'ALL',
  chapterFilter: 'ALL',
  selectedRuleId: null
};

async function applyLocationToController(): Promise<void> {
  const currentState = controller.getState();
  if (currentState.rules.length === 0) {
    return;
  }

  const parsed = parseLocationQuery(window.location.search, currentState.rules);
  let detailPromise: Promise<void> | null = null;

  suppressHistorySync = true;
  try {
    controller.applyFilters({
      query: parsed.query,
      levelFilter: parsed.levelFilter,
      chapterFilter: parsed.chapterFilter
    });

    if (parsed.matchedRuleId !== null) {
      view.setDetailStatusNotice(null);
      if (controller.getState().selectedRuleId !== parsed.matchedRuleId) {
        detailPromise = controller.selectRule(parsed.matchedRuleId);
      }
    } else {
      if (controller.getState().selectedRuleId !== null) {
        controller.clearSelection();
      }
      view.setDetailStatusNotice(
        parsed.invalidRuleParam !== null
          ? `URL 指定的规则 ${parsed.invalidRuleParam} 不存在或未收录，请从列表选择。`
          : null
      );
    }

    const latest = controller.getState();
    prevSynced = {
      query: latest.query,
      levelFilter: latest.levelFilter,
      chapterFilter: latest.chapterFilter,
      selectedRuleId: latest.selectedRuleId
    };
  } finally {
    suppressHistorySync = false;
  }

  if (detailPromise !== null) {
    await detailPromise;
  }
}

controller.subscribe((state: ExplorerState) => {
  if (!initialUrlApplied) {
    if (!state.indexLoading && state.rules.length > 0) {
      initialUrlApplied = true;
      queueMicrotask(() => {
        applyLocationToController().catch((error: unknown) => {
          view.reportUnexpectedError(error, 'url-init');
        });
      });
    }
    return;
  }

  if (suppressHistorySync) {
    return;
  }

  const selectionChanged = state.selectedRuleId !== prevSynced.selectedRuleId;
  const filtersChanged =
    state.query !== prevSynced.query ||
    state.levelFilter !== prevSynced.levelFilter ||
    state.chapterFilter !== prevSynced.chapterFilter;

  if (!selectionChanged && !filtersChanged) {
    return;
  }

  const nextSynced: SyncedUrlState = {
    query: state.query,
    levelFilter: state.levelFilter,
    chapterFilter: state.chapterFilter,
    selectedRuleId: state.selectedRuleId
  };
  prevSynced = nextSynced;

  const targetUrl = buildRelativeExplorerUrl(nextSynced);
  safeUpdateHistory(selectionChanged ? 'push' : 'replace', targetUrl);
});

// 整页生命周期的单例监听也用命名函数，留得下解绑的把手（FE-PERF-003）
function handlePopState(): void {
  if (controller.getState().rules.length === 0) {
    return;
  }
  applyLocationToController().catch((error: unknown) => {
    view.reportUnexpectedError(error, 'popstate');
  });
}
window.addEventListener('popstate', handlePopState);

// 启动加载显式挂载未预期拒绝处理与视图恢复入口，不保留空 catch（FE-TS-001 / R5）
controller.initialize().catch((error: unknown) => {
  view.reportUnexpectedError(error, 'initialize');
});
