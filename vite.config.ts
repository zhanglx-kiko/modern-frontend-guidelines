import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const repoRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.resolve(repoRoot, 'examples/rule-explorer'),
  publicDir: path.resolve(repoRoot, 'generated/explorer'),
  base: './',
  build: {
    outDir: path.resolve(repoRoot, 'dist/rule-explorer'),
    emptyOutDir: true,
    // 浏览器构建语法目标参考 Vite 8 Baseline Widely Available 范围；实际兼容范围以实测浏览器为准
    target: ['chrome111', 'edge111', 'firefox114', 'safari16.4']
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true
  }
});
