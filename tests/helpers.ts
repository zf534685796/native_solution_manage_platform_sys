// 测试辅助 — 启动应用实例并返回基础 URL
// 测试使用 ENABLE_TEST_CONTROLS=1 以便触发即时刷新

import { serve } from '@hono/node-server';
import type { Server } from 'node:http';
import { createApp } from '../backend/src/app';
import { loadConfig } from '../backend/src/config';
import { resolve } from 'node:path';
import { mkdirSync, rmSync } from 'node:fs';

export interface TestServer {
  url: string;
  server: ReturnType<typeof serve>;
  cleanup: () => Promise<void>;
}

export async function startTestServer(overrides?: Record<string, string | number | boolean>): Promise<TestServer> {
  // 使用唯一临时数据库
  const tmpDir = resolve(process.cwd(), '.test-tmp');
  mkdirSync(tmpDir, { recursive: true });
  const dbPath = resolve(tmpDir, `test-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);

  // 保存原始环境变量
  const originalEnv: Record<string, string | undefined> = {};
  const envKeys = ['PORT', 'DB_PATH', 'ENABLE_TEST_CONTROLS', 'EXCEL_PATH', 'PROJECT_FOLDER_PATH', 'DATA_SOURCE_DIR', 'PORTAL_DATA_DIR'];
  for (const key of envKeys) {
    originalEnv[key] = process.env[key];
  }

  // 设置测试环境
  process.env.DB_PATH = dbPath;
  process.env.ENABLE_TEST_CONTROLS = '1';
  if (overrides) {
    for (const [k, v] of Object.entries(overrides)) {
      process.env[k] = String(v);
    }
  }

  const config = loadConfig();
  const { app, context } = createApp(config);

  const port = config.port;
  const server = await serve({
    fetch: app.fetch,
    port,
  });

  const url = `http://localhost:${port}`;

  const cleanup = async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    // 恢复环境变量
    for (const [key, val] of Object.entries(originalEnv)) {
      if (val === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = val;
      }
    }
    // 清理临时数据库
    try {
      rmSync(dbPath, { force: true });
    } catch {
      // ignore
    }
  };

  return { url, server, cleanup };
}

export async function fetchJson(url: string, options?: RequestInit): Promise<{ status: number; body: any }> {
  const res = await fetch(url, options);
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}
