<script setup lang="ts">
const props = defineProps<{
  title: string;
}>();

const emit = defineEmits<{
  'update:title': [nextTitle: string];
}>();

// 合规：通过事件向父组件发出更新意图，不直接改写 props（FE-VUE-001）
function resetTitle(): void {
  emit('update:title', '默认标题');
}
</script>

<template>
  <button type="button" @click="resetTitle">{{ props.title }}</button>
</template>
