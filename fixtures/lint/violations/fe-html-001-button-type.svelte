<script>
  // 故意违规夹具：Svelte 模板 button 缺 type，表单内会误触发提交（FE-HTML-001）
  function save() {}
</script>

<button onclick={save}>保存</button>
