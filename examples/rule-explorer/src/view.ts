import type { RuleExplorerController } from './controller.js';
import { parseSafeMarkdownBlocks } from './markdown.js';
import type {
  ExplorerErrorState,
  ExplorerState,
  LevelFilter,
  RuleDetailDocument,
  RuleIndexItem,
  RuleLevel,
  VerificationCoverage,
  VerificationMethod
} from './types.js';

const COVERAGE_LABELS: Readonly<Record<VerificationCoverage, string>> = {
  'full-for-scoped-condition': '限定条件完整自动覆盖',
  partial: '部分自动覆盖（需辅以测试或人工评审）',
  'manual-only': '仅人工评审'
};

const METHOD_LABELS: Readonly<Record<VerificationMethod, string>> = {
  static: '静态检查',
  type: '类型检查',
  unit: '单元测试',
  browser: '浏览器测试',
  manual: '人工评审'
};

export interface MountRuleExplorerViewOptions {
  readonly onUnexpectedError?: (error: unknown, context: string) => void;
  readonly commitDetailFragment?: (container: HTMLElement, fragment: DocumentFragment) => void;
}

export interface MountedRuleExplorerView {
  readonly unmount: () => void;
  readonly reportUnexpectedError: (error: unknown, context: string) => void;
  readonly setDetailStatusNotice: (message: string | null) => void;
}

type PendingFocusIntent =
  | { readonly kind: 'index-retry'; readonly anchor: HTMLElement }
  | { readonly kind: 'detail-retry'; readonly ruleId: string; readonly anchor: HTMLElement }
  | { readonly kind: 'related-rule'; readonly ruleId: string; readonly anchor: HTMLElement };

type DetailStatusNotice =
  | { readonly scope: 'empty'; readonly message: string }
  | { readonly scope: 'rule'; readonly ruleId: string; readonly message: string };

interface ChapterOptionGroup {
  readonly chapter: string;
  readonly titleZh: string;
  readonly count: number;
}

interface DetailFragmentCallbacks {
  readonly onSelectRelatedRule: (relId: string) => void;
  readonly onCopyRuleId: (ruleId: string) => void;
  readonly onCopyRuleLink: (ruleId: string) => void;
}

function buildChapterGroups(rules: readonly RuleIndexItem[]): ChapterOptionGroup[] {
  const map = new Map<string, { titleZh: string; count: number }>();
  for (const rule of rules) {
    const existing = map.get(rule.chapter);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(rule.chapter, { titleZh: rule.chapterTitleZh, count: 1 });
    }
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([chapter, info]) => ({
      chapter,
      titleZh: info.titleZh,
      count: info.count
    }));
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.writeText !== 'function'
  ) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function buildCanonicalRuleShareUrl(ruleId: string): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('rule', ruleId);
  return url.toString();
}

function requireElement<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) {
    throw new Error(`Required DOM element not found: ${selector}`);
  }
  return el;
}

function createEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  textContent?: string
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (textContent !== undefined) el.textContent = textContent;
  return el;
}

function getLevelClass(level: RuleLevel): string {
  if (level === '强制') return 'level-badge level-mandatory';
  if (level === '推荐') return 'level-badge level-recommended';
  return 'level-badge level-reference';
}

function appendMarkdownSection(parent: HTMLElement, title: string, content: string): void {
  const section = createEl('section', 'detail-section');
  section.append(createEl('h4', 'detail-section-title', title));

  for (const block of parseSafeMarkdownBlocks(content)) {
    if (block.kind === 'paragraph' && block.text) {
      section.append(createEl('p', 'detail-paragraph', block.text));
    } else if (block.kind === 'heading' && block.text) {
      const headingTag = block.level <= 3 ? 'h5' : 'h6';
      section.append(createEl(headingTag, 'detail-subheading', block.text));
    } else if (block.kind === 'blockquote' && block.text) {
      section.append(createEl('blockquote', 'detail-blockquote', block.text));
    } else if (block.kind === 'list' && block.items.length > 0) {
      const listEl = createEl(block.ordered ? 'ol' : 'ul', 'detail-list');
      for (const item of block.items) {
        listEl.append(createEl('li', undefined, item));
      }
      section.append(listEl);
    } else if (block.kind === 'code') {
      const pre = createEl('pre', 'code-block');
      pre.tabIndex = 0;
      const ariaLabel = block.info
        ? `${block.info} 代码示例`
        : block.lang
          ? `${block.lang} 代码示例`
          : '代码示例';
      pre.setAttribute('aria-label', ariaLabel);
      const code = createEl('code', undefined, block.text);
      pre.append(code);
      section.append(pre);
    }
  }

  parent.append(section);
}

function formatScopeText(detail: RuleDetailDocument): string {
  const parts: string[] = [
    `宿主：${detail.scope.hosts.join(' / ')}`,
    `阶段：${detail.scope.phases.join(' / ')}`,
    `语言：${detail.scope.languages.join(' / ')}${detail.scope.languageVersion ? `（${detail.scope.languageVersion}）` : ''}`
  ];
  if (detail.scope.browserBaseline) {
    parts.push(`浏览器说明：${detail.scope.browserBaseline}`);
  }
  parts.push(`场景：${detail.scope.scenarios.join('；')}`);
  return parts.join(' · ');
}

function safeClearElement(el: HTMLElement): void {
  try {
    el.replaceChildren();
  } catch {
    el.textContent = '';
  }
}

function buildDetailFragment(
  detail: RuleDetailDocument,
  callbacks: DetailFragmentCallbacks
): DocumentFragment {
  const fragment = document.createDocumentFragment();

  const head = createEl('header', 'detail-header');
  const idLine = createEl('div', 'detail-id-line');
  idLine.append(createEl('span', 'rule-id-code detail-id-code', detail.id));
  idLine.append(createEl('span', getLevelClass(detail.level), `【${detail.level}】`));
  idLine.append(createEl('span', 'meta-pill', `第 ${detail.chapter} 章 ${detail.chapterTitleZh}`));
  idLine.append(createEl('span', 'meta-pill', `v${detail.introducedIn}`));

  const titleEl = createEl('h3', 'detail-title-zh', detail.titleZh);
  titleEl.id = 'detail-rule-title';
  titleEl.tabIndex = -1;

  const actionsRow = createEl('div', 'detail-actions');
  const copyIdBtn = createEl('button', 'btn btn-subtle detail-action-btn', '复制规则编号');
  copyIdBtn.type = 'button';
  copyIdBtn.id = 'copy-rule-id-btn';
  copyIdBtn.addEventListener('click', () => {
    callbacks.onCopyRuleId(detail.id);
  });

  const copyLinkBtn = createEl('button', 'btn btn-subtle detail-action-btn', '复制直达链接');
  copyLinkBtn.type = 'button';
  copyLinkBtn.id = 'copy-rule-link-btn';
  copyLinkBtn.addEventListener('click', () => {
    callbacks.onCopyRuleLink(detail.id);
  });
  actionsRow.append(copyIdBtn, copyLinkBtn);

  head.append(
    idLine,
    titleEl,
    createEl('p', 'detail-title-en', detail.titleEn),
    createEl('p', 'detail-summary-en', detail.summaryEn),
    actionsRow
  );
  fragment.append(head);

  const metaGrid = createEl('dl', 'detail-meta-list');
  const appendMetaRow = (term: string, value: string): void => {
    metaGrid.append(createEl('dt', undefined, term));
    metaGrid.append(createEl('dd', undefined, value));
  };

  appendMetaRow('适用条件', formatScopeText(detail));
  appendMetaRow(
    '检查方式',
    `${detail.verification.methods.map((m) => METHOD_LABELS[m]).join(' + ')}（${COVERAGE_LABELS[detail.verification.coverage]}）`
  );
  appendMetaRow('检查覆盖边界', detail.verification.coverageSummary);
  if (detail.verification.checkers.length > 0) {
    appendMetaRow(
      '实际检查器与规则键',
      detail.verification.checkers
        .map((c) => `${c.tool}: ${c.ruleKey}（${c.configRef}）`)
        .join('；')
    );
  }
  fragment.append(metaGrid);

  const bodyContainer = createEl('div', 'detail-body');
  appendMarkdownSection(bodyContainer, '正文规定', detail.sections.specification);
  appendMarkdownSection(bodyContainer, '原因与典型错误后果', detail.sections.rationale);
  appendMarkdownSection(bodyContainer, '正例', detail.sections.compliantExamples);
  appendMarkdownSection(bodyContainer, '反例', detail.sections.nonCompliantExamples);
  appendMarkdownSection(bodyContainer, '例外与不适用条件', detail.sections.exceptionsDetail);
  appendMarkdownSection(bodyContainer, '检查方式与覆盖边界', detail.sections.verificationBoundary);

  if (detail.verification.manualReviewPoints.length > 0) {
    const reviewSection = createEl('section', 'detail-section');
    reviewSection.append(createEl('h4', 'detail-section-title', '人工评审要点'));
    const reviewList = createEl('ul', 'detail-list');
    for (const point of detail.verification.manualReviewPoints) {
      reviewList.append(createEl('li', undefined, point));
    }
    reviewSection.append(reviewList);
    bodyContainer.append(reviewSection);
  }

  const sourceSection = createEl('section', 'detail-section');
  sourceSection.append(createEl('h4', 'detail-section-title', '来源依据与边界'));
  const sourceList = createEl('ul', 'detail-list');
  for (const src of detail.sources) {
    const li = createEl('li', 'source-item');
    li.append(createEl('span', 'source-type-tag', `[${src.type}]`));
    if (src.url) {
      const anchor = createEl('a', 'source-link', src.name);
      anchor.href = src.url;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      li.append(anchor);
    } else {
      li.append(createEl('strong', undefined, src.name));
    }
    li.append(
      createEl(
        'span',
        'source-meta',
        `（${src.section} · 核验日期 ${src.verifiedAt}）— ${src.basis} 边界：${src.boundary}`
      )
    );
    sourceList.append(li);
  }
  sourceSection.append(sourceList);
  bodyContainer.append(sourceSection);

  if (detail.relatedRules.length > 0) {
    const relatedSection = createEl('section', 'detail-section');
    relatedSection.append(createEl('h4', 'detail-section-title', '关联规则'));
    const relatedRow = createEl('div', 'related-row');
    for (const relId of detail.relatedRules) {
      const relBtn = createEl('button', 'btn btn-subtle', relId);
      relBtn.type = 'button';
      relBtn.dataset.relatedRuleId = relId;
      relBtn.addEventListener('click', () => {
        callbacks.onSelectRelatedRule(relId);
      });
      relatedRow.append(relBtn);
    }
    relatedSection.append(relatedRow);
    bodyContainer.append(relatedSection);
  }

  fragment.append(bodyContainer);
  return fragment;
}

export function mountRuleExplorerView(
  controller: RuleExplorerController,
  options: MountRuleExplorerViewOptions = {}
): MountedRuleExplorerView {
  const form = requireElement<HTMLFormElement>('#rule-search-form');
  const searchInput = requireElement<HTMLInputElement>('#rule-search-input');
  const chapterSelect = requireElement<HTMLSelectElement>('#chapter-filter-select');
  const clearFiltersBtn = requireElement<HTMLButtonElement>('#clear-filters-btn');
  const clearSelectionBtn = requireElement<HTMLButtonElement>('#clear-selection-btn');
  const listHeading = requireElement<HTMLHeadingElement>('#rule-list-heading');
  const detailHeading = requireElement<HTMLHeadingElement>('#rule-detail-heading');
  const resultsStatus = requireElement<HTMLParagraphElement>('#results-status');
  const indexErrorRegion = requireElement<HTMLDivElement>('#index-error-region');
  const listContainer = requireElement<HTMLDivElement>('#rule-list-container');
  const detailStatus = requireElement<HTMLParagraphElement>('#detail-status');
  const detailErrorRegion = requireElement<HTMLDivElement>('#detail-error-region');
  const detailContainer = requireElement<HTMLElement>('#rule-detail-container');
  const filterButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.filter-btn[data-level]')
  );

  const onUnexpectedError =
    options.onUnexpectedError ??
    ((error: unknown, context: string) => {
      console.error(`[RuleExplorer] Unexpected ${context} error:`, error);
    });
  const commitDetailFragment =
    options.commitDetailFragment ??
    ((container: HTMLElement, fragment: DocumentFragment) => {
      container.replaceChildren(fragment);
    });

  let pendingFocusIntent: PendingFocusIntent | null = null;
  let detailStatusNotice: DetailStatusNotice | null = null;
  let copyActionToken = 0;
  let internalFocusMove = false;
  let handlingRenderError = false;
  let lastRenderedChapterOptionsKey = '';
  let lastRenderedRuleKeys = '';
  let lastRenderedSelectedId: string | null = null;
  let lastRenderedDetail: RuleDetailDocument | null = null;
  let lastRenderedLoadingTarget: string | null = null;
  let lastRenderedDetailError: ExplorerErrorState | null = null;
  let lastRenderedIndexError: ExplorerErrorState | null = null;

  const moveFocusProgrammatically = (target: HTMLElement | null): void => {
    if (!target || !target.isConnected) return;
    internalFocusMove = true;
    try {
      target.focus();
    } finally {
      internalFocusMove = false;
    }
  };

  const canApplyFocusIntent = (intent: PendingFocusIntent): boolean => {
    const active = document.activeElement;
    return (
      active === null ||
      active === document.body ||
      active === intent.anchor ||
      (intent.kind === 'index-retry' && indexErrorRegion.contains(active)) ||
      (intent.kind === 'detail-retry' && detailErrorRegion.contains(active)) ||
      (intent.kind === 'related-rule' && detailContainer.contains(active))
    );
  };

  // 若用户在异步加载等待期间主动将焦点移到其他控件，取消挂起的焦点恢复意图，绝不抢回焦点（R5）
  const onDocumentFocusIn = (event: FocusEvent): void => {
    if (internalFocusMove || !pendingFocusIntent) return;
    const target = event.target;
    if (target instanceof HTMLElement && target !== pendingFocusIntent.anchor) {
      pendingFocusIntent = null;
    }
  };
  document.addEventListener('focusin', onDocumentFocusIn);

  const renderUnexpectedViewError = (
    error: unknown,
    context: string,
    state: ExplorerState
  ): void => {
    if (handlingRenderError) {
      onUnexpectedError(error, `${context}:recursive-guard`);
      return;
    }
    handlingRenderError = true;
    try {
      onUnexpectedError(error, context);

      // 绝不保留成功缓存或加载态残留，确保用户点击重试渲染时能够重新执行完整 DOM 提交
      detailStatusNotice = null;
      lastRenderedDetail = null;
      lastRenderedLoadingTarget = null;
      lastRenderedDetailError = null;
      lastRenderedIndexError = null;
      detailContainer.setAttribute('aria-busy', 'false');

      const useDetailRegion = state.selectedRuleId !== null || context === 'detail-render';
      const targetRegion = useDetailRegion ? detailErrorRegion : indexErrorRegion;

      if (useDetailRegion) {
        safeClearElement(detailContainer);
        detailContainer.append(
          createEl(
            'p',
            'panel-placeholder',
            '当前规则详情视图未能完成渲染，已清除旧占位内容。请重试渲染或切换其他规则。'
          )
        );
        detailStatus.textContent = state.selectedRuleId
          ? `规则 ${state.selectedRuleId} 视图渲染异常，请重试渲染或选择其他规则。`
          : '规则详情视图渲染异常，请重试渲染。';
      } else {
        resultsStatus.textContent = '页面视图渲染异常，请重试渲染。';
      }

      targetRegion.hidden = false;
      const errWrap = createEl('div', 'alert-content');
      errWrap.append(
        createEl(
          'p',
          'alert-message',
          '页面视图渲染发生异常（非网络或接口故障），已阻止显示不完整内容。'
        )
      );
      const retryRenderBtn = createEl('button', 'btn btn-secondary', '重试渲染当前视图');
      retryRenderBtn.type = 'button';
      retryRenderBtn.id = 'retry-render-btn';
      retryRenderBtn.addEventListener('click', () => {
        const latest = controller.getState();
        pendingFocusIntent =
          latest.selectedRuleId !== null
            ? { kind: 'detail-retry', ruleId: latest.selectedRuleId, anchor: detailHeading }
            : { kind: 'index-retry', anchor: listHeading };
        moveFocusProgrammatically(pendingFocusIntent.anchor);
        lastRenderedDetail = null;
        lastRenderedLoadingTarget = null;
        lastRenderedDetailError = null;
        lastRenderedIndexError = null;
        lastRenderedRuleKeys = '';
        safeRender(controller.getState());
      });
      errWrap.append(retryRenderBtn);
      safeClearElement(targetRegion);
      targetRegion.append(errWrap);

      if (pendingFocusIntent && canApplyFocusIntent(pendingFocusIntent)) {
        moveFocusProgrammatically(retryRenderBtn);
        pendingFocusIntent = null;
      }
    } finally {
      handlingRenderError = false;
    }
  };

  // 所有由交互触发的异步调用均挂载真实异常兜底与诊断上报，不保留空 catch（FE-TS-001 / R5）
  const runAsync = (task: Promise<void>, context: string): void => {
    task.catch((error: unknown) => {
      renderUnexpectedViewError(error, context, controller.getState());
    });
  };

  const onFormSubmit = (event: SubmitEvent): void => {
    event.preventDefault();
    controller.setQuery(searchInput.value);
  };
  const onSearchInput = (): void => {
    controller.setQuery(searchInput.value);
  };
  const onChapterChange = (): void => {
    controller.setChapterFilter(chapterSelect.value || 'ALL');
  };
  const onClearFiltersClick = (): void => {
    pendingFocusIntent = null;
    detailStatusNotice = null;
    controller.clearFilters();
  };
  const onClearSelectionClick = (): void => {
    const prevSelectedId = controller.getState().selectedRuleId;
    const focusWasOnClearBtn = document.activeElement === clearSelectionBtn;
    pendingFocusIntent = null;
    detailStatusNotice = null;
    controller.clearSelection();

    if (focusWasOnClearBtn || document.activeElement === document.body) {
      const returnRuleBtn = prevSelectedId
        ? listContainer.querySelector<HTMLButtonElement>(`button[data-rule-id="${prevSelectedId}"]`)
        : null;
      const fallbackTarget =
        returnRuleBtn ??
        listContainer.querySelector<HTMLButtonElement>('.rule-card-btn') ??
        searchInput;
      moveFocusProgrammatically(fallbackTarget);
    }
  };

  form.addEventListener('submit', onFormSubmit);
  searchInput.addEventListener('input', onSearchInput);
  chapterSelect.addEventListener('change', onChapterChange);
  clearFiltersBtn.addEventListener('click', onClearFiltersClick);
  clearSelectionBtn.addEventListener('click', onClearSelectionClick);

  const filterHandlers: Array<{ button: HTMLButtonElement; handler: () => void }> = [];
  for (const button of filterButtons) {
    const handler = (): void => {
      const level = button.dataset.level as LevelFilter | undefined;
      if (!level) return;
      controller.setLevelFilter(level);
    };
    button.addEventListener('click', handler);
    filterHandlers.push({ button, handler });
  }

  const createRuleListItem = (rule: RuleIndexItem, isSelected: boolean): HTMLLIElement => {
    const li = createEl('li', 'rule-list-item');
    const button = createEl('button', isSelected ? 'rule-card-btn is-selected' : 'rule-card-btn');
    button.type = 'button';
    button.dataset.ruleId = rule.id;
    button.setAttribute('aria-pressed', isSelected ? 'true' : 'false');

    const topRow = createEl('span', 'rule-card-top');
    topRow.append(createEl('span', 'rule-id-code', rule.id));
    topRow.append(createEl('span', getLevelClass(rule.level), `【${rule.level}】`));

    const titleZh = createEl('span', 'rule-card-title-zh', rule.titleZh);
    const titleEn = createEl('span', 'rule-card-title-en', rule.titleEn);
    const meta = createEl(
      'span',
      'rule-card-meta',
      `第 ${rule.chapter} 章 · ${rule.domainNameZh} · ${COVERAGE_LABELS[rule.coverage]}`
    );

    button.append(topRow, titleZh, titleEn, meta);
    button.addEventListener('click', () => {
      pendingFocusIntent = null;
      runAsync(controller.selectRule(rule.id), 'select-rule');
    });
    li.append(button);
    return li;
  };

  const renderRuleList = (state: ExplorerState): void => {
    const activeEl = document.activeElement;
    const activeRuleFocusId =
      activeEl instanceof HTMLButtonElement ? (activeEl.dataset.ruleId ?? null) : null;
    const focusWasOnEmptyReset =
      activeEl instanceof HTMLButtonElement &&
      activeEl.id === 'empty-reset-btn' &&
      listContainer.contains(activeEl);

    if (state.indexLoading && state.rules.length === 0) {
      if (lastRenderedRuleKeys === '__loading__') {
        return;
      }
      listContainer.replaceChildren(createEl('p', 'panel-placeholder', '正在读取规则索引…'));
      lastRenderedRuleKeys = '__loading__';
      lastRenderedSelectedId = null;
      return;
    }

    if (state.indexError !== null && state.rules.length === 0) {
      if (lastRenderedRuleKeys === '__error__') {
        return;
      }
      listContainer.replaceChildren(
        createEl('p', 'panel-placeholder', '索引尚未加载成功，请使用上方重试入口重新获取。')
      );
      lastRenderedRuleKeys = '__error__';
      lastRenderedSelectedId = null;
      return;
    }

    if (state.filteredRules.length === 0) {
      // E：空结果状态未改变时复用既有空态节点，避免异步详情返回重绘销毁已聚焦的 #empty-reset-btn 导致焦点落回 BODY
      if (
        lastRenderedRuleKeys === '__empty__' &&
        listContainer.querySelector<HTMLButtonElement>('#empty-reset-btn') !== null
      ) {
        return;
      }

      const emptyBox = createEl('div', 'empty-state');
      emptyBox.append(createEl('p', 'empty-state-title', '未找到符合当前检索与筛选条件的规则'));
      emptyBox.append(
        createEl(
          'p',
          'empty-state-desc',
          '请调整关键词、切换约束等级或章节，或点击下方按钮恢复显示全部正式规则。'
        )
      );
      const resetBtn = createEl('button', 'btn btn-secondary', '清空筛选并恢复列表');
      resetBtn.type = 'button';
      resetBtn.id = 'empty-reset-btn';
      resetBtn.addEventListener('click', () => {
        pendingFocusIntent = null;
        detailStatusNotice = null;
        controller.clearFilters();
        moveFocusProgrammatically(searchInput);
      });
      emptyBox.append(resetBtn);
      listContainer.replaceChildren(emptyBox);
      lastRenderedRuleKeys = '__empty__';
      lastRenderedSelectedId = null;

      // 仅当重建前用户焦点正位于即将被替换的空态恢复按钮上时恢复焦点，绝不抢占其他控件焦点
      if (focusWasOnEmptyReset) {
        moveFocusProgrammatically(resetBtn);
      }
      return;
    }

    const nextKeys = state.filteredRules.map((r) => r.id).join('|');
    if (nextKeys === lastRenderedRuleKeys && state.selectedRuleId === lastRenderedSelectedId) {
      return;
    }

    const ul = createEl('ul', 'rule-list');
    for (const rule of state.filteredRules) {
      ul.append(createRuleListItem(rule, state.selectedRuleId === rule.id));
    }
    listContainer.replaceChildren(ul);
    lastRenderedRuleKeys = nextKeys;
    lastRenderedSelectedId = state.selectedRuleId;

    // 列表重绘后若原焦点位于仍存在的规则项按钮上，保持焦点不丢失（FE-A11Y-001）
    if (activeRuleFocusId) {
      const target = listContainer.querySelector<HTMLButtonElement>(
        `button[data-rule-id="${activeRuleFocusId}"]`
      );
      if (target) {
        moveFocusProgrammatically(target);
      }
    }
  };

  const handleCopyAction = (ruleId: string, kind: 'id' | 'link'): void => {
    copyActionToken += 1;
    const token = copyActionToken;
    const targetText = kind === 'id' ? ruleId : buildCanonicalRuleShareUrl(ruleId);
    const task = copyTextToClipboard(targetText).then((copied) => {
      if (token !== copyActionToken) return;
      const latest = controller.getState();
      if (
        latest.selectedRuleId !== ruleId ||
        latest.detailLoading ||
        latest.detailError !== null ||
        latest.detail?.id !== ruleId
      ) {
        return;
      }
      const message =
        kind === 'id'
          ? copied
            ? `已复制规则编号 ${ruleId}`
            : `当前环境无法写入剪贴板，请手动复制规则编号：${ruleId}`
          : copied
            ? `已复制 ${ruleId} 直达链接`
            : `当前环境无法写入剪贴板，请手动复制直达链接：${targetText}`;
      detailStatusNotice = { scope: 'rule', ruleId, message };
      detailStatus.textContent = message;
    });
    runAsync(task, kind === 'id' ? 'copy-rule-id' : 'copy-rule-link');
  };

  const renderDetail = (state: ExplorerState): void => {
    clearSelectionBtn.hidden = state.selectedRuleId === null;
    detailContainer.setAttribute('aria-busy', state.detailLoading ? 'true' : 'false');

    if (state.detailError !== null) {
      const needRebuildDetailError =
        lastRenderedDetailError !== state.detailError ||
        detailErrorRegion.hidden ||
        detailErrorRegion.querySelector<HTMLButtonElement>('#retry-detail-btn') === null;
      if (needRebuildDetailError) {
        const focusWasOnDetailRetry =
          document.activeElement instanceof HTMLButtonElement &&
          document.activeElement.id === 'retry-detail-btn' &&
          detailErrorRegion.contains(document.activeElement);
        detailErrorRegion.hidden = false;
        const errWrap = createEl('div', 'alert-content');
        errWrap.append(
          createEl('p', 'alert-message', `加载规则详情失败：${state.detailError.message}`)
        );
        const retryBtn = createEl('button', 'btn btn-secondary', '重试加载当前规则');
        retryBtn.type = 'button';
        retryBtn.id = 'retry-detail-btn';
        retryBtn.addEventListener('click', () => {
          const targetId = controller.getState().selectedRuleId;
          if (targetId !== null) {
            pendingFocusIntent = { kind: 'detail-retry', ruleId: targetId, anchor: detailHeading };
            moveFocusProgrammatically(detailHeading);
          }
          runAsync(controller.retrySelectedRule(), 'retry-detail');
        });
        errWrap.append(retryBtn);
        detailErrorRegion.replaceChildren(errWrap);
        lastRenderedDetailError = state.detailError;
        if (focusWasOnDetailRetry) {
          moveFocusProgrammatically(retryBtn);
        }
      }
    } else if (
      lastRenderedDetailError !== null ||
      !detailErrorRegion.hidden ||
      detailErrorRegion.childNodes.length > 0
    ) {
      detailErrorRegion.hidden = true;
      detailErrorRegion.replaceChildren();
      lastRenderedDetailError = null;
    }

    if (state.selectedRuleId === null) {
      if (detailStatusNotice?.scope === 'rule') {
        detailStatusNotice = null;
      }
      detailStatus.textContent =
        detailStatusNotice?.scope === 'empty'
          ? detailStatusNotice.message
          : '尚未选择规则，请从左侧列表选择一条规则查看详情。';
      detailContainer.replaceChildren(
        createEl(
          'p',
          'panel-placeholder',
          '选择任意规则后，应用将通过同源 HTTP 请求按需读取对应 JSON 详情并校验数据契约。'
        )
      );
      lastRenderedDetail = null;
      lastRenderedLoadingTarget = null;
      return;
    }

    if (
      detailStatusNotice?.scope === 'empty' ||
      (detailStatusNotice?.scope === 'rule' && detailStatusNotice.ruleId !== state.selectedRuleId)
    ) {
      detailStatusNotice = null;
    }

    if (state.detailLoading) {
      detailStatusNotice = null;
      detailStatus.textContent = `正在加载 ${state.selectedRuleId} 详情…`;
      if (lastRenderedLoadingTarget !== state.selectedRuleId) {
        detailContainer.replaceChildren(
          createEl('p', 'panel-placeholder', `正在读取 rules/${state.selectedRuleId}.json…`)
        );
        lastRenderedDetail = null;
        lastRenderedLoadingTarget = state.selectedRuleId;
      }
      return;
    }

    lastRenderedLoadingTarget = null;

    if (state.detailError !== null) {
      detailStatusNotice = null;
      detailStatus.textContent = `未能加载 ${state.selectedRuleId} 详情，当前查询与筛选条件已保留。`;
      detailContainer.replaceChildren(
        createEl(
          'p',
          'panel-placeholder',
          '详情暂不可用，请点击上方“重试加载当前规则”或选择其他规则。'
        )
      );
      lastRenderedDetail = null;

      if (
        pendingFocusIntent &&
        (pendingFocusIntent.kind === 'detail-retry' ||
          pendingFocusIntent.kind === 'related-rule') &&
        pendingFocusIntent.ruleId === state.selectedRuleId &&
        canApplyFocusIntent(pendingFocusIntent)
      ) {
        const retryEl = detailErrorRegion.querySelector<HTMLButtonElement>('#retry-detail-btn');
        moveFocusProgrammatically(retryEl);
        pendingFocusIntent = null;
      }
      return;
    }

    if (state.detail === null) {
      detailContainer.replaceChildren();
      lastRenderedDetail = null;
      return;
    }

    const detail = state.detail;
    if (lastRenderedDetail !== detail) {
      // 事务式渲染：先构建完整 DOM 片段并成功提交，最后才写入成功缓存与“已加载”状态文案（R5）
      const fragment = buildDetailFragment(detail, {
        onSelectRelatedRule: (relId) => {
          pendingFocusIntent = { kind: 'related-rule', ruleId: relId, anchor: detailHeading };
          moveFocusProgrammatically(detailHeading);
          runAsync(controller.selectRule(relId), 'select-related-rule');
        },
        onCopyRuleId: (ruleId) => {
          handleCopyAction(ruleId, 'id');
        },
        onCopyRuleLink: (ruleId) => {
          handleCopyAction(ruleId, 'link');
        }
      });
      commitDetailFragment(detailContainer, fragment);
      lastRenderedDetail = detail;
    }

    detailStatus.textContent =
      detailStatusNotice?.scope === 'rule' && detailStatusNotice.ruleId === detail.id
        ? detailStatusNotice.message
        : `已加载 ${detail.id}：${detail.titleZh}`;

    if (
      pendingFocusIntent &&
      (pendingFocusIntent.kind === 'detail-retry' || pendingFocusIntent.kind === 'related-rule') &&
      pendingFocusIntent.ruleId === detail.id &&
      canApplyFocusIntent(pendingFocusIntent)
    ) {
      const titleHeading = detailContainer.querySelector<HTMLElement>('#detail-rule-title');
      moveFocusProgrammatically(titleHeading ?? clearSelectionBtn);
      pendingFocusIntent = null;
    }
  };

  const render = (state: ExplorerState): void => {
    if (searchInput.value !== state.query) {
      searchInput.value = state.query;
    }

    for (const button of filterButtons) {
      const isPressed = button.dataset.level === state.levelFilter;
      button.setAttribute('aria-pressed', isPressed ? 'true' : 'false');
      button.classList.toggle('is-active', isPressed);
    }

    const chapterGroups = buildChapterGroups(state.rules);
    if (chapterGroups.length > 0) {
      const nextChaptersKey = chapterGroups
        .map((group) => `${group.chapter}:${group.titleZh}:${group.count}`)
        .join('|');
      if (nextChaptersKey !== lastRenderedChapterOptionsKey) {
        const optionNodes: HTMLOptionElement[] = [];
        const allOption = createEl('option', undefined, '全部章节');
        allOption.value = 'ALL';
        optionNodes.push(allOption);
        for (const group of chapterGroups) {
          const opt = createEl(
            'option',
            undefined,
            `第 ${group.chapter} 章 ${group.titleZh}（${group.count}）`
          );
          opt.value = group.chapter;
          optionNodes.push(opt);
        }
        chapterSelect.replaceChildren(...optionNodes);
        lastRenderedChapterOptionsKey = nextChaptersKey;
      }
    }

    const hasChapterOption =
      state.chapterFilter === 'ALL' ||
      chapterGroups.some((group) => group.chapter === state.chapterFilter);
    const desiredChapterValue = hasChapterOption ? state.chapterFilter : 'ALL';
    if (chapterSelect.value !== desiredChapterValue) {
      chapterSelect.value = desiredChapterValue;
    }

    if (state.indexError !== null) {
      const needRebuildIndexError =
        lastRenderedIndexError !== state.indexError ||
        indexErrorRegion.hidden ||
        indexErrorRegion.querySelector<HTMLButtonElement>('#retry-index-btn') === null;
      if (needRebuildIndexError) {
        const focusWasOnIndexRetry =
          document.activeElement instanceof HTMLButtonElement &&
          document.activeElement.id === 'retry-index-btn' &&
          indexErrorRegion.contains(document.activeElement);
        indexErrorRegion.hidden = false;
        const errWrap = createEl('div', 'alert-content');
        errWrap.append(
          createEl('p', 'alert-message', `加载规则索引失败：${state.indexError.message}`)
        );
        const retryIdxBtn = createEl('button', 'btn btn-secondary', '重试加载索引');
        retryIdxBtn.type = 'button';
        retryIdxBtn.id = 'retry-index-btn';
        retryIdxBtn.addEventListener('click', () => {
          pendingFocusIntent = { kind: 'index-retry', anchor: listHeading };
          moveFocusProgrammatically(listHeading);
          runAsync(controller.retryIndex(), 'retry-index');
        });
        errWrap.append(retryIdxBtn);
        indexErrorRegion.replaceChildren(errWrap);
        lastRenderedIndexError = state.indexError;
        if (focusWasOnIndexRetry) {
          moveFocusProgrammatically(retryIdxBtn);
        }
      }
      resultsStatus.textContent = '规则索引加载失败。';
    } else {
      if (
        lastRenderedIndexError !== null ||
        !indexErrorRegion.hidden ||
        indexErrorRegion.childNodes.length > 0
      ) {
        indexErrorRegion.hidden = true;
        indexErrorRegion.replaceChildren();
        lastRenderedIndexError = null;
      }
      if (state.indexLoading && state.rules.length === 0) {
        resultsStatus.textContent = '正在加载规则索引…';
      } else {
        const activeChapter =
          state.chapterFilter === 'ALL'
            ? null
            : (chapterGroups.find((group) => group.chapter === state.chapterFilter) ?? null);
        const chapterSuffix =
          state.chapterFilter === 'ALL'
            ? ''
            : activeChapter
              ? `，章节筛选：第 ${activeChapter.chapter} 章 ${activeChapter.titleZh}`
              : `，章节筛选：第 ${state.chapterFilter} 章`;
        const levelSuffix = state.levelFilter === 'ALL' ? '' : `，等级筛选：${state.levelFilter}`;
        const querySuffix = state.query.trim() ? `，关键词：“${state.query.trim()}”` : '';

        if (state.filteredRules.length === 0) {
          resultsStatus.textContent = `未找到符合条件的规则（共 ${state.rules.length} 条正式规则${chapterSuffix}${levelSuffix}${querySuffix}）。`;
        } else {
          resultsStatus.textContent = `当前显示 ${state.filteredRules.length} 条规则（共 ${state.rules.length} 条正式规则${chapterSuffix}${levelSuffix}${querySuffix}）。`;
        }
      }
    }

    renderRuleList(state);

    if (
      !state.indexLoading &&
      pendingFocusIntent?.kind === 'index-retry' &&
      canApplyFocusIntent(pendingFocusIntent)
    ) {
      if (state.indexError !== null) {
        const retryIdxEl = indexErrorRegion.querySelector<HTMLButtonElement>('#retry-index-btn');
        moveFocusProgrammatically(retryIdxEl);
      } else {
        const firstCard = listContainer.querySelector<HTMLButtonElement>('.rule-card-btn');
        moveFocusProgrammatically(firstCard ?? searchInput);
      }
      pendingFocusIntent = null;
    }

    renderDetail(state);
  };

  const safeRender = (state: ExplorerState): void => {
    try {
      render(state);
    } catch (error) {
      const ctx = state.selectedRuleId !== null ? 'detail-render' : 'view-render';
      renderUnexpectedViewError(error, ctx, state);
    }
  };

  const unsubscribe = controller.subscribe(safeRender);

  return {
    unmount: () => {
      unsubscribe();
      document.removeEventListener('focusin', onDocumentFocusIn);
      form.removeEventListener('submit', onFormSubmit);
      searchInput.removeEventListener('input', onSearchInput);
      chapterSelect.removeEventListener('change', onChapterChange);
      clearFiltersBtn.removeEventListener('click', onClearFiltersClick);
      clearSelectionBtn.removeEventListener('click', onClearSelectionClick);
      for (const { button, handler } of filterHandlers) {
        button.removeEventListener('click', handler);
      }
    },
    reportUnexpectedError: (error: unknown, context: string) => {
      renderUnexpectedViewError(error, context, controller.getState());
    },
    setDetailStatusNotice: (message: string | null) => {
      if (message === null) {
        if (detailStatusNotice?.scope === 'empty') {
          detailStatusNotice = null;
          if (controller.getState().selectedRuleId === null) {
            detailStatus.textContent = '尚未选择规则，请从左侧列表选择一条规则查看详情。';
          }
        }
        return;
      }
      detailStatusNotice = { scope: 'empty', message };
      if (controller.getState().selectedRuleId === null) {
        detailStatus.textContent = message;
      }
    }
  };
}
