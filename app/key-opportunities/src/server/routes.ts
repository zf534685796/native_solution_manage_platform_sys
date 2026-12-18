import type { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { Platform } from './platform/bootstrap'
import { refreshForTest, REFRESH_INTERVAL_MS } from './services/refresh'
import { getDashboardData, getHealthData } from './services/dashboard'

// Public endpoints (no authentication required per approved design).
export function registerPublicRoutes(app: Hono, platform: Platform): void {
  // Health endpoint — reads latest batch status from the database.
  app.get('/api/health', async (c) => {
    const health = await getHealthData(platform.db)
    return c.json(health)
  })

  // Dashboard — aggregated three-tab data from the latest batch snapshots.
  app.get('/api/key-opportunities/dashboard', async (c) => {
    const data = await getDashboardData(platform.db)
    if (!data) {
      throw new HTTPException(503, { message: '数据尚未完成首次刷新' })
    }
    return c.json(data)
  })

  // Test-only refresh control — registered only when ENABLE_TEST_CONTROLS=1.
  if (process.env.ENABLE_TEST_CONTROLS === '1') {
    app.post('/api/_test/refresh', async (c) => {
      let body: { change?: string } = {}
      try {
        const text = await c.req.text()
        body = text ? JSON.parse(text) : {}
      } catch {
        throw new HTTPException(400, { message: '请求体不是合法 JSON' })
      }

      const change = body.change ?? 'append-progress'
      if (change !== 'append-progress' && change !== 'bump-scenario' && change !== 'none') {
        throw new HTTPException(400, { message: `change 必须为 append-progress | bump-scenario | none` })
      }

      const result = await refreshForTest(platform.db, change)
      return c.json({
        batchId: result.batchId,
        refreshedAt: result.refreshedAt,
        refreshIntervalMs: REFRESH_INTERVAL_MS,
        appliedChange: result.appliedChange,
      })
    })
  }
}

// Business routes behind authentication boundary — none in this design
// (dashboard is read-only public data; auth module not selected).
export function registerProtectedRoutes(_app: Hono, _platform: Platform): void {}
