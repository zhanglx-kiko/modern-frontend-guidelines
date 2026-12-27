// FE-HTML-002 合规：动作使用原生 button，键盘与读屏均可达。
declare function openPanel(): void;

export function PanelTrigger() {
  return (
    <button type="button" onClick={openPanel}>
      打开面板
    </button>
  );
}
