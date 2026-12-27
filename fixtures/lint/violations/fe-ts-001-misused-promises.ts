// 故意违规夹具：async 监听器与 async forEach 回调的拒绝无人接收（FE-TS-001）
declare const saveButton: {
  addEventListener(type: string, handler: () => void): void;
};
declare function saveDraft(): Promise<void>;

export function bindSaveUnsafe(): void {
  saveButton.addEventListener('click', async () => {
    await saveDraft();
  });
  [1, 2].forEach(async () => {
    await saveDraft();
  });
}
