import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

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
        autoprefixer(),
      ],
    },
  },
  resolve: {
    alias: {
      '@': resolve(rootDir, 'client/src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
