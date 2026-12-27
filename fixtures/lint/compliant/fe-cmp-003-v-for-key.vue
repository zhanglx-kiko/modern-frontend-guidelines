<template>
  <ul>
    <li v-for="row in rows" :key="row.id">{{ row.name }}</li>
  </ul>
</template>
<script setup lang="ts">
const rows = [{ id: 1, name: 'a' }];
</script>
