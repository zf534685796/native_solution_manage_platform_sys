import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiRequestError, apiRequest } from '../platform/api-client'
import type { DashboardResponse } from '../../shared/dashboard-types'

interface DashboardState {
  /** 最近一次成功获取的批次数据；首次加载或从未成功时为 null。 */
  data: DashboardResponse | null
  /** 是否处于首次加载（尚无任何数据）。 */
  loading: boolean
  /** 最近一次轮询失败时的提示文案；成功后清除。 */
  error: string | null
}

/**
 * 看板数据轮询 Hook。
 *
 * 刷新契约（technical-contract.md 第 6 节）：
 * - 挂载时立即请求一次；
 * - 请求完成（成功或失败）后，以响应中的 refreshIntervalMs 设置下一次计时，避免请求堆积；
 * - 组件卸载或请求被取代时用 AbortController 取消；
 * - 轮询失败保留上一批次数据并在顶部提示，不提供手动刷新控件。
 */
export function useDashboardData(): DashboardState {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const mountedRef = useRef(true)
  const abortRef = useRef<AbortController | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const scheduleNext = useCallback((intervalMs: number) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      void runFetch()
    }, intervalMs)
  }, [])

  const runFetch = useCallback(async () => {
    if (!mountedRef.current) return
    // 取消尚未完成的上一请求，保证同一时刻只有一个在途请求。
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const result = await apiRequest<DashboardResponse>(
        '/api/key-opportunities/dashboard',
        { signal: controller.signal },
      )
      if (!mountedRef.current) return
      setData(result)
      setError(null)
      setLoading(false)
      // 请求完成后重设计时；默认回落到 5 分钟以防字段缺失。
      scheduleNext(result.refreshIntervalMs ?? 300000)
    } catch (err) {
      if (!mountedRef.current) return
      // AbortError 属于被取代/卸载，不当作失败。
      if (err instanceof DOMException && err.name === 'AbortError') return
      const message =
        err instanceof ApiRequestError ? err.message : '数据刷新失败，将在下一个周期自动重试'
      setError(message)
      setLoading(false)
      // 失败时仍按上一批次的间隔重试；无间隔信息时回落到 5 分钟。
      scheduleNext(300000)
    }
  }, [scheduleNext])

  useEffect(() => {
    mountedRef.current = true
    void runFetch()
    return () => {
      mountedRef.current = false
      abortRef.current?.abort()
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [runFetch])

  return { data, loading, error }
}
