// 正例：signal 集中解绑、once 一次性、命名函数、局部元素，都放行。
declare const window: {
  addEventListener: (
    type: string,
    handler: () => void,
    options?: { signal?: object; once?: boolean }
  ) => void;
};
declare const document: {
  addEventListener: (
    type: string,
    handler: () => void,
    options?: { signal?: object; once?: boolean }
  ) => void;
};
declare const AbortController: new () => { signal: object };
declare const local: { addEventListener: (type: string, handler: () => void) => void };

const controller = new AbortController();
window.addEventListener('resize', () => {}, { signal: controller.signal });
document.addEventListener('click', () => {}, { once: true });
function onScroll(): void {}
window.addEventListener('scroll', onScroll);
local.addEventListener('click', () => {});

export {};
