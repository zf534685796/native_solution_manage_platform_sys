import { randomUUID } from 'node:crypto'
import type { DbClient } from '@commonapp/dbkit'
import type { Platform } from '../platform/bootstrap'

export const REFRESH_INTERVAL_MS = 300000

type RefreshTrigger = 'startup' | 'schedule' | 'test'
type TestChange = 'append-progress' | 'bump-scenario' | 'none'

interface ProgressRow {
  progress_id: string
  opportunity_id: string
  opportunity_name: string
  org_name: string | null
  stage_name: string
  progress_at: string
  summary: string
  owner_name: string
  seq: number
}

interface StageTrackingRow {
  tracking_id: string
  opportunity_id: string
  opportunity_name: string
  stage_code: string
  stage_name: string
  status: string
  planned_at: string | null
  completed_at: string | null
  note: string | null
  seq: number
}

interface AgentVolcanoRow {
  scenario_id: string
  scenario_name: string
  scenario_layer: string
  application_count: number
  covered_org_count: number
  seq: number
}

export interface RefreshResult {
  batchId: string
  refreshedAt: string
  appliedChange?: TestChange
}

/**
 * All progress records ordered by progress_at descending (most recent first).
 * Resolves org_name from opportunities.org_id → organizations.name;
 * org_id NULL or no matching organization → org_name NULL.
 */
const LATEST_PROGRESS_SQL = `
  SELECT
    op.id            AS progress_id,
    op.opportunity_id AS opportunity_id,
    o.name           AS opportunity_name,
    org.name         AS org_name,
    o.current_stage_name AS stage_name,
    op.progress_at   AS progress_at,
    op.summary       AS summary,
    op.owner_name    AS owner_name,
    ROW_NUMBER() OVER (ORDER BY op.progress_at DESC, op.created_at DESC) AS seq
  FROM opportunity_progress op
  JOIN opportunities o ON o.id = op.opportunity_id
  LEFT JOIN organizations org ON org.id = o.org_id
`

const STAGE_TRACKING_SQL = `
  SELECT
    st.id             AS tracking_id,
    st.opportunity_id AS opportunity_id,
    o.name            AS opportunity_name,
    st.stage_code     AS stage_code,
    st.stage_name     AS stage_name,
    st.status         AS status,
    st.planned_at     AS planned_at,
    st.completed_at   AS completed_at,
    st.note           AS note,
    st.seq            AS seq
  FROM opportunity_stage_tracking st
  JOIN opportunities o ON o.id = st.opportunity_id
`

const AGENT_VOLCANO_SQL = `
  SELECT
    id               AS scenario_id,
    scenario_name    AS scenario_name,
    scenario_layer   AS scenario_layer,
    application_count AS application_count,
    covered_org_count AS covered_org_count,
    0                AS seq
  FROM agent_scenario_applications
`

/**
 * All progress records ordered by progress_at descending (most recent first).
 */
async function queryLatestProgress(db: DbClient): Promise<ProgressRow[]> {
  const rows = await db.queryAll<ProgressRow>({ text: LATEST_PROGRESS_SQL })
  return rows.sort((a, b) => a.progress_at < b.progress_at ? 1 : -1)
}

async function queryStageTracking(db: DbClient): Promise<StageTrackingRow[]> {
  return db.queryAll<StageTrackingRow>({ text: STAGE_TRACKING_SQL })
}

async function queryAgentVolcano(db: DbClient): Promise<AgentVolcanoRow[]> {
  return db.queryAll<AgentVolcanoRow>({ text: AGENT_VOLCANO_SQL })
}

/**
 * Core refresh: compute all three snapshots and write a new batch in a single transaction.
 * Old snapshots from previous batches are deleted within the same transaction.
 * On failure the transaction rolls back, preserving the previous batch.
 */
export async function refreshSnapshots(db: DbClient, trigger: RefreshTrigger): Promise<{ batchId: string; refreshedAt: string }> {
  const batchId = randomUUID()
  const refreshedAt = new Date().toISOString()
  const createdAt = refreshedAt

  const [progressRows, stageRows, volcanoRows] = await Promise.all([
    queryLatestProgress(db),
    queryStageTracking(db),
    queryAgentVolcano(db),
  ])

  await db.transaction(async (tx) => {
    // Insert new batch record
    await tx.run({
      text: 'INSERT INTO refresh_batches (id, refreshed_at, trigger, created_at) VALUES (?, ?, ?, ?)',
      params: [batchId, refreshedAt, trigger, createdAt],
    })

    // Insert latest_progress_snapshot
    for (let i = 0; i < progressRows.length; i++) {
      const r = progressRows[i]
      await tx.run({
        text: `INSERT INTO latest_progress_snapshot
          (batch_id, progress_id, opportunity_id, opportunity_name, org_name, stage_name, progress_at, summary, owner_name, ordinal)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [batchId, r.progress_id, r.opportunity_id, r.opportunity_name, r.org_name, r.stage_name, r.progress_at, r.summary, r.owner_name, i + 1],
      })
    }

    // Insert stage_tracking_snapshot
    for (let i = 0; i < stageRows.length; i++) {
      const r = stageRows[i]
      await tx.run({
        text: `INSERT INTO stage_tracking_snapshot
          (batch_id, tracking_id, opportunity_id, opportunity_name, stage_code, stage_name, status, planned_at, completed_at, note, ordinal)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [batchId, r.tracking_id, r.opportunity_id, r.opportunity_name, r.stage_code, r.stage_name, r.status, r.planned_at, r.completed_at, r.note, i + 1],
      })
    }

    // Insert agent_volcano_snapshot
    for (let i = 0; i < volcanoRows.length; i++) {
      const r = volcanoRows[i]
      await tx.run({
        text: `INSERT INTO agent_volcano_snapshot
          (batch_id, scenario_id, scenario_name, scenario_layer, application_count, covered_org_count, ordinal)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
        params: [batchId, r.scenario_id, r.scenario_name, r.scenario_layer, r.application_count, r.covered_org_count, i + 1],
      })
    }

    // Delete old batch snapshots (all batches except the new one)
    await tx.run({ text: 'DELETE FROM latest_progress_snapshot WHERE batch_id != ?', params: [batchId] })
    await tx.run({ text: 'DELETE FROM stage_tracking_snapshot WHERE batch_id != ?', params: [batchId] })
    await tx.run({ text: 'DELETE FROM agent_volcano_snapshot WHERE batch_id != ?', params: [batchId] })

    // Retain only the latest 288 batches (~24h) in refresh_batches
    await tx.run({
      text: `DELETE FROM refresh_batches WHERE id NOT IN (
        SELECT id FROM refresh_batches ORDER BY created_at DESC LIMIT 288
      )`,
    })
  })

  return { batchId, refreshedAt }
}

/**
 * Apply a deterministic test change to source data, then refresh.
 */
async function applyTestChange(db: DbClient, change: TestChange): Promise<void> {
  if (change === 'append-progress') {
    const now = new Date().toISOString()
    await db.run({
      text: `INSERT INTO opportunity_progress (id, opportunity_id, progress_at, summary, owner_name, created_at)
        VALUES (?, ?, ?, ?, ?, ?)`,
      params: [randomUUID(), 'opp-001', now, '【测试追加】客户预算审批通过，准备进入合同阶段', '李明', now],
    })
  } else if (change === 'bump-scenario') {
    await db.run({
      text: 'UPDATE agent_scenario_applications SET application_count = application_count + 1, updated_at = ? WHERE id = ?',
      params: [new Date().toISOString(), 'scenario-001'],
    })
  }
  // 'none' — no source data change
}

/**
 * Full test refresh entry point: apply change then refresh using the same refresh function.
 */
export async function refreshForTest(db: DbClient, change: TestChange): Promise<RefreshResult> {
  await applyTestChange(db, change)
  const result = await refreshSnapshots(db, 'test')
  return { ...result, appliedChange: change }
}

interface LatestBatchRow {
  id: string
  refreshed_at: string
}

export async function getLatestBatch(db: DbClient): Promise<LatestBatchRow | null> {
  return db.queryOne<LatestBatchRow>({
    text: 'SELECT id, refreshed_at FROM refresh_batches ORDER BY created_at DESC, refreshed_at DESC LIMIT 1',
  })
}

// ── Refresh scheduler ────────────────────────────────────────────

let mutex = false
let timer: ReturnType<typeof setTimeout> | null = null

/**
 * Acquire the process-internal mutex. Returns false if a refresh is already running.
 */
function acquire(): boolean {
  if (mutex) return false
  mutex = true
  return true
}

function release(): void {
  mutex = false
}

async function runRefresh(platform: Platform, trigger: RefreshTrigger): Promise<void> {
  if (!acquire()) return
  try {
    await refreshSnapshots(platform.db, trigger)
  } catch (error) {
    // Failure: retain previous batch, do not update batch table (transaction rolled back).
    console.error('[refresh] snapshot refresh failed; retaining previous batch', error)
  } finally {
    release()
  }
}

/**
 * Start the refresh scheduler. If no batch exists on startup, refreshes immediately.
 * Then schedules periodic refreshes at REFRESH_INTERVAL_MS.
 */
export function startScheduler(platform: Platform): void {
  // Startup: check if a batch exists; if not, refresh immediately.
  void (async () => {
    const latest = await getLatestBatch(platform.db)
    if (!latest) {
      await runRefresh(platform, 'startup')
    }
  })()

  // Periodic schedule
  timer = setInterval(() => {
    void runRefresh(platform, 'schedule')
  }, REFRESH_INTERVAL_MS)
}

/**
 * Stop the refresh scheduler. Call on shutdown.
 */
export function stopScheduler(): void {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}
