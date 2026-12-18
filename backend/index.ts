// 后端服务入口
// API 端点 + 静态文件托管
// 使用 Node.js 内置 http 模块，兼容性更好
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DATA_SOURCE_DIR, PORT } from './config.js';
import { initCache, triggerRefresh, getCachedData } from './services/cache.js';
import type { RefreshResponse } from './types.js';

// 初始化缓存与刷新调度器
initCache(DATA_SOURCE_DIR);

// 前端构建产物目录
const frontendDist = path.resolve(process.cwd(), 'frontend', 'dist');

/**
 * 发送 JSON 响应。
 */
function sendJson(
  res: import('node:http').ServerResponse,
  data: unknown,
  status = 200,
): void {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

/**
 * 发送静态文件。
 */
function sendStaticFile(
  res: import('node:http').ServerResponse,
  filePath: string,
): void {
  try {
    const content = readFileSync(filePath);
    const ext = path.extname(filePath);
    const contentType =
      ext === '.js'
        ? 'application/javascript'
        : ext === '.css'
          ? 'text/css'
          : ext === '.svg'
            ? 'image/svg+xml'
            : ext === '.png'
              ? 'image/png'
              : ext === '.ico'
                ? 'image/x-icon'
                : ext === '.html'
                  ? 'text/html; charset=utf-8'
                  : 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': content.length,
    });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}

// 创建 HTTP 服务
const server = createServer((req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;
  const method = req.method || 'GET';

  // CORS 支持（开发模式）
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // API: GET /api/weekly-report
  if (method === 'GET' && pathname === '/api/weekly-report') {
    const data = getCachedData();
    sendJson(res, data);
    return;
  }

  // API: POST /api/test/refresh (测试专用)
  if (method === 'POST' && pathname === '/api/test/refresh') {
    const result = triggerRefresh(DATA_SOURCE_DIR);
    const response: RefreshResponse = {
      success: result.success,
      lastUpdated: result.lastUpdated,
      dataStale: result.dataStale,
    };
    sendJson(res, response);
    return;
  }

  // 其他 /api/ 路径 → 404
  if (pathname.startsWith('/api/')) {
    sendJson(
      res,
      { error: 'INTERNAL_ERROR', message: 'Not found' },
      404,
    );
    return;
  }

  // 静态文件托管：生产环境托管前端构建产物
  if (existsSync(frontendDist)) {
    if (pathname.startsWith('/assets/')) {
      const filePath = path.join(frontendDist, pathname);
      sendStaticFile(res, filePath);
      return;
    }
    // SPA 回退：所有非 API 请求返回 index.html
    const indexPath = path.join(frontendDist, 'index.html');
    sendStaticFile(res, indexPath);
    return;
  }

  // 无前端构建产物时返回提示
  if (pathname === '/' || pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(
      '<html><body><h1>后端服务运行中</h1><p>前端未构建，请运行 npm run build</p></body></html>',
    );
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
