import { Hono } from 'hono';
import type { PortalStore, CollectionName } from '../services/portal/store';
import type { ErrorResponse } from '../types';

export function createPortalRoutes(store: PortalStore): Hono {
  const app = new Hono();

  function parseLimit(limitStr: string | undefined): number | undefined {
    if (limitStr === undefined) return undefined;
    const n = Number.parseInt(limitStr, 10);
    if (Number.isNaN(n) || n < 1) {
      throw new Error('INVALID_PARAMETER');
    }
    return Math.min(n, 100);
  }

  function notFound(): ErrorResponse {
    return { code: 'NOT_FOUND', message: '内容不存在或已删除' };
  }

  // GET /api/announcements — 公告列表
  app.get('/api/announcements', (c) => {
    try {
      const limit = parseLimit(c.req.query('limit'));
      const items = store.list('announcements', limit);
      return c.json({ items });
    } catch (err) {
      if (err instanceof Error && err.message === 'INVALID_PARAMETER') {
        const res: ErrorResponse = { code: 'INVALID_PARAMETER', message: 'limit 参数不合法' };
        return c.json(res, 400);
      }
      const res: ErrorResponse = { code: 'INTERNAL_ERROR', message: '公告列表读取失败' };
      return c.json(res, 500);
    }
  });

  // GET /api/announcements/:id — 公告详情
  app.get('/api/announcements/:id', (c) => {
    const item = store.findById('announcements', c.req.param('id'));
    if (!item) {
      return c.json(notFound(), 404);
    }
    return c.json(item);
  });

  // GET /api/documents — 文档列表
  app.get('/api/documents', (c) => {
    try {
      const limit = parseLimit(c.req.query('limit'));
      const items = store.list('documents', limit);
      return c.json({ items });
    } catch (err) {
      if (err instanceof Error && err.message === 'INVALID_PARAMETER') {
        const res: ErrorResponse = { code: 'INVALID_PARAMETER', message: 'limit 参数不合法' };
        return c.json(res, 400);
      }
      const res: ErrorResponse = { code: 'INTERNAL_ERROR', message: '文档列表读取失败' };
      return c.json(res, 500);
    }
  });

  // GET /api/documents/:id — 文档详情
  app.get('/api/documents/:id', (c) => {
    const item = store.findById('documents', c.req.param('id'));
    if (!item) {
      return c.json(notFound(), 404);
    }
    return c.json(item);
  });

  // GET /api/kb/categories — 知识库分类
  app.get('/api/kb/categories', (c) => {
    const items = store.list('kbCategories');
    return c.json({ items });
  });

  // GET /api/kb/entries — 知识条目列表（支持 category_id 筛选）
  app.get('/api/kb/entries', (c) => {
    try {
      const categoryId = c.req.query('category_id');
      const limit = parseLimit(c.req.query('limit'));

      // 校验 category_id（如果提供但不存在于分类列表中）
      if (categoryId) {
        const cat = store.findById('kbCategories', categoryId);
        if (!cat) {
          const res: ErrorResponse = { code: 'INVALID_PARAMETER', message: 'category_id 不存在' };
          return c.json(res, 400);
        }
      }

      let items = store.listEntries(categoryId);
      if (limit !== undefined && limit > 0) {
        items = items.slice(0, limit);
      }
      return c.json({ items });
    } catch (err) {
      if (err instanceof Error && err.message === 'INVALID_PARAMETER') {
        const res: ErrorResponse = { code: 'INVALID_PARAMETER', message: '参数不合法' };
        return c.json(res, 400);
      }
      const res: ErrorResponse = { code: 'INTERNAL_ERROR', message: '知识条目列表读取失败' };
      return c.json(res, 500);
    }
  });

  // GET /api/kb/entries/:id — 知识条目详情
  app.get('/api/kb/entries/:id', (c) => {
    const item = store.findById('kbEntries', c.req.param('id'));
    if (!item) {
      return c.json(notFound(), 404);
    }
    return c.json(item);
  });

  // GET /api/dashboard/stats — 看板统计
  app.get('/api/dashboard/stats', (c) => {
    try {
      const stats = store.stats();
      return c.json(stats);
    } catch {
      const res: ErrorResponse = { code: 'INTERNAL_ERROR', message: '看板统计读取失败' };
      return c.json(res, 500);
    }
  });

  return app;
}
