<script setup lang="ts">
import { computed, nextTick, onWatcherCleanup, ref, watch } from 'vue';
import RuleFilterCard from './components/RuleFilterCard.vue';
import {
  filterNuxtRules,
  resolveNuxtViewer,
  sanitizeNuxtViewer,
  type NuxtLevelFilter,
  type NuxtRuleItem
} from './utils/filter';

interface RulesApiPayload {
  readonly viewer: string;
  readonly totalRules: number;
  readonly rules: readonly NuxtRuleItem[];
}

const route = useRoute();

// 合规（FE-SSR-001 / FE-SSR-003）：
// useRequestHeaders 在客户端返回 {}；在 SSR 期间仅提取清洗后的公开演示视角标签，
// 并经请求级 useState 透传到客户端 payload，确保仅请求头场景水合键完全一致且不泄露任何敏感头。
const initialDemoViewer = useState<string>('lingxiao-demo-viewer', () => {
  const headerValue = import.meta.server
    ? useRequestHeaders(['x-demo-viewer'])['x-demo-viewer']
    : undefined;
  return resolveNuxtViewer(route.query.viewer, headerValue);
});

const viewerParam = computed(() =>
  route.query.viewer !== undefined
    ? sanitizeNuxtViewer(route.query.viewer)
    : initialDemoViewer.value
);

// 合规：使用与 SSR/水合两端完全一致的确定性 key 与 query，客户端水合直接复用 payload 零重复请求（FE-SSR-003）
const { data, error, refresh, status } = await useFetch<RulesApiPayload>('/api/rules', {
  timeout: 8_000,
  retry: 0,
  key: () => `lingxiao-nuxt-rules-${viewerParam.value}`,
  query: computed(() => ({ viewer: viewerParam.value }))
});

const pending = computed(() => status.value === 'pending');
const timedOut = computed(
  () =>
    error.value?.name === 'TimeoutError' ||
    (error.value?.cause instanceof Error && error.value.cause.name === 'TimeoutError')
);

const filterCardRef = ref<InstanceType<typeof RuleFilterCard> | null>(null);
const query = ref('');
const debouncedQuery = ref('');
const level = ref<NuxtLevelFilter>('ALL');
const selectedId = ref<string | null>(null);
const bookmarkedIds = ref<string[]>([]);

const allRules = computed<readonly NuxtRuleItem[]>(() => data.value?.rules ?? []);

// 合规：纯 computed 派生筛选结果与状态提示（FE-VUE-001）
const visibleRules = computed(() => filterNuxtRules(allRules.value, query.value, level.value));

const watchNotice = computed(() => {
  const count = visibleRules.value.length;
  const trimmedQuery = query.value.trim();
  const levelSuffix = level.value === 'ALL' ? '' : `（等级：${level.value}）`;

  if (!trimmedQuery) {
    if (level.value === 'ALL') {
      return `全部规则已就绪（当前匹配 ${count} 条规则）`;
    }
    return `当前按等级“${level.value}”筛选出 ${count} 条规则`;
  }

  if (debouncedQuery.value !== trimmedQuery) {
    return `正在按关键字“${trimmedQuery}”${levelSuffix}更新检索提示（当前匹配 ${count} 条规则）`;
  }

  return `已按关键字“${debouncedQuery.value}”${levelSuffix}筛选出 ${count} 条规则`;
});

const selectedRule = computed(() => {
  if (visibleRules.value.length === 0) return null;
  return visibleRules.value.find((r) => r.id === selectedId.value) ?? visibleRules.value[0] ?? null;
});

// 合规：在 watch 中使用 Vue 3.5+ onWatcherCleanup 清理上一次定时器，仅更新去抖关键词，计数始终由纯 computed 实时派生（FE-VUE-002 / FE-PERF-003）
watch(query, (nextQuery) => {
  const trimmed = nextQuery.trim();
  if (!trimmed) {
    debouncedQuery.value = '';
    return;
  }
  const timerId = setTimeout(() => {
    debouncedQuery.value = trimmed;
  }, 80);
  onWatcherCleanup(() => {
    clearTimeout(timerId);
  });
});

function toggleBookmark(ruleId: string): void {
  if (bookmarkedIds.value.includes(ruleId)) {
    bookmarkedIds.value = bookmarkedIds.value.filter((id) => id !== ruleId);
  } else {
    bookmarkedIds.value = [...bookmarkedIds.value, ruleId];
  }
}

function resetFilters(fromEmptyBox = false): void {
  const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
  const focusWasInEmptyBox =
    fromEmptyBox && activeEl instanceof HTMLElement && activeEl.closest('.empty-box') !== null;

  query.value = '';
  debouncedQuery.value = '';
  level.value = 'ALL';

  if (focusWasInEmptyBox) {
    void nextTick(() => {
      const currentActive = document.activeElement;
      if (currentActive === null || currentActive === document.body || !currentActive.isConnected) {
        filterCardRef.value?.focusSearchInput();
      }
    });
  }
}
</script>

<template>
  <main class="page-container">
    <header class="page-header">
      <p class="eyebrow">Modern Frontend Guidelines · Vue 3.5 + Nuxt 4.7 SSR 样板</p>
      <h1>前端规范目录与待复核清单（Vue / Nuxt）</h1>
      <p class="viewer-banner" data-testid="nuxt-ssr-viewer">
        演示筛选视角（非真实鉴权）：<strong>{{ data?.viewer ?? viewerParam }}</strong> · SSR Payload
        已载入 <strong>{{ data?.totalRules ?? 0 }}</strong> 条正式规则
      </p>
      <button type="button" :disabled="pending" :aria-busy="pending" @click="refresh()">
        {{ pending ? '正在加载目录…' : error ? '重新加载' : '刷新目录' }}
      </button>
    </header>

    <section v-if="error && !pending" class="error-box" role="alert">
      <p>{{ timedOut ? '加载规范目录超时，请重试。' : '加载规范目录失败，请重试。' }}</p>
    </section>

    <template v-else>
      <RuleFilterCard
        ref="filterCardRef"
        :query="query"
        :level="level"
        :total-count="allRules.length"
        :visible-count="visibleRules.length"
        @update:query="query = $event"
        @update:level="level = $event"
        @reset="resetFilters(false)"
      />

      <p class="watch-note" role="status" data-testid="nuxt-watch-note">
        {{ watchNotice }} · 已收藏（本页内存）{{ bookmarkedIds.length }} 条
      </p>

      <div class="content-grid">
        <div class="list-pane">
          <div v-if="visibleRules.length === 0" class="empty-box" role="status">
            <p>未找到匹配规则。</p>
            <button type="button" @click="resetFilters(true)">清空筛选并恢复列表</button>
          </div>
          <ul v-else class="rule-list">
            <li
              v-for="rule in visibleRules"
              :key="rule.id"
              :class="selectedRule?.id === rule.id ? 'rule-row selected' : 'rule-row'"
            >
              <button
                type="button"
                class="rule-select-btn"
                :aria-current="selectedRule?.id === rule.id ? 'true' : undefined"
                @click="selectedId = rule.id"
              >
                <span class="rule-id">{{ rule.id }}</span>
                <span>【{{ rule.level }}】{{ rule.titleZh }}</span>
              </button>
              <button
                type="button"
                class="bookmark-btn"
                :aria-pressed="bookmarkedIds.includes(rule.id)"
                @click="toggleBookmark(rule.id)"
              >
                {{ bookmarkedIds.includes(rule.id) ? '已收藏' : '收藏' }}
              </button>
            </li>
          </ul>
        </div>

        <aside class="detail-pane" aria-label="规则速览详情">
          <div v-if="selectedRule">
            <h2 data-testid="nuxt-selected-heading">
              {{ selectedRule.id }}【{{ selectedRule.level }}】{{ selectedRule.titleZh }}
            </h2>
            <p class="en-title">{{ selectedRule.titleEn }}</p>
            <p>
              所属章节：第 {{ selectedRule.chapter }} 章 · 领域代码：<code>{{
                selectedRule.domain
              }}</code>
            </p>
          </div>
          <p v-else>请选择一条规则查看速览。</p>
        </aside>
      </div>
    </template>
  </main>
</template>

<style>
*,
*::before,
*::after {
  box-sizing: border-box;
}

body {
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
  color: #0f766e;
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

.level-group {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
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
  outline: 2px solid #0f766e;
  outline-offset: 2px;
}

button.active {
  background: #0f766e;
  color: #ffffff;
  border-color: #0f766e;
}

.status-line,
.watch-note {
  width: 100%;
  margin: 0.35rem 0;
  color: #334155;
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
  border-color: #0f766e;
  background: #f0fdfa;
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
