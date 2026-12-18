/**
 * Vite 配置 — 前端 SPA 构建。
 *
 * 入口：index.html → /frontend/main.tsx
 * 开发代理：/api → 后端服务（默认 http://localhost:3000）
 * 构建输出：dist/
 */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: '.',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET ?? 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
