// 故意违规夹具：渲染期无条件 setState，触发重渲染循环（FE-REACT-001）
import { useState } from 'react';

export function CounterUnsafe() {
  const [count, setCount] = useState(0);
  setCount(1);
  return <p>{count}</p>;
}
