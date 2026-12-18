/**
 * 数据看板路由。
 *
 * - GET /api/dashboard/stats — 聚合各模块计数 + 自定义指标
 */

import { Hono } from 'hono';
import { store } from '../store/json-store.js';
import { errorResponse } from '../lib/errors.js';

export const dashboardRoutes = new Hono();

/** GET /api/dashboard/stats — 返回看板统计数据 */
dashboardRoutes.get('/stats', (c) => {
  try {
    const summary = {
      announcement_count: store.getCollection('announcements').length,
      document_count: store.getCollection('documents').length,
      kb_entry_count: store.getCollection('kbEntries').length,
      kb_category_count: store.getCollection('kbCategories').length,
    };

    const metrics = store.getCollection('dashboardMetrics').slice();

    return c.json({ summary, metrics });
  } catch (err) {
    return errorResponse(c, 'INTERNAL_ERROR', '服务端内部错误');
  }
});
