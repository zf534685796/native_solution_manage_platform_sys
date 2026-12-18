// 统一配置 — 合并商机模块（wi-t1000040）与周报模块（wi-t1000042）的配置项
// 从环境变量读取，提供默认值

import path from 'node:path';
import fs from 'node:fs';

export interface AppConfig {
  // 商机模块配置
  port: number;
  dbPath: string;
  excelPath: string;
  projectFolderPath: string;
  workspaceMemberSource: 'local' | 'api';
  workspaceMemberConfig: string;
  // 周报模块配置
  dataSourceDir: string;
  refreshIntervalMs: number;
}

function env(key: string, fallback = ''): string {
  const val = process.env[key];
  return val !== undefined && val !== '' ? val : fallback;
}

export function loadConfig(): AppConfig {
  // 商机模块配置
  const port = parseInt(env('PORT', '3000'), 10) || 3000;
  const dbPath = env('DB_PATH', path.resolve(process.cwd(), 'data', 'key-opportunity.db'));
  const excelPath = env('EXCEL_PATH', '');
  const projectFolderPath = env('PROJECT_FOLDER_PATH', '');
  const workspaceMemberSource = env('WORKSPACE_MEMBER_SOURCE', 'local') as 'local' | 'api';
  const workspaceMemberConfig = env('WORKSPACE_MEMBER_CONFIG', '');

  // 周报模块配置
  const dataSourceDir = env(
    'DATA_SOURCE_DIR',
    'D:\\【04】2027年管理例行事项\\2026年12月重点跟进项目',
  );
  const refreshIntervalMs = parseInt(env('REFRESH_INTERVAL_MS', '1800000'), 10) || 1800000;

  return {
    port,
    dbPath,
    excelPath,
    projectFolderPath,
    workspaceMemberSource,
    workspaceMemberConfig,
    dataSourceDir,
    refreshIntervalMs,
  };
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
