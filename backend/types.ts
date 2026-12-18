// 后端类型定义
// 基于 docs/wi-t1000042/technical-contract.md 与 architecture-baseline.md

/** 周报行项 */
export interface WeeklyReportItem {
  seq: number;
  projectName: string;
  organization: string;
  includesLingeeAI: string;
  salesPerson: string;
  fdeConsultants: string;
  weeklyProgress: string;
  riskFocus: string;
  nextWeekPlan: string;
}

/** 周报数据 */
export interface WeeklyReportData {
  weekRange: { start: string; end: string };
  items: WeeklyReportItem[];
  lastUpdated: string;
  dataStale: boolean;
}

/** 项目目录信息 */
export interface ProjectDirectory {
  dirSeq: number;
  rawDirName: string;
  projectName: string;
  dirPath: string;
}

/** 进展解析结果 */
export interface ProgressParseResult {
  weeklyProgress: string;
  riskFocus: string;
  nextWeekPlan: string;
  hasProgress: boolean;
  rawText: string;
}

/** 客户记录 */
export interface CustomerRecord {
  customerName: string;
  organization: string;
  sales: string;
  orgFde: string;
  hqFde: string;
}

/** 匹配结果 */
export interface MatchResult {
  organization: string;
  salesPerson: string;
  fdeConsultants: string;
  matched: boolean;
  customerRecord: CustomerRecord | null;
}

/** 刷新响应 */
export interface RefreshResponse {
  success: boolean;
  lastUpdated: string;
  dataStale: boolean;
}
