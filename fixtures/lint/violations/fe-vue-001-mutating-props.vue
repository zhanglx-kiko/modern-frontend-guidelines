<script setup lang="ts">
const props = defineProps<{
  title: string;
}>();

// 故意违规夹具：子组件直接修改只读 props（FE-VUE-001）
function mutateTitleUnsafe(): void {
  props.title = '被非法篡改';
}
</script>

<template>
  <button type="button" @click="mutateTitleUnsafe">{{ props.title }}</button>
</template>
