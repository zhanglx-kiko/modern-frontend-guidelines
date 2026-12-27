<script setup lang="ts">
import { computed, ref } from 'vue';

// FE-VUE-001 合规：computed 同步纯派生，异步加载放 watch/事件里。
const title = ref('规则标题');
const label = computed(() => `《${title.value}》`);
</script>

<template>
  <p>{{ label }}</p>
</template>
