import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'React 19 + Next.js 16 规范样板 · 现代前端开发手册（凌霄版）',
  description:
    '演示 Server Component 首屏渲染、请求隔离、浏览器本地清单持久化、无状态服务端清单校验与提交防重入。'
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
