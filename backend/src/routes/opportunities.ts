import { Hono } from 'hono';
import type { OpportunitySnapshot } from '../services/OpportunitySnapshot';
import type { RiskItemService } from '../services/RiskItemService';
import type { ErrorResponse } from '../types';

export function createOpportunitiesRoutes(
  snapshot: OpportunitySnapshot,
  riskService: RiskItemService,
): Hono {
  const app = new Hono();

  // GET /api/opportunities — 商机列表（规则 1 筛选 + 机构 + 风险事项）
  app.get('/api/opportunities', async (c) => {
    try {
      const batch = await snapshot.getSnapshot();
      return c.json({
        items: batch.items,
        batchId: batch.batchId,
        refreshedAt: batch.refreshedAt,
        refreshIntervalMs: batch.refreshIntervalMs,
        stale: batch.stale,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      // 判断是否 Excel 读取失败
      if (message.includes('Excel') || message.includes('excel') || message.includes('xlsx') || message.includes('工作表')) {
        const res: ErrorResponse = { code: 'EXCEL_READ_FAILED', message: `商机数据源读取失败: ${message}` };
        return c.json(res, 500);
      }
      const res: ErrorResponse = { code: 'INTERNAL_ERROR', message: '商机数据读取失败' };
      return c.json(res, 500);
    }
  });

  // PUT /api/opportunities/risk — 保存风险事项
  app.put('/api/opportunities/risk', async (c) => {
    try {
      const body = await c.req.json();
      const customerName = typeof body.customerName === 'string' ? body.customerName : '';
      const projectName = typeof body.projectName === 'string' ? body.projectName : '';
      const riskContent = typeof body.riskContent === 'string' ? body.riskContent : '';

      // 校验
      if (!projectName) {
        const res: ErrorResponse = { code: 'MISSING_REQUIRED_FIELD', message: '项目名称不能为空' };
        return c.json(res, 400);
      }

      if (riskContent.length > 200) {
        const res: ErrorResponse = { code: 'RISK_CONTENT_TOO_LONG', message: '风险事项不能超过200字符' };
        return c.json(res, 400);
      }

      const saved = riskService.save(customerName, projectName, riskContent);
      return c.json(saved);
    } catch (err) {
      const res: ErrorResponse = { code: 'INTERNAL_ERROR', message: '风险事项保存失败' };
      return c.json(res, 500);
    }
  });

  // GET /api/opportunities/stats/status — 状态分布
  app.get('/api/opportunities/stats/status', async (c) => {
    try {
      const batch = await snapshot.getSnapshot();
      return c.json({
        distributions: batch.distributions,
        batchId: batch.batchId,
        refreshedAt: batch.refreshedAt,
        refreshIntervalMs: batch.refreshIntervalMs,
        stale: batch.stale,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('Excel') || message.includes('excel') || message.includes('xlsx') || message.includes('工作表')) {
        const res: ErrorResponse = { code: 'EXCEL_READ_FAILED', message: `商机数据源读取失败: ${message}` };
        return c.json(res, 500);
      }
      const res: ErrorResponse = { code: 'INTERNAL_ERROR', message: '商机数据读取失败' };
      return c.json(res, 500);
    }
  });

  // GET /api/opportunities/stats/agents — Agent 场景统计
  app.get('/api/opportunities/stats/agents', async (c) => {
    try {
      const batch = await snapshot.getSnapshot();
      return c.json({
        agents: batch.agents,
        batchId: batch.batchId,
        refreshedAt: batch.refreshedAt,
        refreshIntervalMs: batch.refreshIntervalMs,
        stale: batch.stale,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('Excel') || message.includes('excel') || message.includes('xlsx') || message.includes('工作表')) {
        const res: ErrorResponse = { code: 'EXCEL_READ_FAILED', message: `商机数据源读取失败: ${message}` };
        return c.json(res, 500);
      }
      const res: ErrorResponse = { code: 'INTERNAL_ERROR', message: '商机数据读取失败' };
      return c.json(res, 500);
    }
  });

  return app;
}
