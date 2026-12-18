/**
 * 公告路由。
 *
 * - GET /api/announcements       — 公告列表（支持 limit，默认 20，最大 100）
 * - GET /api/announcements/:id   — 单个公告详情
 */

import { Hono } from 'hono';
import { store } from '../store/json-store.js';
import { parseLimit } from '../lib/validate.js';
import { errorResponse, ApiError } from '../lib/errors.js';

export const announcementsRoutes = new Hono();

/** GET /api/announcements — 按 created_at 倒序返回公告列表 */
announcementsRoutes.get('/', (c) => {
  try {
    const limit = parseLimit(c.req.query('limit'));
    const items = store
      .getCollection('announcements')
      .slice()
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .slice(0, limit);
    return c.json({ items });
  } catch (err) {
    if (err instanceof ApiError) return errorResponse(c, err.code, err.message);
    return errorResponse(c, 'INTERNAL_ERROR', '服务端内部错误');
  }
});

/** GET /api/announcements/:id — 返回单个公告详情 */
announcementsRoutes.get('/:id', (c) => {
  try {
    const id = c.req.param('id');
    const item = store.findById('announcements', id);
    if (!item) {
      return errorResponse(c, 'NOT_FOUND', '公告不存在');
    }
    return c.json(item);
  } catch (err) {
    return errorResponse(c, 'INTERNAL_ERROR', '服务端内部错误');
  }
});
