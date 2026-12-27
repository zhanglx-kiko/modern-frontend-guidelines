<script setup lang="ts">
// FE-TS-003 合规：可选值先收窄再用，不用非空断言跳过检查。
declare const maybeTitle: string | undefined;
const title = maybeTitle ?? '未命名规则';
</script>

<template>
  <p>{{ title }}</p>
</template>
