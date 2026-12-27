// 正例：不可信文本走 textContent 纯文本通道，不碰危险注入点。
export function render(el: { textContent: string }, text: string): void {
  el.textContent = text;
}
