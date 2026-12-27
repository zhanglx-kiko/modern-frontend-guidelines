// 正例：显式 type、spread 透传放行、command 声明式命令例外。
declare const save: () => void;
export function Panel(props: { type?: 'button' }) {
  return (
    <form>
      <button type="submit">保存</button>
      <button type="button" onClick={save}>
        取消
      </button>
      <button {...props}>透传</button>
      <button command="show-modal" commandfor="dlg">
        打开
      </button>
    </form>
  );
}
