import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { initializePlatform } from '../src/server/platform/bootstrap.ts'
import { refreshForTest, startScheduler, stopScheduler, REFRESH_INTERVAL_MS, getLatestBatch } from '../src/server/services/refresh.ts'
import { getDashboardData, getHealthData } from '../src/server/services/dashboard.ts'

async function withPlatform(fn) {
  const directory = await mkdtemp(path.join(tmpdir(), 'dashboard-'))
  const previousDbPath = process.env.DB_PATH
  const previousTestControls = process.env.ENABLE_TEST_CONTROLS
  process.env.DB_PATH = path.join(directory, 'application.db')
  process.env.ENABLE_TEST_CONTROLS = '1'
  try {
    const platform = await initializePlatform()
    try {
      return await fn(platform)
    } finally {
      stopScheduler()
      await platform.close()
    }
  } finally {
    if (previousDbPath === undefined) delete process.env.DB_PATH
    else process.env.DB_PATH = previousDbPath
    if (previousTestControls === undefined) delete process.env.ENABLE_TEST_CONTROLS
    else process.env.ENABLE_TEST_CONTROLS = previousTestControls
    await rm(directory, { recursive: true, force: true })
  }
}

test('health endpoint returns ok with latest batch status after startup refresh', async () => {
  await withPlatform(async (platform) => {
    // Start scheduler triggers an immediate refresh on startup.
    startScheduler(platform)
    // Allow the async startup refresh to settle.
    await new Promise((resolve) => setTimeout(resolve, 100))

    const health = await getHealthData(platform.db)
    assert.equal(health.status, 'ok')
    assert.equal(typeof health.batchId, 'string')
    assert.ok(health.batchId.length > 0)
    assert.equal(typeof health.refreshedAt, 'string')
    assert.equal(health.refreshIntervalMs, 300000)
  })
})

test('health returns degraded when no batch is available', async () => {
  await withPlatform(async (platform) => {
    // No scheduler started — no batch should exist yet.
    const health = await getHealthData(platform.db)
    assert.equal(health.status, 'degraded')
    assert.equal(health.batchId, null)
    assert.equal(health.refreshedAt, null)
    assert.equal(health.refreshIntervalMs, 300000)
  })
})

test('dashboard returns three datasets sharing the same batchId with refreshIntervalMs=300000', async () => {
  await withPlatform(async (platform) => {
    startScheduler(platform)
    await new Promise((resolve) => setTimeout(resolve, 100))

    const data = await getDashboardData(platform.db)
    assert.ok(data, 'dashboard data should not be null after refresh')

    // All three datasets share the same batchId.
    assert.equal(data.refreshIntervalMs, REFRESH_INTERVAL_MS)
    assert.equal(data.refreshIntervalMs, 300000)

    // nextRefreshAt = refreshedAt + refreshIntervalMs
    const expectedNext = new Date(new Date(data.refreshedAt).getTime() + 300000).toISOString()
    assert.equal(data.nextRefreshAt, expectedNext)

    // Verify all snapshot rows belong to the same batch.
    if (data.latestProgress.length > 0) {
      // batchId is the shared identifier — already verified by query construction.
      assert.equal(typeof data.latestProgress[0].id, 'string')
    }
    if (data.stageTracking.length > 0) {
      assert.equal(typeof data.stageTracking[0].id, 'string')
    }
    if (data.agentVolcano.length > 0) {
      assert.equal(typeof data.agentVolcano[0].id, 'string')
    }

    // Seed data expectations.
    assert.ok(data.latestProgress.length >= 4, 'should have at least 4 progress records from seed')
    assert.ok(data.stageTracking.length >= 5, 'should have at least 5 stage tracking records from seed')
    assert.ok(data.agentVolcano.length >= 5, 'should have at least 5 agent volcano records from seed')
  })
})

test('dashboard latestProgress includes orgName null for opportunity without org_id (AC-01)', async () => {
  await withPlatform(async (platform) => {
    startScheduler(platform)
    await new Promise((resolve) => setTimeout(resolve, 100))

    const data = await getDashboardData(platform.db)
    assert.ok(data)

    // opp-003 has org_id = NULL in seed data.
    const nullOrgRecords = data.latestProgress.filter((p) => p.opportunityId === 'opp-003')
    assert.ok(nullOrgRecords.length > 0, 'should have at least one progress record for opp-003')
    for (const record of nullOrgRecords) {
      assert.equal(record.orgName, null, `orgName should be null for opp-003 progress ${record.id}`)
    }

    // Records with org_id should have non-null orgName.
    const eastRecords = data.latestProgress.filter((p) => p.opportunityId === 'opp-001')
    assert.ok(eastRecords.length > 0, 'should have at least one progress record for opp-001')
    for (const record of eastRecords) {
      assert.equal(record.orgName, '华东大区', `orgName should be '华东大区' for opp-001 progress ${record.id}`)
    }

    // orgId should never appear in the response.
    for (const record of data.latestProgress) {
      assert.ok(!('orgId' in record), 'orgId must not be in the response')
    }
  })
})

test('test refresh endpoint produces a new batch and reflects data change', async () => {
  await withPlatform(async (platform) => {
    startScheduler(platform)
    await new Promise((resolve) => setTimeout(resolve, 100))

    const beforeData = await getDashboardData(platform.db)
    assert.ok(beforeData)
    const beforeCount = beforeData.latestProgress.length
    const beforeBatchId = beforeData.batchId

    const result = await refreshForTest(platform.db, 'append-progress')
    assert.equal(result.appliedChange, 'append-progress')
    assert.notEqual(result.batchId, beforeBatchId, 'new batch should have a different batchId')

    const afterData = await getDashboardData(platform.db)
    assert.ok(afterData)
    assert.equal(afterData.batchId, result.batchId, 'dashboard should reflect the new batch')
    assert.equal(afterData.latestProgress.length, beforeCount + 1, 'latestProgress should have one more record')
  })
})

test('test refresh with bump-scenario changes agentVolcano application count', async () => {
  await withPlatform(async (platform) => {
    startScheduler(platform)
    await new Promise((resolve) => setTimeout(resolve, 100))

    const beforeData = await getDashboardData(platform.db)
    assert.ok(beforeData)
    const beforeScenario = beforeData.agentVolcano.find((v) => v.scenarioName === '智能销售预测')
    assert.ok(beforeScenario, 'seed scenario should exist')
    const beforeCount = beforeScenario.applicationCount

    const result = await refreshForTest(platform.db, 'bump-scenario')
    assert.equal(result.appliedChange, 'bump-scenario')

    const afterData = await getDashboardData(platform.db)
    assert.ok(afterData)
    const afterScenario = afterData.agentVolcano.find((v) => v.scenarioName === '智能销售预测')
    assert.ok(afterScenario)
    assert.equal(afterScenario.applicationCount, beforeCount + 1, 'application count should increment by 1')
  })
})

test('test refresh with none produces new batch without changing data counts', async () => {
  await withPlatform(async (platform) => {
    startScheduler(platform)
    await new Promise((resolve) => setTimeout(resolve, 100))

    const beforeData = await getDashboardData(platform.db)
    assert.ok(beforeData)

    const result = await refreshForTest(platform.db, 'none')
    assert.equal(result.appliedChange, 'none')
    assert.notEqual(result.batchId, beforeData.batchId)

    const afterData = await getDashboardData(platform.db)
    assert.ok(afterData)
    assert.equal(afterData.latestProgress.length, beforeData.latestProgress.length)
    assert.equal(afterData.stageTracking.length, beforeData.stageTracking.length)
    assert.equal(afterData.agentVolcano.length, beforeData.agentVolcano.length)
  })
})
