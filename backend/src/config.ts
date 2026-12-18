// 应用配置 — 从环境变量读取，提供默认值

import path from 'node:path';
import fs from 'node:fs';

export interface AppConfig {
  port: number;
  dbPath: string;
  excelPath: string;
  projectFolderPath: string;
  workspaceMemberSource: 'local' | 'api';
  workspaceMemberConfig: string;
}

function env(key: string, fallback = ''): string {
  const val = process.env[key];
  return val !== undefined && val !== '' ? val : fallback;
}

export function loadConfig(): AppConfig {
  const port = parseInt(env('PORT', '3000'), 10) || 3000;
  const dbPath = env('DB_PATH', path.resolve(process.cwd(), 'data', 'key-opportunity.db'));
  const excelPath = env('EXCEL_PATH', '');
  const projectFolderPath = env('PROJECT_FOLDER_PATH', '');
  const workspaceMemberSource = env('WORKSPACE_MEMBER_SOURCE', 'local') as 'local' | 'api';
  const workspaceMemberConfig = env('WORKSPACE_MEMBER_CONFIG', '');

  return { port, dbPath, excelPath, projectFolderPath, workspaceMemberSource, workspaceMemberConfig };
}

/** 固定三人 — 规则1筛选中始终包含 */
export const FIXED_MEMBERS = ['张飞', '李志强', '齐欢欢'];

/** 风险事项最大字符数 */
export const RISK_CONTENT_MAX_LENGTH = 200;

/** 前端静态文件构建产物目录 */
export const FRONTEND_DIST_DIR = path.resolve(process.cwd(), 'dist');

/** 数据库迁移文件目录 */
export const MIGRATIONS_DIR = path.resolve(process.cwd(), 'migrations');

/** 确保目录存在 */
export function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}
