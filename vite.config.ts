/**
 * Vite 配置 — 前端 SPA 构建。
 *
 * 入口：index.html → /frontend/main.tsx
 * 构建输出：dist/
 *
 * 开发模式下 Vite 以 middleware 模式嵌入后端 Hono 服务（见 backend/src/vite-dev.ts），
 * 无需独立端口，统一通过 http://localhost:3000/ 访问。
 */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: '.',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
