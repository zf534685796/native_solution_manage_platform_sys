/**
 * 看板聚合接口的字段级类型定义。
 * 唯一权威来源：docs/wi-t1000041/technical-contract.md 第 3 节。
 * 所有 ID 均为字符串，服务端生成，前端只读；可空字段以 `string | null` 表示。
 */

export type StageStatus = 'completed' | 'in_progress' | 'pending'

/** 「重点商机最新进展」单条记录。 */
export interface LatestProgressItem {
  id: string
  opportunityId: string
  opportunityName: string
  /** 商机所属机构名称；商机未维护机构时为 null。前端 null/空串显示「-」。 */
  orgName: string | null
  stageName: string
  /** ISO 8601 UTC 字符串。 */
  progressAt: string
  summary: string
  ownerName: string
}

/** 「重点商机分阶段跟踪」单条记录。 */
export interface StageTrackingItem {
  id: string
  opportunityId: string
  opportunityName: string
  stageCode: string
  stageName: string
  status: StageStatus
  /** ISO 8601 UTC 字符串，可空。 */
  plannedAt: string | null
  /** ISO 8601 UTC 字符串，未完成时 null。 */
  completedAt: string | null
  note: string | null
}

/** 「重点Agent场景应用火山图」单条点位。 */
export interface AgentVolcanoItem {
  id: string
  scenarioName: string
  /** 场景层级，用于图表着色分组。 */
  scenarioLayer: string
  /** 应用次数（纵轴）。 */
  applicationCount: number
  /** 覆盖机构数（横轴）。 */
  coveredOrgCount: number
}

/** GET /api/key-opportunities/dashboard 聚合响应。三个数据集共享同一批次。 */
export interface DashboardResponse {
  batchId: string
  /** 该批次刷新完成时间，ISO 8601 UTC 字符串。 */
  refreshedAt: string
  /** 固定 300000，前端唯一轮询依据。 */
  refreshIntervalMs: number
  /** refreshedAt + refreshIntervalMs，ISO 8601 UTC 字符串。 */
  nextRefreshAt: string
  latestProgress: LatestProgressItem[]
  stageTracking: StageTrackingItem[]
  agentVolcano: AgentVolcanoItem[]
}
