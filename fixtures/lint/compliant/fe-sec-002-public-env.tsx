// 正例：公开前缀变量只放非敏感值，名称中的 HOTKEY 不应误匹配 TOKEN。
export const apiBase = process.env.NEXT_PUBLIC_API_BASE;
export const title = import.meta.env.VITE_SITE_TITLE;
export const hotkey = import.meta.env.VITE_EDITOR_HOTKEY;
export const mixedTitle = import.meta.env.VITE_siteTitle;
