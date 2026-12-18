// 周报 API 路由 — 从 wi-t1000042 原生 http 服务迁移为 Hono 路由
// GET /api/weekly-report — 获取聚合后的团队周报数据
// POST /api/weekly-report/test/refresh — 手动触发刷新（测试用）
import { Hono } from 'hono';
import { getCachedData, triggerRefresh } from '../services/weekly-report/cache.js';
export function createWeeklyReportRouter(dataSourceDir) {
    const router = new Hono();
    // GET / — 获取缓存中的周报数据
    router.get('/', (c) => {
        try {
            const data = getCachedData();
            return c.json(data);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            const body = { code: 'INTERNAL_ERROR', message };
            return c.json(body, 500);
        }
    });
    // POST /test/refresh — 手动触发刷新（测试专用）
    router.post('/test/refresh', (c) => {
        try {
            const result = triggerRefresh(dataSourceDir);
            const response = {
                success: result.success,
                lastUpdated: result.lastUpdated,
                dataStale: result.dataStale,
            };
            return c.json(response);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            const body = { code: 'INTERNAL_ERROR', message };
            return c.json(body, 500);
        }
    });
    return router;
}
//# sourceMappingURL=weekly-report.js.map