// FE-REACT-001 合规：当前时刻由 props 传入，渲染只做纯派生。
export function ClockLabel({ now }: { readonly now: number }) {
  return <p>{new Date(now).toISOString()}</p>;
}
