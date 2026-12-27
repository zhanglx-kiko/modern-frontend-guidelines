<script setup lang="ts">
// FE-SEC-001 合规：Vue script 段纯文本用 textContent，不写 innerHTML。
declare const titleEl: HTMLElement;
declare const titleText: string;
titleEl.textContent = titleText;
</script>

<template>
  <p>规则标题</p>
</template>
