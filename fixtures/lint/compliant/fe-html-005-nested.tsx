// 正例：标题链接与操作按钮并列放，谁也不套谁。
declare const save: () => void;
export const A = () => (
  <span>
    <a href="/rows/1">四月报表</a>
    <button type="button" onClick={save}>
      收藏
    </button>
  </span>
);
