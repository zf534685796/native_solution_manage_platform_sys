/**
 * Hono 服务入口。
 *
 * 生产模式 (npm start):
 *   - 启动 Hono API 服务
 *   - 托管 dist/ 静态文件（前端构建产物）
 *
 * 开发模式 (npm run dev):
 *   - Vite 开发服务器处理前端（端口 5173）
 *   - Hono API 服务独立运行（本文件，端口 PORT）
 *
 * HTTPS 支持:
 *   - 设置 HTTPS_CERT 和 HTTPS_KEY 环境变量传入证书路径时启用 HTTPS
 *
 * 监听端口: PORT 环境变量，默认 8081
 */

import { serve } from '@hono/node-server';
import fs from 'node:fs';
import { createApp } from './app.js';

// --- 创建 Hono 应用 ---
const app = createApp();

// --- 启动服务 ---
const port = parseInt(process.env.PORT || '8081', 10);

/** @type {import('@hono/node-server').ServeOptions} */
const serveOptions = {
  fetch: app.fetch,
  port,
};

// HTTPS 支持：读取环境变量中的证书路径
const httpsCert = process.env.HTTPS_CERT;
const httpsKey = process.env.HTTPS_KEY;

if (httpsCert && httpsKey) {
  try {
    const cert = fs.readFileSync(httpsCert);
    const key = fs.readFileSync(httpsKey);
    serveOptions.https = { cert, key };
    console.log(`[server] HTTPS 已启用 (cert: ${httpsCert}, key: ${httpsKey})`);
  } catch (err) {
    console.error(`[server] HTTPS 证书加载失败:`, err.message);
    console.error('[server] 回退为 HTTP 模式');
  }
} else {
  console.log('[server] HTTP 模式（设置 HTTPS_CERT 和 HTTPS_KEY 启用 HTTPS）');
}

console.log(`[server] 监听端口: ${port}`);

serve(serveOptions, (info) => {
  const protocol = serveOptions.https ? 'https' : 'http';
  console.log(`[server] 服务已启动: ${protocol}://localhost:${info.port}`);
});
