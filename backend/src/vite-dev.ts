/**
 * Vite 开发服务器中间件集成 — 将 Vite dev server 嵌入 Hono 后端。
 *
 * 开发模式下，后端在 3000 端口同时提供：
 *   - /api/* 路由（Hono 处理）
 *   - 前端模块与 HMR（Vite 中间件处理）
 *
 * 这样无需 Vite 独立端口，统一通过 http://localhost:3000/ 访问全部功能。
 */

import type { Context, Next } from 'hono';
import type { ViteDevServer } from 'vite';

let viteServer: ViteDevServer | null = null;

/**
 * 懒加载创建 Vite dev server（middleware 模式）。
 * 仅在开发模式首次调用时创建，后续复用同一实例。
 */
export async function getViteServer(): Promise<ViteDevServer> {
  if (viteServer) return viteServer;

  const { createServer } = await import('vite');
  viteServer = await createServer({
    server: { middlewareMode: true },
    appType: 'spa',
    root: process.cwd(),
    optimizeDeps: {
      include: ['react', 'react-dom', 'antd', 'echarts', 'echarts-for-react'],
    },
  });
  return viteServer;
}

/**
 * 创建 Hono 中间件，将非 /api 请求委托给 Vite dev server 处理。
 *
 * Vite 的 connect 中间件直接操作 Node.js 的 IncomingMessage / ServerResponse，
 * 通过 @hono/node-server 的 c.env 获取原始请求/响应对象。
 */
export function createViteMiddleware(vite: ViteDevServer) {
  return async (c: Context, next: Next) => {
    // API 路由由 Hono 处理，不走 Vite
    if (c.req.path.startsWith('/api')) {
      return next();
    }

    // 从 Hono 上下文获取 Node.js 原始请求与响应
    const env = c.env as { incoming: any; outgoing: any };
    const req = env.incoming;
    const res = env.outgoing;

    if (!req || !res) {
      return next();
    }

    // 委托给 Vite 中间件处理（HMR、模块编译、index.html 等）
    return new Promise<void>((resolve) => {
      vite.middlewares(req, res, () => {
        // Vite 未处理的请求继续 Hono 链
        resolve(next());
      });
    });
  };
}
