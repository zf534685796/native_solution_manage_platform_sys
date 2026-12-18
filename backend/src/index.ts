// 启动入口 — 端口占用检测、启动信息输出、健康检查路由注册、SPA 静态托管
// 以 technical-contract.md §6 为准

import { serve } from '@hono/node-server';
import { existsSync } from 'node:fs';
import { createApp } from './app';

// 启动监听并等待 listening/error：端口占用等监听失败不会走同步异常
async function listen(fetch: Parameters<typeof serve>[0]['fetch'], port: number): Promise<void> {
  const server = serve({ fetch, port });
  await new Promise<void>((resolve, reject) => {
    server.once('listening', () => resolve());
    server.once('error', (err: Error) => reject(err));
  });
}

async function main() {
  const { app, context } = createApp();
  const { config, warnings } = context;

  // 检查 Excel 数据源
  if (!existsSync(config.excelPath)) {
    warnings.push(`商机数据源不存在: ${config.excelPath}`);
  }

  // 输出启动信息
  const port = config.port;

  // 监听失败（如端口占用）通过 server 的 error 事件异步报告，需显式等待 listening/error
  try {
    await listen(app.fetch, port);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes('EADDRINUSE') || message.includes('already in use') || message.includes('listen')) {
      console.error(`端口 ${port} 已被占用，无法启动`);
      console.error(`原因: ${message}`);
      process.exit(1);
    }
    console.error(`启动失败: ${message}`);
    process.exit(1);
  }

  // 启动成功输出
  console.log('原生平台方案组综合管理平台已启动');
  console.log(`访问地址: http://localhost:${port}/`);
  console.log(`访问方式: HTTP，端口 ${port}，基础路径 /`);
  console.log(`健康检查: http://localhost:${port}/api/health`);
  console.log(`商机数据源: ${config.excelPath}`);
  console.log(`周报数据源: ${config.dataSourceDir}`);
  console.log(`门户数据目录: ${config.portalDataDir}`);

  // 警告输出
  for (const w of warnings) {
    console.warn(`[警告] ${w}`);
  }
}

main().catch((err) => {
  console.error(`数据库初始化失败: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
