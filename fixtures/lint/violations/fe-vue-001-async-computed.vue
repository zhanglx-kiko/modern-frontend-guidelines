<script setup lang="ts">
import { computed } from 'vue';

// 故意违规夹具：async computed 返回 Promise，模板拿到的是 Promise 对象（FE-VUE-001）
declare function loadTitle(): Promise<string>;
const label = computed(async () => loadTitle());
</script>

<template>
  <p>{{ label }}</p>
</template>
