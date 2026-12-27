// FE-JS-009 合规：executor 同步 settle，异步流程在外面组合。
export const readyFlag = new Promise((resolve) => {
  resolve(1);
});
