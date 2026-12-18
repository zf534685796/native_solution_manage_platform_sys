/**
 * 前端类型定义 — 严格对齐 technical-contract.md 第 1 节 API 契约
 * WorkItem: wi-t1000040
 */

/** 商机列表项（GET /api/opportunities 响应元素） */
export interface OpportunityItem {
  /** 客户名称；集合B独有项目为空 */
  customerName: string | null;
  /** 项目名称 */
  projectName: string;
  /** 预算金额范围 */
  budgetRange: string | null;
  /** 机构销售对接人 */
  salesContact: string | null;
  /** 机构FDE对接人 */
  fdeContact: string | null;
  /** 总部FDE负责人 */
  hqFdeOwner: string | null;
  /** 当前状态 */
  status: string | null;
  /** 亮点/智能体 */
  agentHighlights: string | null;
  /** 风险事项内容；未编辑时为空字符串 */
  riskContent: string | null;
}

/** GET /api/opportunities 响应体 */
export interface OpportunityListResponse {
  items: OpportunityItem[];
}

/** PUT /api/opportunities/risk 请求体 */
export interface UpdateRiskRequest {
  customerName: string;
  projectName: string;
  riskContent: string;
}

/** PUT /api/opportunities/risk 响应体 */
export interface UpdateRiskResponse {
  customerName: string;
  projectName: string;
  riskContent: string;
  updatedAt: string;
}

/** 状态分布中的项目条目（散点图标注用） */
export interface StatusProject {
  customerName: string;
  projectName: string;
}

/** 状态分布项（GET /api/opportunities/stats/status 响应元素） */
export interface StatusDistribution {
  status: string;
  count: number;
  projects: StatusProject[];
}

/** GET /api/opportunities/stats/status 响应体 */
export interface StatusStatsResponse {
  distributions: StatusDistribution[];
}

/** Agent 统计项（GET /api/opportunities/stats/agents 响应元素） */
export interface AgentStat {
  agentName: string;
  count: number;
}

/** GET /api/opportunities/stats/agents 响应体 */
export interface AgentStatsResponse {
  agents: AgentStat[];
}

/** API 错误响应体 */
export interface ApiErrorResponse {
  code: string;
  message?: string;
}

/** 风险事项内容最大长度（规则3） */
export const RISK_CONTENT_MAX_LENGTH = 200;
