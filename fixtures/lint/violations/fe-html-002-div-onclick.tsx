// 故意违规夹具：div/span 挂 onClick 充当按钮，键盘与读屏不可达（FE-HTML-002）
declare function openPanel(): void;

export function PanelTriggerUnsafe() {
  return (
    <div>
      <div onClick={openPanel}>打开面板</div>
      <span onClick={openPanel}>关闭面板</span>
    </div>
  );
}
