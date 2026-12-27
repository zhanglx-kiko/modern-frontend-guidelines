// FE-REACT-001 合规：计数由 props 传入，渲染不写模块级变量。
export function VisitBadge({ count }: { readonly count: number }) {
  return <p>第 {count} 次访问</p>;
}
