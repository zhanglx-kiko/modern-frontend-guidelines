// FE-TS-001 合规：同步监听器内显式 catch 异步流程，不把 Promise 交给 void 上下文。
declare const saveButton: {
  addEventListener(type: string, handler: () => void): void;
};
declare function saveDraft(): Promise<void>;
declare function reportError(reason: unknown): void;

export function bindSave(): void {
  saveButton.addEventListener('click', () => {
    saveDraft().catch(reportError);
  });
  [1, 2].forEach((id) => {
    reportError(id);
  });
}
