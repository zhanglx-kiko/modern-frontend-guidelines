<script>
  // 故意违规夹具：each 无键按位置复用行实例，重排后草稿串行（FE-SVELTE-003）
  const rows = [{ id: 'FE-TS-001', title: 'Promise 处理' }];
</script>

{#each rows as row}
  <p>{row.title}</p>
{/each}
