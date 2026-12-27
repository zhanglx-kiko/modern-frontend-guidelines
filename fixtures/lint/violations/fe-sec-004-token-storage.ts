// 故意违规夹具：访问令牌存 localStorage，XSS 一旦发生即可窃取冒用（FE-SEC-004）
declare const localStorage: {
  setItem(key: string, value: string): void;
};

export function saveTokenUnsafe(token: string): void {
  localStorage.setItem('access_token', token);
}
