<template>
  <section>
    <template v-for="parcel in parcels" :key="parcel.id">
      <h3>{{ parcel.label }}</h3>
      <p>{{ parcel.id === currentId ? 'current' : 'queued' }}</p>
    </template>
  </section>
</template>
<script setup lang="ts">
const parcels = [{ id: 'p1', label: 'a' }];
const currentId = 'p1';
</script>
