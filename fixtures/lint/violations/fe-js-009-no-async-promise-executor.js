// 故意违规夹具：async executor 抛错时 Promise 永不 settle，等待方永久挂起（FE-JS-009）
export const readyFlagUnsafe = new Promise(async (resolve) => {
  resolve(1);
});
