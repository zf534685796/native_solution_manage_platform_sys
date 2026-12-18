import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestServer, fetchJson, type TestServer } from './helpers';

describe('商机接口', () => {
  let ts: TestServer;

  beforeAll(async () => {
    ts = await startTestServer({ PORT: 3999 });
  });

  afterAll(async () => {
    await ts.cleanup();
  });

  describe('GET /api/opportunities', () => {
    it('返回商机列表，字段完整且包含 orgName', async () => {
      const { status, body } = await fetchJson(`${ts.url}/api/opportunities`);
      expect(status).toBe(200);

      expect(body.items).toBeInstanceOf(Array);
      expect(body.items.length).toBeGreaterThan(0);

      const item = body.items[0];
      // 验证字段存在
      expect(item).toHaveProperty('customerName');
      expect(item).toHaveProperty('projectName');
      expect(item).toHaveProperty('orgName');
      expect(item).toHaveProperty('budgetRange');
      expect(item).toHaveProperty('salesContact');
      expect(item).toHaveProperty('fdeContact');
      expect(item).toHaveProperty('hqFdeOwner');
      expect(item).toHaveProperty('status');
      expect(item).toHaveProperty('agentHighlights');
      expect(item).toHaveProperty('riskContent');

      // riskContent 无记录为空字符串
      expect(typeof item.riskContent).toBe('string');
    });

    it('orgName 为 string 或 null', async () => {
      const { body } = await fetchJson(`${ts.url}/api/opportunities`);
      for (const item of body.items) {
        expect(item.orgName === null || typeof item.orgName === 'string').toBe(true);
      }
    });

    it('集合 B 独有项目字段为空字符串', async () => {
      const { body } = await fetchJson(`${ts.url}/api/opportunities`);
      // 查找 customerName 为空的项目（集合 B 独有）
      const setBOnly = body.items.filter((i: any) => i.customerName === '');
      if (setBOnly.length > 0) {
        const item = setBOnly[0];
        expect(item.projectName).not.toBe('');
        expect(item.budgetRange).toBe('');
        expect(item.salesContact).toBe('');
        expect(item.fdeContact).toBe('');
        expect(item.hqFdeOwner).toBe('');
        expect(item.orgName).toBe(null);
        expect(item.status).toBe('');
        expect(item.agentHighlights).toBe('');
      }
    });

    it('返回批次元信息 batchId、refreshedAt、refreshIntervalMs、stale', async () => {
      const { body } = await fetchJson(`${ts.url}/api/opportunities`);
      expect(body.batchId).toBeTruthy();
      expect(body.refreshedAt).toBeTruthy();
      expect(body.refreshIntervalMs).toBe(300000);
      expect(typeof body.stale).toBe('boolean');
    });

    it('同客户+项目不重复', async () => {
      const { body } = await fetchJson(`${ts.url}/api/opportunities`);
      const keys = body.items.map((i: any) => `${i.customerName}||${i.projectName}`);
      const unique = new Set(keys);
      expect(unique.size).toBe(keys.length);
    });
  });

  describe('PUT /api/opportunities/risk', () => {
    it('保存风险事项并读回', async () => {
      // 先获取一个商机
      const { body: listBody } = await fetchJson(`${ts.url}/api/opportunities`);
      const item = listBody.items[0];

      // 保存风险事项
      const riskText = '预算审批延迟，需跟进';
      const saveRes = await fetchJson(`${ts.url}/api/opportunities/risk`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: item.customerName,
          projectName: item.projectName,
          riskContent: riskText,
        }),
      });

      expect(saveRes.status).toBe(200);
      expect(saveRes.body.riskContent).toBe(riskText);
      expect(saveRes.body.updatedAt).toBeTruthy();

      // 读回验证
      const { body: reread } = await fetchJson(`${ts.url}/api/opportunities`);
      const saved = reread.items.find(
        (i: any) => i.customerName === item.customerName && i.projectName === item.projectName,
      );
      expect(saved.riskContent).toBe(riskText);
    });

    it('空字符串清空风险事项', async () => {
      const { body: listBody } = await fetchJson(`${ts.url}/api/opportunities`);
      const item = listBody.items[0];

      const saveRes = await fetchJson(`${ts.url}/api/opportunities/risk`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: item.customerName,
          projectName: item.projectName,
          riskContent: '',
        }),
      });

      expect(saveRes.status).toBe(200);
      expect(saveRes.body.riskContent).toBe('');
    });

    it('超过200字符返回400', async () => {
      const { body: listBody } = await fetchJson(`${ts.url}/api/opportunities`);
      const item = listBody.items[0];

      const longText = '风'.repeat(201);
      const res = await fetchJson(`${ts.url}/api/opportunities/risk`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: item.customerName,
          projectName: item.projectName,
          riskContent: longText,
        }),
      });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('RISK_CONTENT_TOO_LONG');
    });

    it('projectName 为空返回400', async () => {
      const res = await fetchJson(`${ts.url}/api/opportunities/risk`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'test',
          projectName: '',
          riskContent: 'test',
        }),
      });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('MISSING_REQUIRED_FIELD');
    });
  });

  describe('统计接口批次一致性', () => {
    it('三个接口返回相同 batchId', async () => {
      const list = await fetchJson(`${ts.url}/api/opportunities`);
      const status = await fetchJson(`${ts.url}/api/opportunities/stats/status`);
      const agents = await fetchJson(`${ts.url}/api/opportunities/stats/agents`);

      expect(list.body.batchId).toBe(status.body.batchId);
      expect(status.body.batchId).toBe(agents.body.batchId);
    });

    it('状态分布与列表行数一致', async () => {
      const list = await fetchJson(`${ts.url}/api/opportunities`);
      const status = await fetchJson(`${ts.url}/api/opportunities/stats/status`);

      const totalInDist = status.body.distributions.reduce(
        (sum: number, d: any) => sum + d.count,
        0,
      );
      expect(totalInDist).toBe(list.body.items.length);
    });

    it('状态分布字段结构正确', async () => {
      const { body } = await fetchJson(`${ts.url}/api/opportunities/stats/status`);
      expect(body.distributions).toBeInstanceOf(Array);
      if (body.distributions.length > 0) {
        const d = body.distributions[0];
        expect(d).toHaveProperty('status');
        expect(d).toHaveProperty('count');
        expect(d).toHaveProperty('projects');
        expect(d.projects).toBeInstanceOf(Array);
      }
    });

    it('Agent 统计字段结构正确', async () => {
      const { body } = await fetchJson(`${ts.url}/api/opportunities/stats/agents`);
      expect(body.agents).toBeInstanceOf(Array);
      if (body.agents.length > 0) {
        const a = body.agents[0];
        expect(a).toHaveProperty('agentName');
        expect(a).toHaveProperty('count');
      }
    });
  });
});
