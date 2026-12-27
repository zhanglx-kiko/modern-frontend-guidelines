// 正例：跳转用带真实 href 的链接，动作改用 button。
declare const expand: () => void;
export const A = () => (
  <div>
    <a href="/rules">规则</a>
    <button type="button" onClick={expand}>
      展开
    </button>
  </div>
);
