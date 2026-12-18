// 周报数据轮询 Hook
import { useEffect, useRef, useState } from 'react';
import type { WeeklyReportResponse } from '../types/api';
import { fetchWeeklyReport } from '../api/weeklyReport';

/** 轮询间隔：5 分钟（300000 ms），见 technical-contract.md 第 3 节。 */
const POLL_INTERVAL_MS = 300000;

export type WeeklyReportStatus = 'loading' | 'success' | 'error';

export interface UseWeeklyReportResult {
  data: WeeklyReportResponse | null;
  status: WeeklyReportStatus;
  error: string | null;
}

/**
 * 页面加载时首次请求 GET /api/weekly-report，之后每 5 分钟轮询同一端点。
 * 页面卸载时停止轮询并中止进行中的请求。
 *
 * 降级策略：响应 dataStale=true 时仍正常返回数据（由调用方展示提示横幅），
 * 不停止轮询；数据源恢复后自动获取最新数据。
 * 网络错误时保留最近一次成功数据继续展示，不丢弃已有数据。
 */
export function useWeeklyReport(): UseWeeklyReportResult {
  const [data, setData] = useState<WeeklyReportResponse | null>(null);
  const [status, setStatus] = useState<WeeklyReportStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const latestDataRef = useRef<WeeklyReportResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const loadData = async () => {
      try {
        const resp = await fetchWeeklyReport(controller.signal);
        if (cancelled) return;
        latestDataRef.current = resp;
        setData(resp);
        setError(null);
        setStatus('success');
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        // 网络错误：保留最近一次成功数据，标记 error 以便展示提示
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        if (latestDataRef.current) {
          // 已有数据则保持 success 态继续展示，仅记录错误
          setStatus('success');
        } else {
          setStatus('error');
        }
      }
    };

    void loadData();

    const startPoll = () => {
      timerId = setTimeout(() => {
        void loadData();
        startPoll();
      }, POLL_INTERVAL_MS);
    };
    startPoll();

    return () => {
      cancelled = true;
      controller.abort();
      if (timerId !== null) {
        clearTimeout(timerId);
      }
    };
  }, []);

  return { data, status, error };
}
