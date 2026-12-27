declare const window: {
  addEventListener: (type: string, handler: () => void, options?: { passive?: boolean }) => void;
};
declare const document: {
  addEventListener: (type: string, handler: () => void, options?: { passive?: boolean }) => void;
};
window.addEventListener('resize', () => {});
document.addEventListener('click', function () {}, { passive: true });

export {};
