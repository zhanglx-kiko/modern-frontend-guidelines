<script>
  // 故意违规夹具：{@html} 直写未净化 HTML，注入点与 v-html 同口径（FE-SEC-001）
  const rawTitle = '规则 <b>标题</b>';
</script>

<p>{@html rawTitle}</p>
