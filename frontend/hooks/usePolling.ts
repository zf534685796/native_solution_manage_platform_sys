// 通用轮询 Hook — 挂载立即请求，完成后按固定间隔重新计时，卸载清除计时器
// 失败保留旧数据并记录错误

import { useState, useEffect, useRef, useCallback } from 'react';

export interface PollingState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  lastUpdated: string | null;
}

export function usePolling<T>(
  fetcher: () => Promise<T>,
  intervalMs: number,
  deps: unknown[] = [],
): PollingState<T> {
  const [state, setState] = useState<PollingState<T>>({
    data: null,
    loading: true,
    error: null,
    lastUpdated: null,
  });

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const mountedRef = useRef(true);

  const doFetch = useCallback(async () => {
    try {
      const data = await fetcherRef.current();
      if (!mountedRef.current) return;
      setState({
        data,
        loading: false,
        error: null,
        lastUpdated: new Date().toISOString(),
      });
    } catch (err) {
      if (!mountedRef.current) return;
      const message = err instanceof Error ? err.message : String(err);
      setState((prev) => ({
        ...prev,
        loading: false,
        error: message,
      }));
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    // 挂载立即请求
    doFetch();

    return () => {
      mountedRef.current = false;
    };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  // 请求完成后按间隔重新计时（避免请求堆积）
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // 只在非 loading 时开始计时
    if (state.loading) return;

    timerRef.current = setInterval(() => {
      doFetch();
    }, intervalMs);

    return () => {
      if (timerRef.current !== null) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [state.loading, state.lastUpdated, intervalMs, doFetch]);

  return state;
}
