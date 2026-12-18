/**
 * 知识库路由。
 *
 * - GET /api/kb/categories   — 分类列表
 * - GET /api/kb/entries      — 条目列表（支持 category_id 筛选 + limit）
 * - GET /api/kb/entries/:id  — 单个条目详情
 */

import { Hono } from 'hono';
import { store } from '../store/json-store.js';
import { parseLimit, parseCategoryId } from '../lib/validate.js';
import { errorResponse, ApiError } from '../lib/errors.js';

export const kbRoutes = new Hono();

/** GET /api/kb/categories — 返回知识库分类列表 */
kbRoutes.get('/categories', (c) => {
  try {
    const items = store.getCollection('kbCategories').slice();
    return c.json({ items });
  } catch (err) {
    return errorResponse(c, 'INTERNAL_ERROR', '服务端内部错误');
  }
});

/** GET /api/kb/entries — 按 created_at 倒序返回条目列表，支持 category_id 筛选 + limit */
kbRoutes.get('/entries', (c) => {
  try {
    const limit = parseLimit(c.req.query('limit'));
    const categoryId = parseCategoryId(c.req.query('category_id'));

    let items = store.getCollection('kbEntries').slice();

    if (categoryId) {
      items = items.filter((entry) => entry.category_id === categoryId);
    }

    items = items
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .slice(0, limit);

    return c.json({ items });
  } catch (err) {
    if (err instanceof ApiError) return errorResponse(c, err.code, err.message);
    return errorResponse(c, 'INTERNAL_ERROR', '服务端内部错误');
  }
});

/** GET /api/kb/entries/:id — 返回单个条目详情 */
kbRoutes.get('/entries/:id', (c) => {
  try {
    const id = c.req.param('id');
    const item = store.findById('kbEntries', id);
    if (!item) {
      return errorResponse(c, 'NOT_FOUND', '知识条目不存在');
    }
    return c.json(item);
  } catch (err) {
    return errorResponse(c, 'INTERNAL_ERROR', '服务端内部错误');
  }
});
