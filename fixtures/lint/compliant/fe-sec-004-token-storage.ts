// FE-SEC-004 合规：localStorage 只放非敏感偏好，会话令牌走 HttpOnly Cookie。
declare const localStorage: {
  setItem(key: string, value: string): void;
};

export function saveTheme(theme: string): void {
  localStorage.setItem('theme', theme);
}
