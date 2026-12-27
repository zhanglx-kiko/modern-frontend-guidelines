<script setup lang="ts">
// 故意违规夹具：Vue script 段非空断言掩盖 undefined，运行时直接崩（FE-TS-003）
declare const maybeTitle: string | undefined;
const title = maybeTitle!;
</script>

<template>
  <p>{{ title }}</p>
</template>
