// 后端类型定义 — 对应技术契约与架构基线中的数据结构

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
