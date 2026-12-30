// 故意违规夹具：javascript: 协议 href 把动作伪装成链接且可被注入利用（FE-SEC-001）
export function HelpLinksUnsafe() {
  return <a href="javascript:void(0)">打开帮助</a>;
}

export function HelpLinksExpressionUnsafe() {
  return (
    <>
      <a href={"java\tscript:alert(2)"}>表达式</a>
      <a href={`java\nscript:alert(3)`}>模板</a>
    </>
  );
}
