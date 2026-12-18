<script setup lang="ts">
import { computed, ref } from 'vue';

const count = ref(0);

// 故意违规夹具：在 computed 内直接修改响应式状态（FE-VUE-001）
const doubledUnsafe = computed(() => {
  count.value += 1;
  return count.value * 2;
});
</script>

<template>
  <p>{{ doubledUnsafe }}</p>
</template>
