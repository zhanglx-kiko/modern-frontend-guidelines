// 正例：公开前缀变量只放非敏感值；_blank 带齐 rel。
export const apiBase = process.env.NEXT_PUBLIC_API_BASE;
export const title = import.meta.env.VITE_SITE_TITLE;
export const A = () => (
  <a href="https://example.com" target="_blank" rel="noopener noreferrer">
    外站
  </a>
);
