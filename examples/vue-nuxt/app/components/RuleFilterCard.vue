<script setup lang="ts">
import { computed, ref } from 'vue';
import type { NuxtLevelFilter } from '../utils/filter';

const props = defineProps<{
  query: string;
  level: NuxtLevelFilter;
  totalCount: number;
  visibleCount: number;
}>();

const emit = defineEmits<{
  'update:query': [value: string];
  'update:level': [value: NuxtLevelFilter];
  reset: [];
}>();

const levels: readonly NuxtLevelFilter[] = ['ALL', '强制', '推荐', '参考'];
const searchInputRef = ref<HTMLInputElement | null>(null);

// 合规：纯 computed 派生展示文案，零副作用且不修改 props（FE-VUE-001）
const summaryLabel = computed(
  () => `当前显示 ${props.visibleCount} 条规则（共 ${props.totalCount} 条正式规则）`
);

function onInput(event: Event): void {
  const target = event.target;
  if (target instanceof HTMLInputElement) {
    emit('update:query', target.value);
  }
}

function focusSearchInput(): void {
  searchInputRef.value?.focus();
}

defineExpose({ focusSearchInput });
</script>

<template>
  <form class="filter-bar" @submit.prevent>
    <div class="field-group">
      <label for="nuxt-rule-search">按编号或关键字筛选</label>
      <input
        id="nuxt-rule-search"
        ref="searchInputRef"
        type="search"
        :value="props.query"
        placeholder="例如 FE-VUE-001、FE-SSR-003、computed..."
        @input="onInput"
      />
    </div>

    <div class="level-group" role="group" aria-label="按约束等级筛选">
      <button
        v-for="lv in levels"
        :key="lv"
        type="button"
        :class="props.level === lv ? 'pill active' : 'pill'"
        :aria-pressed="props.level === lv"
        @click="emit('update:level', lv)"
      >
        {{ lv === 'ALL' ? '全部等级' : lv }}
      </button>
      <button type="button" class="pill" @click="emit('reset')">重置筛选</button>
    </div>

    <p class="status-line" role="status" aria-live="polite" data-testid="nuxt-status">
      {{ summaryLabel }}
    </p>
  </form>
</template>
