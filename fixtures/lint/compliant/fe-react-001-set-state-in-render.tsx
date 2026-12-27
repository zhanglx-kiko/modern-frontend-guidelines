// FE-REACT-001 合规：初始值直接给 useState，渲染期不 setState。
import { useState } from 'react';

export function Counter() {
  const [count] = useState(1);
  return <p>{count}</p>;
}
