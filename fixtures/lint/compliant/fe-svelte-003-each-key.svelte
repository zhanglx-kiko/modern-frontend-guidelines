<script>
  // FE-SVELTE-003 合规：each 带业务稳定键，行实例跟随记录移动。
  const rows = [{ id: 'FE-TS-001', title: 'Promise 处理' }];
</script>

{#each rows as row (row.id)}
  <p>{row.title}</p>
{/each}
