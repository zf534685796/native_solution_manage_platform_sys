// 配置：端口、数据源路径、刷新频率、团队成员
import { existsSync } from 'node:fs';

const D = new Date();

// 数据源目录候选（用户指定 【04】，实际数据在 【06】，双路径兜底）
const SOURCE_DIR_CANDIDATES = [
  'D:\\【06】2027年管理例行事项\\2026年12月重点跟进项目',
  'D:\\【04】2027年管理例行事项\\2026年12月重点跟进项目',
];

function resolveSourceDir() {
  for (const p of SOURCE_DIR_CANDIDATES) {
    if (existsSync(p)) return p;
  }
  return SOURCE_DIR_CANDIDATES[0];
}

// 本空间所有成员（原生平台方案组核心成员，PPT「2027经营策略」FDE顾问列）
export const TEAM_MEMBERS = [
  { name: '张飞', role: '总部FDE / 方案组负责人', is_core: 1 },
  { name: '李志强', role: '总部FDE', is_core: 1 },
  { name: '齐欢欢', role: '总部FDE', is_core: 1 },
];

export const TEAM_MEMBER_NAMES = TEAM_MEMBERS.map((m) => m.name);

export const config = {
  port: Number(process.env.PORT || 8787),
  sourceDir: process.env.SOURCE_DIR || resolveSourceDir(),
  excelFile: 'FDE客户名单盘点.xlsx',
  excelSheet: '原型客户名单',
  dbPath: process.env.DB_PATH || 'server/data/platform.db',
  // 刷新频率（毫秒）
  refreshOpportunitiesMs: 5 * 60 * 1000,   // 5 分钟
  refreshWeeklyMs: 30 * 60 * 1000,         // 30 分钟
  // 风险事项长度上限
  riskNoteMaxLength: 200,
  // 对外访问可选访问码（为空则不启用）
  accessCode: process.env.APP_ACCESS_CODE || '',
  buildYear: D.getFullYear(),
};

export function describeSource() {
  return {
    resolvedDir: config.sourceDir,
    candidates: SOURCE_DIR_CANDIDATES,
    exists: existsSync(config.sourceDir),
    excelFile: config.excelFile,
    sheet: config.excelSheet,
    teamMembers: TEAM_MEMBER_NAMES,
  };
}
