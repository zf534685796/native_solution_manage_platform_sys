// 前端类型定义 — 与 backend/src/types.ts 及 technical-contract.md 保持一致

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

export interface OpportunityResponse {
  items: OpportunityItem[];
  batchId: string;
  refreshedAt: string;
  refreshIntervalMs: number;
  stale: boolean;
}

export interface RiskSaveRequest {
  customerName: string;
  projectName: string;
  riskContent: string;
}

export interface RiskSaveResponse {
  customerName: string;
  projectName: string;
  riskContent: string;
  updatedAt: string;
}

export interface StatusDistribution {
  status: string;
  count: number;
  projects: { customerName: string; projectName: string }[];
}

export interface StatusStatsResponse {
  distributions: StatusDistribution[];
  batchId: string;
  refreshedAt: string;
  refreshIntervalMs: number;
  stale: boolean;
}

export interface AgentStat {
  agentName: string;
  count: number;
}

export interface AgentStatsResponse {
  agents: AgentStat[];
  batchId: string;
  refreshedAt: string;
  refreshIntervalMs: number;
  stale: boolean;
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

export interface WeeklyReportResponse {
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

// ========== 通用 ==========

export interface ErrorResponse {
  code: string;
  message: string;
}
