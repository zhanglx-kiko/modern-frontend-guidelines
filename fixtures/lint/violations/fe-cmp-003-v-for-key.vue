<template>
  <ul>
    <li v-for="row in rows">{{ row.name }}</li>
  </ul>
</template>
<script setup lang="ts">
const rows = [{ id: 1, name: 'a' }];
</script>
