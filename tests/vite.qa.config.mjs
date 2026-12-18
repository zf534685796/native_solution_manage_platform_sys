/**
 * QA 专用 Vite 夹具配置。
 *
 * 背景：项目 vite.config.js 引用了未在 package.json 声明的 autoprefixer，导致
 * `npm run dev` / `npm run build` 均无法启动。为在修复前独立观察页面渲染行为，
 * 本夹具复刻项目前端服务配置，仅去掉 autoprefixer（其余 root、Tailwind 主题、
 * alias、/api 代理与项目配置保持一致）。
 *
 * 用法：npx vite --config tests/vite.qa.config.mjs --host 127.0.0.1 --port 5173
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const rootDir = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  root: rootDir,
  plugins: [react()],
  css: {
    postcss: {
      plugins: [
        tailwindcss({
          content: [
            resolve(rootDir, 'index.html'),
            resolve(rootDir, 'client/src/**/*.{ts,tsx,js,jsx}'),
          ],
          theme: {
            extend: {
              colors: {
                brand: {
                  50: '#eff6ff',
                  100: '#dbeafe',
                  500: '#3b82f6',
                  600: '#2563eb',
                  700: '#1d4ed8',
                },
              },
            },
          },
        }),
      ],
    },
  },
  resolve: {
    alias: {
      '@': resolve(rootDir, 'client/src'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
});
