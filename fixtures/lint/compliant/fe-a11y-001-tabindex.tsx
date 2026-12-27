// 正例：tabIndex 只用 0 / -1，焦点顺序交给 DOM 顺序。
export const A = () => (
  <div>
    <div tabIndex={0} />
    <div tabIndex={-1} />
  </div>
);
