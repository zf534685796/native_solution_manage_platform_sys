// 共享类型定义 — 商机、统计、周报、门户
// 字段以 technical-contract.md 为唯一来源

// ========== 商机 ==========

export interface OpportunityItem {
  customerName: string;
  projectName: string;
  orgName: string | null;
  budgetRange: string;
  salesContact: string;
  fdeContact: string;
  hqFdeOwner: string;
  status: string;
  agentHighlights: string;
  riskContent: string;
}

export interface OpportunityBatch {
  batchId: string;
  refreshedAt: string;
  refreshIntervalMs: number;
  stale: boolean;
  items: MergedOpportunity[];
  distributions: StatusDistribution[];
  agents: AgentStat[];
}

// 风险事项关联前的商机条目（不含 riskContent）
export interface MergedOpportunity {
  customerName: string;
  projectName: string;
  orgName: string | null;
  budgetRange: string;
  salesContact: string;
  fdeContact: string;
  hqFdeOwner: string;
  status: string;
  agentHighlights: string;
}

// ========== 统计 ==========

export interface StatusDistribution {
  status: string;
  count: number;
  projects: { customerName: string; projectName: string }[];
}

export interface AgentStat {
  agentName: string;
  count: number;
}

// ========== 风险事项 ==========

export interface RiskItem {
  customerName: string;
  projectName: string;
  riskContent: string;
  updatedAt: string;
}

// ========== 周报 ==========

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

export interface WeeklyReportCache {
  weekRange: { start: string; end: string };
  items: WeeklyReportItem[];
  lastUpdated: string;
  dataStale: boolean;
}

// ========== 门户 ==========

export interface Announcement {
  id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface KbCategory {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface KbEntry {
  id: string;
  category_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardMetric {
  id: string;
  metric_key: string;
  metric_value: string;
  metric_label: string;
  updated_at: string;
}

export interface DashboardStats {
  summary: {
    announcement_count: number;
    document_count: number;
    kb_entry_count: number;
    kb_category_count: number;
  };
  metrics: DashboardMetric[];
}

// ========== Excel 读取中间结构 ==========

export interface ExcelRow {
  customerName: string;
  projectName: string;
  orgName: string;
  budgetRange: string;
  salesContact: string;
  fdeContact: string;
  hqFdeOwner: string;
  status: string;
  agentHighlights: string;
}

export interface FolderProject {
  projectName: string;
}

// ========== 错误响应 ==========

export interface ErrorResponse {
  code: string;
  message: string;
}
