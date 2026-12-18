import { randomUUID } from 'node:crypto'
import type { DbClient } from '@commonapp/dbkit'
import { REFRESH_INTERVAL_MS, getLatestBatch } from './refresh'

interface LatestProgressSnapshotRow {
  progress_id: string
  opportunity_id: string
  opportunity_name: string
  org_name: string | null
  stage_name: string
  progress_at: string
  summary: string
  owner_name: string
}

interface StageTrackingSnapshotRow {
  tracking_id: string
  opportunity_id: string
  opportunity_name: string
  stage_code: string
  stage_name: string
  status: string
  planned_at: string | null
  completed_at: string | null
  note: string | null
}

interface AgentVolcanoSnapshotRow {
  scenario_id: string
  scenario_name: string
  scenario_layer: string
  application_count: number
  covered_org_count: number
}

interface BatchRow {
  id: string
  refreshed_at: string
}

export interface DashboardResponse {
  batchId: string
  refreshedAt: string
  refreshIntervalMs: number
  nextRefreshAt: string
  latestProgress: Array<{
    id: string
    opportunityId: string
    opportunityName: string
    orgName: string | null
    stageName: string
    progressAt: string
    summary: string
    ownerName: string
  }>
  stageTracking: Array<{
    id: string
    opportunityId: string
    opportunityName: string
    stageCode: string
    stageName: string
    status: 'completed' | 'in_progress' | 'pending'
    plannedAt: string | null
    completedAt: string | null
    note: string | null
  }>
  agentVolcano: Array<{
    id: string
    scenarioName: string
    scenarioLayer: string
    applicationCount: number
    coveredOrgCount: number
  }>
}

export interface HealthResponse {
  status: 'ok' | 'degraded'
  batchId: string | null
  refreshedAt: string | null
  refreshIntervalMs: number
}

/**
 * Read the dashboard data from the latest batch snapshots.
 * Returns null if no batch is available (caller returns 503).
 */
export async function getDashboardData(db: DbClient): Promise<DashboardResponse | null> {
  const batch = await getLatestBatch(db)
  if (!batch) return null

  const batchId = batch.id
  const refreshedAt = batch.refreshed_at

  const [progressRows, stageRows, volcanoRows] = await Promise.all([
    db.queryAll<LatestProgressSnapshotRow>({
      text: `SELECT progress_id, opportunity_id, opportunity_name, org_name, stage_name, progress_at, summary, owner_name
        FROM latest_progress_snapshot WHERE batch_id = ? ORDER BY ordinal ASC`,
      params: [batchId],
    }),
    db.queryAll<StageTrackingSnapshotRow>({
      text: `SELECT tracking_id, opportunity_id, opportunity_name, stage_code, stage_name, status, planned_at, completed_at, note
        FROM stage_tracking_snapshot WHERE batch_id = ? ORDER BY ordinal ASC`,
      params: [batchId],
    }),
    db.queryAll<AgentVolcanoSnapshotRow>({
      text: `SELECT scenario_id, scenario_name, scenario_layer, application_count, covered_org_count
        FROM agent_volcano_snapshot WHERE batch_id = ? ORDER BY ordinal ASC`,
      params: [batchId],
    }),
  ])

  const nextRefreshAt = new Date(new Date(refreshedAt).getTime() + REFRESH_INTERVAL_MS).toISOString()

  return {
    batchId,
    refreshedAt,
    refreshIntervalMs: REFRESH_INTERVAL_MS,
    nextRefreshAt,
    latestProgress: progressRows.map((r) => ({
      id: r.progress_id,
      opportunityId: r.opportunity_id,
      opportunityName: r.opportunity_name,
      orgName: r.org_name,
      stageName: r.stage_name,
      progressAt: r.progress_at,
      summary: r.summary,
      ownerName: r.owner_name,
    })),
    stageTracking: stageRows.map((r) => ({
      id: r.tracking_id,
      opportunityId: r.opportunity_id,
      opportunityName: r.opportunity_name,
      stageCode: r.stage_code,
      stageName: r.stage_name,
      status: r.status as 'completed' | 'in_progress' | 'pending',
      plannedAt: r.planned_at,
      completedAt: r.completed_at,
      note: r.note,
    })),
    agentVolcano: volcanoRows.map((r) => ({
      id: r.scenario_id,
      scenarioName: r.scenario_name,
      scenarioLayer: r.scenario_layer,
      applicationCount: r.application_count,
      coveredOrgCount: r.covered_org_count,
    })),
  }
}

/**
 * Read health status from the latest batch.
 */
export async function getHealthData(db: DbClient): Promise<HealthResponse> {
  const batch = await getLatestBatch(db)
  if (!batch) {
    return { status: 'degraded', batchId: null, refreshedAt: null, refreshIntervalMs: REFRESH_INTERVAL_MS }
  }
  return {
    status: 'ok',
    batchId: batch.id,
    refreshedAt: batch.refreshed_at,
    refreshIntervalMs: REFRESH_INTERVAL_MS,
  }
}

// Re-export randomUUID for route convenience
export { randomUUID }
