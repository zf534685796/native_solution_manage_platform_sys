// 统一配置与默认值
// 所有环境变量读取与默认值集中在此，以 technical-contract.md §1.8 与 architecture-baseline.md §1.8 为准

import { resolve } from 'node:path';

// 服务始终从仓库根目录启动，process.cwd() 即仓库根
const repoRoot = resolve(process.cwd());

export interface AppConfig {
  port: number;
  excelPath: string;
  projectFolderPath: string;
  dataSourceDir: string;
  dbPath: string;
  portalDataDir: string;
  workspaceMemberSource: 'local' | 'api';
  workspaceMemberConfig: string;
  refreshIntervalMs: number;
  opportunityRefreshMs: number;
  enableTestControls: boolean;
}

const DEFAULT_EXCEL_PATH = String.raw`D:\【04】2027年管理例行事项\2026年12月重点跟进项目\FDE客户名单盘点.xlsx`;
const DEFAULT_PROJECT_FOLDER = String.raw`D:\【04】2027年管理例行事项\2026年12月重点跟进项目`;

function envString(key: string, fallback: string): string {
  const v = process.env[key];
  return v !== undefined && v !== '' ? v : fallback;
}

function envInt(key: string, fallback: number): number {
  const v = process.env[key];
  if (v === undefined || v === '') return fallback;
  const n = Number.parseInt(v, 10);
  return Number.isNaN(n) ? fallback : n;
}

function envBool(key: string, fallback: boolean): boolean {
  const v = process.env[key];
  if (v === undefined || v === '') return fallback;
  return v === '1' || v === 'true';
}

export function loadConfig(): AppConfig {
  const port = envInt('PORT', 3999);
  const excelPath = envString('EXCEL_PATH', DEFAULT_EXCEL_PATH);
  const projectFolderPath = envString('PROJECT_FOLDER_PATH', DEFAULT_PROJECT_FOLDER);
  const dataSourceDir = envString('DATA_SOURCE_DIR', DEFAULT_PROJECT_FOLDER);
  const dbPath = resolve(repoRoot, envString('DB_PATH', 'data/key-opportunity.db'));
  const portalDataDir = resolve(repoRoot, envString('PORTAL_DATA_DIR', 'data/portal'));
  const workspaceMemberSource = envString('WORKSPACE_MEMBER_SOURCE', 'local') as 'local' | 'api';
  const workspaceMemberConfig = envString('WORKSPACE_MEMBER_CONFIG', '');
  const refreshIntervalMs = envInt('REFRESH_INTERVAL_MS', 1800000);
  const opportunityRefreshMs = envInt('OPPORTUNITY_REFRESH_MS', 300000);
  const enableTestControls = envBool('ENABLE_TEST_CONTROLS', false);

  return {
    port,
    excelPath,
    projectFolderPath,
    dataSourceDir,
    dbPath,
    portalDataDir,
    workspaceMemberSource,
    workspaceMemberConfig,
    refreshIntervalMs,
    opportunityRefreshMs,
    enableTestControls,
  };
}
