/**
 * Hono 应用配置模块（与服务器启动分离，便于测试）。
 *
 * 创建并导出配置好的 Hono app 实例，包含所有 API 路由和中间件。
 */

import { Hono } from 'hono';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { store } from './store/json-store.js';
import { announcementsRoutes } from './routes/announcements.js';
import { documentsRoutes } from './routes/documents.js';
import { kbRoutes } from './routes/kb.js';
import { dashboardRoutes } from './routes/dashboard.js';
import { errorResponse } from './lib/errors.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * 创建并配置 Hono 应用实例。
 *
 * @param {boolean} [mountStatic=true] - 是否挂载 dist/ 静态文件服务
 * @returns {import('hono').Hono}
 */
export function createApp(mountStatic = true) {
  // 确保存储已初始化
  store.init();

  const app = new Hono();

  // API 路由挂载
  app.route('/api/announcements', announcementsRoutes);
  app.route('/api/documents', documentsRoutes);
  app.route('/api/kb', kbRoutes);
  app.route('/api/dashboard', dashboardRoutes);

  // 健康检查
  app.get('/api/health', (c) => c.json({ status: 'ok' }));

  // 全局错误处理中间件
  app.onError((err, c) => {
    console.error('[server] 未捕获错误:', err);
    return errorResponse(c, 'INTERNAL_ERROR', '服务端内部错误');
  });

  // 生产模式静态文件托管
  if (mountStatic) {
    const distDir = path.resolve(__dirname, '..', 'dist');
    if (fs.existsSync(distDir)) {
      app.get('*', (c) => {
        const urlPath = c.req.path;

        if (urlPath.startsWith('/api/')) {
          return errorResponse(c, 'NOT_FOUND', '请求的资源不存在');
        }

        const filePath = path.join(distDir, urlPath);
        const resolved = path.resolve(filePath);

        if (!resolved.startsWith(distDir)) {
          return errorResponse(c, 'NOT_FOUND', '请求的资源不存在');
        }

        if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
          const content = fs.readFileSync(resolved);
          const ext = path.extname(resolved).toLowerCase();
          const mimeTypes = {
            '.html': 'text/html; charset=utf-8',
            '.js': 'application/javascript; charset=utf-8',
            '.css': 'text/css; charset=utf-8',
            '.json': 'application/json; charset=utf-8',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.gif': 'image/gif',
            '.svg': 'image/svg+xml',
            '.ico': 'image/x-icon',
            '.woff': 'font/woff',
            '.woff2': 'font/woff2',
            '.ttf': 'font/ttf',
            '.eot': 'application/vnd.ms-fontobject',
            '.map': 'application/json; charset=utf-8',
          };
          const mimeType = mimeTypes[ext] || 'application/octet-stream';
          return new Response(content, {
            headers: { 'Content-Type': mimeType },
          });
        }

        const indexHtml = path.join(distDir, 'index.html');
        if (fs.existsSync(indexHtml)) {
          const content = fs.readFileSync(indexHtml);
          return new Response(content, {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }

        return errorResponse(c, 'NOT_FOUND', '请求的资源不存在');
      });
    }
  }

  return app;
}
