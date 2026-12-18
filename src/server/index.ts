import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = 'localhost';
const PROTOCOL = 'HTTP';
const BASE_PATH = '/';

const app = new Hono();

// --- 健康检查 ---
app.get('/health', (c) => {
  return c.json({ status: 'ok' });
});

// --- 服务状态 API ---
app.get('/api/status', (c) => {
  return c.json({
    status: 'running',
    url: `http://${HOST}:${PORT}`,
    protocol: PROTOCOL,
    port: PORT,
    basePath: BASE_PATH,
  });
});

// --- 静态资源托管（dist/public） ---
app.use('/*', serveStatic({ root: './dist/public' }));

// --- SPA 入口兜底：非 API/静态资源请求返回 index.html ---
app.get('/*', async (c) => {
  try {
    const indexPath = join(process.cwd(), 'dist/public/index.html');
    const html = await readFile(indexPath, 'utf-8');
    return c.html(html);
  } catch {
    return c.text('前端构建产物未找到，请先执行 npm run build。', 404, {
      'Content-Type': 'text/plain; charset=utf-8',
    });
  }
});

// --- 启动流程 ---
console.log('[启动中] 正在启动系统服务...');
console.log(`[启动中] 端口: ${PORT}`);

const server = serve(
  {
    fetch: app.fetch,
    port: PORT,
  },
  () => {
    console.log('[成功] 系统服务已启动');
    console.log(`可访问地址: http://${HOST}:${PORT}`);
    console.log(`访问方式: ${PROTOCOL} 协议, 端口 ${PORT}, 基础路径 ${BASE_PATH}`);
  },
);

server.on('error', (err: NodeJS.ErrnoException) => {
  console.log('[失败] 系统服务启动失败');
  console.log(`失败原因: ${err.message}`);
  process.exit(1);
});

export default app;
