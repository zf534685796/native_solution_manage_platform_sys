// 共享类型定义 — 合并商机模块（wi-t1000040）与周报模块（wi-t1000042）的类型

// ===== 商机模块类型（来源：wi-t1000040） =====

/** Excel 行结构（ExcelReader 输出） */
export interface ExcelRow {
  customerName: string;
  projectName: string;
  budgetRange: string;
  salesContact: string;
  fdeContact: string;
  hqFdeOwner: string;
  status: string;
  agentHighlights: string;
}

/** 文件夹扫描结果（FolderScanner 输出） */
export interface FolderProject {
  projectName: string;
}

/** 商机条目（API 响应，含风险事项） */
export interface OpportunityItem {
  customerName: string;
  projectName: string;
  budgetRange: string;
  salesContact: string;
  fdeContact: string;
  hqFdeOwner: string;
  status: string;
  agentHighlights: string;
  riskContent: string;
}

/** 状态分布统计（Tab 2） */
export interface StatusDistribution {
  status: string;
  count: number;
  projects: { customerName: string; projectName: string }[];
}

/** Agent 统计（Tab 3） */
export interface AgentStat {
  agentName: string;
  count: number;
}

/** 风险事项保存结果 */
export interface RiskSaveResult {
  customerName: string;
  projectName: string;
  riskContent: string;
  updatedAt: string;
}

/** 数据库 risk_items 行 */
export interface RiskItemRow {
  id: number;
  customer_name: string;
  project_name: string;
  risk_content: string;
  updated_at: string;
}

/** API 错误响应体 */
export interface ApiError {
  code: string;
  message: string;
}

// ===== 周报模块类型（来源：wi-t1000042） =====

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
