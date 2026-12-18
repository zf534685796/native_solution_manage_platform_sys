// 应用入口 — Hono 后端服务
// 启动时初始化数据库、挂载 API 路由、托管前端静态文件

import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig, FRONTEND_DIST_DIR } from './config.js';
import { initDatabase } from './db/database.js';
import { OpportunityService } from './services/OpportunityService.js';
import { createOpportunitiesRouter } from './routes/opportunities.js';

async function main() {
  const config = loadConfig();

  // 初始化数据库（自动创建目录 + 执行迁移）
  initDatabase(config.dbPath);

  // 创建业务服务
  const opportunityService = new OpportunityService(config);

  // 创建 Hono 应用
  const app = new Hono();

  // 挂载 API 路由
  app.route('/api/opportunities', createOpportunitiesRouter(opportunityService));

  // 健康检查
  app.get('/api/health', (c) => c.json({ status: 'ok' }));

  // 托管前端静态文件（生产模式）
  // 优先匹配具体文件，回退到 index.html（SPA 路由）
  if (fs.existsSync(FRONTEND_DIST_DIR)) {
    app.use('/*', serveStatic({ root: './dist' }));
    // SPA 回退：非 /api 路径且无匹配文件时返回 index.html
    app.get('/*', (c) => {
      const indexPath = path.join(FRONTEND_DIST_DIR, 'index.html');
      if (fs.existsSync(indexPath)) {
        const html = fs.readFileSync(indexPath, 'utf-8');
        return c.html(html);
      }
      return c.text('Not Found', 404);
    });
  }

  // 启动服务
  serve({
    fetch: app.fetch,
    port: config.port,
  }, (info) => {
    console.log(`重点商机跟踪服务已启动: http://localhost:${info.port}`);
  });
}

main().catch((err) => {
  console.error('启动失败:', err);
  process.exit(1);
});

export default main;
