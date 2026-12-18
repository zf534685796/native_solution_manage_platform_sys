import { Hono } from 'hono';

const startTime = Date.now();

export function createHealthRoute(port: number): Hono {
  const app = new Hono();

  app.get('/api/health', (c) => {
    return c.json({
      status: 'ok',
      uptimeMs: Date.now() - startTime,
      port,
    });
  });

  return app;
}
