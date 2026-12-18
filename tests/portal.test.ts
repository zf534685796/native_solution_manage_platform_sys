import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestServer, fetchJson, type TestServer } from './helpers';

describe('门户接口', () => {
  let ts: TestServer;

  beforeAll(async () => {
    ts = await startTestServer({ PORT: 3999 });
  });

  afterAll(async () => {
    await ts.cleanup();
  });

  describe('公告', () => {
    it('GET /api/announcements 返回列表', async () => {
      const { status, body } = await fetchJson(`${ts.url}/api/announcements`);
      expect(status).toBe(200);
      expect(body.items).toBeInstanceOf(Array);
      if (body.items.length > 0) {
        const item = body.items[0];
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('title');
        expect(item).toHaveProperty('content');
        expect(item).toHaveProperty('created_at');
        expect(item).toHaveProperty('updated_at');
      }
    });

    it('GET /api/announcements?limit=2 限制返回数量', async () => {
      const { body } = await fetchJson(`${ts.url}/api/announcements?limit=2`);
      expect(body.items.length).toBeLessThanOrEqual(2);
    });

    it('GET /api/announcements/:id 详情', async () => {
      const { body: list } = await fetchJson(`${ts.url}/api/announcements`);
      if (list.items.length > 0) {
        const id = list.items[0].id;
        const { status, body } = await fetchJson(`${ts.url}/api/announcements/${id}`);
        expect(status).toBe(200);
        expect(body.id).toBe(id);
      }
    });

    it('GET /api/announcements/:id 不存在返回404', async () => {
      const { status, body } = await fetchJson(`${ts.url}/api/announcements/nonexistent-id-12345`);
      expect(status).toBe(404);
      expect(body.code).toBe('NOT_FOUND');
    });
  });

  describe('文档', () => {
    it('GET /api/documents 返回列表', async () => {
      const { status, body } = await fetchJson(`${ts.url}/api/documents`);
      expect(status).toBe(200);
      expect(body.items).toBeInstanceOf(Array);
    });

    it('GET /api/documents/:id 不存在返回404', async () => {
      const { status, body } = await fetchJson(`${ts.url}/api/documents/nonexistent-id-12345`);
      expect(status).toBe(404);
      expect(body.code).toBe('NOT_FOUND');
    });
  });

  describe('知识库', () => {
    it('GET /api/kb/categories 返回分类列表', async () => {
      const { status, body } = await fetchJson(`${ts.url}/api/kb/categories`);
      expect(status).toBe(200);
      expect(body.items).toBeInstanceOf(Array);
    });

    it('GET /api/kb/entries 返回条目列表', async () => {
      const { status, body } = await fetchJson(`${ts.url}/api/kb/entries`);
      expect(status).toBe(200);
      expect(body.items).toBeInstanceOf(Array);
    });

    it('GET /api/kb/entries/:id 不存在返回404', async () => {
      const { status, body } = await fetchJson(`${ts.url}/api/kb/entries/nonexistent-id-12345`);
      expect(status).toBe(404);
      expect(body.code).toBe('NOT_FOUND');
    });
  });

  describe('看板', () => {
    it('GET /api/dashboard/stats 返回统计', async () => {
      const { status, body } = await fetchJson(`${ts.url}/api/dashboard/stats`);
      expect(status).toBe(200);
      expect(body).toHaveProperty('summary');
      expect(body.summary).toHaveProperty('announcement_count');
      expect(body.summary).toHaveProperty('document_count');
      expect(body.summary).toHaveProperty('kb_entry_count');
      expect(body.summary).toHaveProperty('kb_category_count');
      expect(body).toHaveProperty('metrics');
      expect(body.metrics).toBeInstanceOf(Array);
    });
  });

  describe('测试控制接口', () => {
    it('POST /api/test/opportunity-refresh 返回新批次', async () => {
      const { status, body } = await fetchJson(`${ts.url}/api/test/opportunity-refresh`, {
        method: 'POST',
      });
      expect(status).toBe(200);
      expect(body).toHaveProperty('batchId');
      expect(body).toHaveProperty('refreshedAt');
    });
  });
});
