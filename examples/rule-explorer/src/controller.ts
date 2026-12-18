import { isAbortError } from './loader.js';
import { filterRules } from './search.js';
import {
  RuleDataError,
  type ChapterFilter,
  type ExplorerErrorState,
  type ExplorerState,
  type LevelFilter,
  type RuleDataLoader,
  type RuleDetailDocument,
  type RuleIndexDocument
} from './types.js';

export type ExplorerStateListener = (state: ExplorerState) => void;

function toExplorerError(error: unknown, targetId?: string): ExplorerErrorState {
  if (error instanceof RuleDataError) {
    return {
      kind: error.kind,
      message: error.message,
      httpStatus: error.httpStatus,
      targetId: error.targetId ?? targetId
    };
  }
  if (isAbortError(error)) {
    return {
      kind: 'network',
      message: targetId ? `规则 ${targetId} 详情请求已被取消` : '规则索引请求已被取消',
      targetId
    };
  }
  const fallbackMessage =
    error instanceof Error && error.message.trim().length > 0
      ? error.message
      : '发生未知加载错误，请稍后重试';
  return {
    kind: 'network',
    message: fallbackMessage,
    targetId
  };
}

/**
 * Rule Explorer 生产状态控制器。
 * - 通过单调递增的请求代次（detailRequestToken / indexRequestToken）保障 FE-ASYNC-001：
 *   即使底层加载器不支持取消或取消过晚，迟到的成功、失败和结束事件也不会污染当前有效状态；
 * - 通过 AbortController 及时中止旧请求以节省资源；
 * - 严格隔离数据请求异常与订阅者/视图渲染异常，避免将渲染错误误归类为网络故障（R5）；
 * - 失败时保留查询词、等级筛选与当前选中的规则 ID，并提供显式重试入口（FE-UX-001）。
 */
export class RuleExplorerController {
  private readonly loader: RuleDataLoader;
  private readonly listeners = new Set<ExplorerStateListener>();
  private indexRequestToken = 0;
  private detailRequestToken = 0;
  private activeIndexController: AbortController | null = null;
  private activeDetailController: AbortController | null = null;

  private state: ExplorerState = {
    indexLoading: false,
    indexError: null,
    handbookVersion: null,
    rules: [],
    query: '',
    levelFilter: 'ALL',
    chapterFilter: 'ALL',
    filteredRules: [],
    selectedRuleId: null,
    detailLoading: false,
    detail: null,
    detailError: null
  };

  public constructor(loader: RuleDataLoader) {
    this.loader = loader;
  }

  public getState(): ExplorerState {
    return this.state;
  }

  public subscribe(listener: ExplorerStateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private updateState(patch: Partial<ExplorerState>): void {
    const nextQuery = patch.query !== undefined ? patch.query : this.state.query;
    const nextLevel = patch.levelFilter !== undefined ? patch.levelFilter : this.state.levelFilter;
    const nextChapter =
      patch.chapterFilter !== undefined ? patch.chapterFilter : this.state.chapterFilter;
    const nextRules = patch.rules !== undefined ? patch.rules : this.state.rules;
    const nextFiltered = filterRules(nextRules, nextQuery, nextLevel, nextChapter);

    this.state = {
      ...this.state,
      ...patch,
      filteredRules: nextFiltered
    };

    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  public async initialize(): Promise<void> {
    this.activeIndexController?.abort();
    const abortController = new AbortController();
    this.activeIndexController = abortController;
    const token = ++this.indexRequestToken;

    this.updateState({
      indexLoading: true,
      indexError: null
    });

    let indexDoc: RuleIndexDocument | null = null;
    let loadError: unknown = null;
    let failed = false;

    try {
      indexDoc = await this.loader.loadIndex(abortController.signal);
    } catch (error) {
      failed = true;
      loadError = error;
    }

    if (token !== this.indexRequestToken) {
      return;
    }
    this.activeIndexController = null;

    if (failed || indexDoc === null) {
      this.updateState({
        indexLoading: false,
        indexError: toExplorerError(loadError)
      });
      return;
    }

    // 视图订阅回调在请求 try/catch 之外执行，避免视图异常被误捕为网络错误
    this.updateState({
      indexLoading: false,
      handbookVersion: indexDoc.handbookVersion,
      rules: indexDoc.rules,
      indexError: null
    });
  }

  public setQuery(query: string): void {
    if (query === this.state.query) return;
    this.updateState({ query });
  }

  public setLevelFilter(levelFilter: LevelFilter): void {
    if (levelFilter === this.state.levelFilter) return;
    this.updateState({ levelFilter });
  }

  public setChapterFilter(chapterFilter: ChapterFilter): void {
    if (chapterFilter === this.state.chapterFilter) return;
    this.updateState({ chapterFilter });
  }

  /**
   * 原子更新组合筛选条件（用于 URL 查询参数初始化与浏览器历史回退/前进同步）。
   */
  public applyFilters(filters: {
    readonly query: string;
    readonly levelFilter: LevelFilter;
    readonly chapterFilter: ChapterFilter;
  }): void {
    if (
      filters.query === this.state.query &&
      filters.levelFilter === this.state.levelFilter &&
      filters.chapterFilter === this.state.chapterFilter
    ) {
      return;
    }
    this.updateState({
      query: filters.query,
      levelFilter: filters.levelFilter,
      chapterFilter: filters.chapterFilter
    });
  }

  /**
   * 清空全部检索与筛选条件，同时取消在途详情请求并推进代次，确保迟到响应不会回填页面。
   */
  public clearFilters(): void {
    this.detailRequestToken += 1;
    this.activeDetailController?.abort();
    this.activeDetailController = null;

    this.updateState({
      query: '',
      levelFilter: 'ALL',
      chapterFilter: 'ALL',
      selectedRuleId: null,
      detailLoading: false,
      detail: null,
      detailError: null
    });
  }

  /**
   * 仅取消当前详情选择并使在途请求失效，保留用户当前的搜索关键词与筛选条件。
   */
  public clearSelection(): void {
    this.detailRequestToken += 1;
    this.activeDetailController?.abort();
    this.activeDetailController = null;

    this.updateState({
      selectedRuleId: null,
      detailLoading: false,
      detail: null,
      detailError: null
    });
  }

  public async selectRule(ruleId: string): Promise<void> {
    this.activeDetailController?.abort();
    const abortController = new AbortController();
    this.activeDetailController = abortController;
    const token = ++this.detailRequestToken;

    // 切换规则时清除旧错误并进入加载态，但保留搜索词、筛选等级与列表上下文
    this.updateState({
      selectedRuleId: ruleId,
      detailLoading: true,
      detailError: null
    });

    let detail: RuleDetailDocument | null = null;
    let loadError: unknown = null;
    let failed = false;

    try {
      detail = await this.loader.loadRuleDetail(ruleId, abortController.signal);
    } catch (error) {
      failed = true;
      loadError = error;
    }

    if (token !== this.detailRequestToken) {
      return;
    }
    this.activeDetailController = null;

    if (failed || detail === null) {
      this.updateState({
        detailLoading: false,
        detail: null,
        detailError: toExplorerError(loadError, ruleId)
      });
      return;
    }

    this.updateState({
      detailLoading: false,
      detail,
      detailError: null
    });
  }

  public async retrySelectedRule(): Promise<void> {
    if (this.state.selectedRuleId === null) return;
    await this.selectRule(this.state.selectedRuleId);
  }

  public async retryIndex(): Promise<void> {
    await this.initialize();
  }
}
