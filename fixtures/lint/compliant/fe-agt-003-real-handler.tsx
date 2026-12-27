// 正例：处理函数接通真实动作，不是空壳。
declare const save: () => void;
export const A = () => (
  <div>
    <button type="button" onClick={save}>
      保存
    </button>
    <button type="button" onClick={() => save()}>
      提交
    </button>
  </div>
);
