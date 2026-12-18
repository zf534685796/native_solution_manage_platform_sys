// 应用工厂 — 创建并配置 Hono 应用，注册全部路由
// 可被 index.ts（生产启动）与测试模块导入

import { Hono } from 'hono';
import { serveStatic } from '@hono/node-server/serve-static';
import { loadConfig, type AppConfig } from './config';
import { initDatabase } from './db/database';
import { WorkspaceMemberResolver } from './readers/WorkspaceMemberResolver';
import { RiskItemService } from './services/RiskItemService';
import { OpportunitySnapshot } from './services/OpportunitySnapshot';
import { WeeklyReportCache } from './services/weekly-report/cache';
import { PortalStore } from './services/portal/store';
import { createHealthRoute } from './routes/health';
import { createOpportunitiesRoutes } from './routes/opportunities';
import { createWeeklyReportRoutes } from './routes/weekly-report';
import { createPortalRoutes } from './routes/portal';

export interface AppContext {
  config: AppConfig;
  snapshot: OpportunitySnapshot;
  riskService: RiskItemService;
  weeklyCache: WeeklyReportCache;
  portalStore: PortalStore;
  warnings: string[];
}

export function createApp(config?: AppConfig): { app: Hono; context: AppContext } {
  const cfg = config ?? loadConfig();
  const warnings: string[] = [];

  // 初始化数据库
  initDatabase(cfg.dbPath);

  // 初始化服务
  const memberResolver = new WorkspaceMemberResolver(cfg.workspaceMemberSource, cfg.workspaceMemberConfig);
  const riskService = new RiskItemService();
  const snapshot = new OpportunitySnapshot(cfg.excelPath, cfg.projectFolderPath, cfg.opportunityRefreshMs, memberResolver, riskService);
  const weeklyCache = new WeeklyReportCache(cfg.dataSourceDir, cfg.excelPath, cfg.refreshIntervalMs);
  const portalStore = new PortalStore(cfg.portalDataDir);

  // 加载门户数据
  portalStore.load();
  for (const file of portalStore.getMissingFiles()) {
    warnings.push(`门户数据缺失: ${file}`);
  }

  // 创建 Hono 应用
  const app = new Hono();

  // 注册路由
  app.route('/', createHealthRoute(cfg.port));
  app.route('/', createOpportunitiesRoutes(snapshot, riskService));
  app.route('/', createWeeklyReportRoutes(weeklyCache, cfg.enableTestControls));
  app.route('/', createPortalRoutes(portalStore));

  // 测试控制：商机立即刷新
  if (cfg.enableTestControls) {
    app.post('/api/test/opportunity-refresh', async (c) => {
      try {
        const result = await snapshot.refreshNow();
        return c.json(result);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return c.json({ code: 'INTERNAL_ERROR', message }, 500);
      }
    });
  }

  // SPA 静态托管（生产模式 dist/ 产物）
  app.use('/*', serveStatic({ root: './dist' }));
  // SPA fallback：非 /api 路径回退到 index.html
  app.get('/*', (c) => {
    const path = c.req.path;
    if (path.startsWith('/api/')) {
      return c.json({ code: 'NOT_FOUND', message: '接口不存在' }, 404);
    }
    // 返回 index.html（由 serveStatic 在生产模式提供）
    return c.json({ code: 'NOT_FOUND', message: '页面不存在' }, 404);
  });

  return {
    app,
    context: {
      config: cfg,
      snapshot,
      riskService,
      weeklyCache,
      portalStore,
      warnings,
    },
  };
}
