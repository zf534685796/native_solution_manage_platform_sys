import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestServer, fetchJson, type TestServer } from './helpers';

describe('健康检查 GET /api/health', () => {
  let ts: TestServer;

  beforeAll(async () => {
    ts = await startTestServer({ PORT: 3999 });
  });

  afterAll(async () => {
    await ts.cleanup();
  });

  it('返回 status=ok、port=3999、uptimeMs>0', async () => {
    const { status, body } = await fetchJson(`${ts.url}/api/health`);
    expect(status).toBe(200);
    expect(body.status).toBe('ok');
    expect(body.port).toBe(3999);
    expect(body.uptimeMs).toBeGreaterThan(0);
  });
});
