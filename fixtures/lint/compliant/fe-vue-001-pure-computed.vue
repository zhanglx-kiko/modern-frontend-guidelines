<script setup lang="ts">
import { computed, ref } from 'vue';

const rules = ref(['FE-VUE-001', 'FE-VUE-002']);

// 合规：computed 纯派生计算，不修改任何外部状态（FE-VUE-001）
const sortedRules = computed(() => [...rules.value].sort());
</script>

<template>
  <p>{{ sortedRules.join(', ') }}</p>
</template>
