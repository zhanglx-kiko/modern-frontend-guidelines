<script setup lang="ts">
// 故意违规夹具：target="_blank" 缺 rel，新页面可反向操纵原页面（FE-SEC-008）
</script>

<template>
  <a href="https://example.com/help" target="_blank">帮助中心</a>
</template>
