// 统一应用入口 — Hono 后端服务
// 合并商机模块与周报模块的 API 路由，统一在 http://localhost:3000/ 下提供服务。
//
// 开发模式：后端集成 Vite 中间件，同时提供 API 与前端 HMR，统一端口 3000。
// 生产模式：后端托管 dist/ 静态文件 + API 路由，统一端口 3000。
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig, FRONTEND_DIST_DIR } from './config.js';
import { initDatabase } from './db/database.js';
import { OpportunityService } from './services/OpportunityService.js';
import { createOpportunitiesRouter } from './routes/opportunities.js';
import { createWeeklyReportRouter } from './routes/weekly-report.js';
import { initCache } from './services/weekly-report/cache.js';
async function main() {
    const config = loadConfig();
    // 初始化数据库（自动创建目录 + 执行迁移）
    initDatabase(config.dbPath);
    // 创建商机业务服务
    const opportunityService = new OpportunityService(config);
    // 初始化周报缓存与刷新调度器
    initCache(config.dataSourceDir, config.refreshIntervalMs);
    // 创建 Hono 应用
    const app = new Hono();
    // 挂载 API 路由
    app.route('/api/opportunities', createOpportunitiesRouter(opportunityService));
    app.route('/api/weekly-report', createWeeklyReportRouter(config.dataSourceDir));
    // 健康检查
    app.get('/api/health', (c) => c.json({ status: 'ok' }));
    // 判断运行模式：开发模式优先检测 NODE_ENV，无 dist 产物时也回退到开发模式
    const isDev = process.env.NODE_ENV !== 'production' && !fs.existsSync(FRONTEND_DIST_DIR);
    if (isDev) {
        // 开发模式：集成 Vite 中间件，前端 HMR 与 API 同端口
        const { getViteServer, createViteMiddleware } = await import('./vite-dev.js');
        const vite = await getViteServer();
        app.use('/*', createViteMiddleware(vite));
        serve({ fetch: app.fetch, port: config.port }, (info) => {
            console.log(`[开发模式] 原生平台方案组综合管理平台服务已启动: http://localhost:${info.port}`);
        });
    }
    else {
        // 生产模式：托管前端静态文件
        // 优先匹配具体文件，回退到 index.html（SPA 路由）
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
        serve({ fetch: app.fetch, port: config.port }, (info) => {
            console.log(`原生平台方案组综合管理平台服务已启动: http://localhost:${info.port}`);
        });
    }
}
main().catch((err) => {
    console.error('启动失败:', err);
    process.exit(1);
});
export default main;
//# sourceMappingURL=index.js.map