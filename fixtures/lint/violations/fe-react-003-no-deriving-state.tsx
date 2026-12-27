// 故意违规夹具：用 Effect 把 props 派生值同步进 state，多一轮渲染且易陈旧（FE-REACT-003，warn）
import { useEffect, useState } from 'react';

export function FullNameUnsafe({
  first,
  last
}: {
  readonly first: string;
  readonly last: string;
}) {
  const [full, setFull] = useState('');
  useEffect(() => {
    setFull(`${first} ${last}`);
  }, [first, last]);
  return <p>{full}</p>;
}
