// 故意违规夹具：渲染期自增模块级变量，StrictMode 双渲染会多计（FE-REACT-001）
let visitCount = 0;

export function VisitBadgeUnsafe() {
  visitCount += 1;
  return <p>第 {visitCount} 次访问</p>;
}
