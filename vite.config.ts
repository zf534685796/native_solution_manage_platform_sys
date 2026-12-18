import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 前端构建配置：产物输出到 dist/，供后端静态托管。
// 前端页面文件由 T02 编写，本任务只需保证构建配置能指向 frontend/。
export default defineConfig({
  root: '.',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:3999',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@frontend': '/frontend',
    },
  },
});
