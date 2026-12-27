<script setup lang="ts">
// 故意违规夹具：Vue script 段直写 innerHTML，注入点与 JSX 侧同口径拦截（FE-SEC-001）
declare const titleEl: HTMLElement;
declare const titleHtml: string;
titleEl.innerHTML = titleHtml;
</script>

<template>
  <p>规则标题</p>
</template>
