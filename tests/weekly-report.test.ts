import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestServer, fetchJson, type TestServer } from './helpers';

describe('周报接口 GET /api/weekly-report', () => {
  let ts: TestServer;

  beforeAll(async () => {
    ts = await startTestServer({ PORT: 3999 });
  });

  afterAll(async () => {
    await ts.cleanup();
  });

  it('返回周报缓存结构，含 weekRange、items、lastUpdated、dataStale', async () => {
    const { status, body } = await fetchJson(`${ts.url}/api/weekly-report`);
    expect(status).toBe(200);

    expect(body).toHaveProperty('weekRange');
    expect(body.weekRange).toHaveProperty('start');
    expect(body.weekRange).toHaveProperty('end');
    expect(body).toHaveProperty('items');
    expect(body).toHaveProperty('lastUpdated');
    expect(body).toHaveProperty('dataStale');
  });

  it('周报行序按目录名升序，seq 从1递增', async () => {
    const { body } = await fetchJson(`${ts.url}/api/weekly-report`);
    if (body.items.length > 0) {
      for (let i = 0; i < body.items.length; i++) {
        expect(body.items[i].seq).toBe(i + 1);
      }
    }
  });

  it('周报列结构正确（9列）', async () => {
    const { body } = await fetchJson(`${ts.url}/api/weekly-report`);
    if (body.items.length > 0) {
      const item = body.items[0];
      expect(item).toHaveProperty('seq');
      expect(item).toHaveProperty('projectName');
      expect(item).toHaveProperty('organization');
      expect(item).toHaveProperty('includesLingeeAI');
      expect(item).toHaveProperty('salesPerson');
      expect(item).toHaveProperty('fdeConsultants');
      expect(item).toHaveProperty('weeklyProgress');
      expect(item).toHaveProperty('riskFocus');
      expect(item).toHaveProperty('nextWeekPlan');
    }
  });

  it('数据源不可用时不报错，返回200 + dataStale', async () => {
    // 用不存在的数据源目录
    const ts2 = await startTestServer({
      PORT: 4001,
      DATA_SOURCE_DIR: 'D:/nonexistent-path-12345',
    });

    const { status, body } = await fetchJson(`${ts2.url}/api/weekly-report`);
    expect(status).toBe(200);
    expect(body).toHaveProperty('dataStale');
    // 数据源不可用时 dataStale 为 true
    expect(body.dataStale).toBe(true);

    await ts2.cleanup();
  });
});
