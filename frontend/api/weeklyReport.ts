// 周报数据获取模块
import type { WeeklyReportResponse } from '../types/api';

/**
 * 请求 GET /api/weekly-report，返回周报数据。
 *
 * 无论数据是否为最新，服务端均返回 200 与缓存内容（见 technical-contract.md 1.1）。
 * 仅在服务端内部错误（500）或网络异常时抛出错误。
 */
export async function fetchWeeklyReport(
  signal?: AbortSignal,
): Promise<WeeklyReportResponse> {
  const res = await fetch('/api/weekly-report', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!res.ok) {
    // 服务端内部错误：500，响应体 { error: "INTERNAL_ERROR", message }
    let detail = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string; message?: string };
      if (body?.message) {
        detail = `HTTP ${res.status}: ${body.message}`;
      }
    } catch {
      // 响应体非 JSON，忽略解析错误，保留状态码信息
    }
    throw new Error(detail);
  }

  return (await res.json()) as WeeklyReportResponse;
}
