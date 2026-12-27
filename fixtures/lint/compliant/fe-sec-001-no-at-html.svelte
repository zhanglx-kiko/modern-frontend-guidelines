<script>
  // FE-SEC-001 合规：不可信文本按纯文本插值渲染。
  const rawTitle = '规则 <b>标题</b>';
</script>

<p>{rawTitle}</p>
