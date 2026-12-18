// API 路由 — 4 个端点
import { Hono } from 'hono';
import { RISK_CONTENT_MAX_LENGTH } from '../config.js';
export function createOpportunitiesRouter(service) {
    const router = new Hono();
    // GET /api/opportunities — 规则1筛选 + 规则2映射 + 规则3关联
    router.get('/', async (c) => {
        try {
            const items = await service.list();
            return c.json({ items });
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            const code = message.includes('Excel') || message.includes('xlsx') || message.includes('read')
                ? 'EXCEL_READ_FAILED'
                : 'INTERNAL_ERROR';
            const body = { code, message };
            return c.json(body, 500);
        }
    });
    // PUT /api/opportunities/risk — 风险事项保存（≤200 字符校验）
    router.put('/risk', async (c) => {
        try {
            const body = await c.req.json().catch(() => null);
            if (!body || typeof body !== 'object') {
                const err = { code: 'MISSING_REQUIRED_FIELD', message: '请求体缺失' };
                return c.json(err, 400);
            }
            const { customerName, projectName, riskContent } = body;
            // 校验必填字段
            if (!customerName || !customerName.trim()) {
                const err = { code: 'MISSING_REQUIRED_FIELD', message: 'customerName 不能为空' };
                return c.json(err, 400);
            }
            if (!projectName || !projectName.trim()) {
                const err = { code: 'MISSING_REQUIRED_FIELD', message: 'projectName 不能为空' };
                return c.json(err, 400);
            }
            const content = riskContent ?? '';
            // 校验长度
            if (content.length > RISK_CONTENT_MAX_LENGTH) {
                const err = {
                    code: 'RISK_CONTENT_TOO_LONG',
                    message: `风险事项不超过 ${RISK_CONTENT_MAX_LENGTH} 个字符`,
                };
                return c.json(err, 400);
            }
            const result = await service.saveRisk(customerName.trim(), projectName.trim(), content);
            return c.json(result, 200);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            const body = { code: 'INTERNAL_ERROR', message };
            return c.json(body, 500);
        }
    });
    // GET /api/opportunities/stats/status — 状态分布统计
    router.get('/stats/status', async (c) => {
        try {
            const distributions = await service.getStatsByStatus();
            return c.json({ distributions });
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            const code = message.includes('Excel') || message.includes('xlsx') || message.includes('read')
                ? 'EXCEL_READ_FAILED'
                : 'INTERNAL_ERROR';
            const body = { code, message };
            return c.json(body, 500);
        }
    });
    // GET /api/opportunities/stats/agents — Agent 统计（含相似名称合并）
    router.get('/stats/agents', async (c) => {
        try {
            const agents = await service.getStatsByAgents();
            return c.json({ agents });
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            const code = message.includes('Excel') || message.includes('xlsx') || message.includes('read')
                ? 'EXCEL_READ_FAILED'
                : 'INTERNAL_ERROR';
            const body = { code, message };
            return c.json(body, 500);
        }
    });
    return router;
}
//# sourceMappingURL=opportunities.js.map