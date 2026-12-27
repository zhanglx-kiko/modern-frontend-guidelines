// 故意违规夹具：渲染期读 Date.now()，同一输入两次渲染输出不一致（FE-REACT-001）
export function ClockLabelUnsafe() {
  const now = Date.now();
  return <p>{new Date(now).toISOString()}</p>;
}
