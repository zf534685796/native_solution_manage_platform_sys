import { Hono } from 'hono';
import type { WeeklyReportCache } from '../services/weekly-report/cache';
import type { ErrorResponse } from '../types';

export function createWeeklyReportRoutes(
  cache: WeeklyReportCache,
  enableTestControls: boolean,
): Hono {
  const app = new Hono();

  // GET /api/weekly-report — 团队周报
  app.get('/api/weekly-report', async (c) => {
    try {
      const data = await cache.get();
      return c.json(data);
    } catch {
      const res: ErrorResponse = { code: 'INTERNAL_ERROR', message: '周报数据读取失败' };
      return c.json(res, 500);
    }
  });

  // POST /api/test/refresh — 测试控制：立即刷新周报缓存
  if (enableTestControls) {
    app.post('/api/test/refresh', async (c) => {
      const result = await cache.refreshNow();
      return c.json(result);
    });
  }

  return app;
}
