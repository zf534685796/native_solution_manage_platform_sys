// 内存缓存与刷新调度器
// 启动时立即读取数据并缓存；每 30 分钟触发一次重读；
// 读取失败时保留上次缓存并标记数据未更新
import { REFRESH_INTERVAL_MS } from '../config.js';
import { aggregateReport } from './reportAggregator.js';
import type { WeeklyReportData } from '../types.js';

/** 缓存状态 */
interface CacheState {
  data: WeeklyReportData | null;
  lastUpdated: string;
  dataStale: boolean;
}

let cache: CacheState = {
  data: null,
  lastUpdated: new Date().toISOString(),
  dataStale: true,
};

let schedulerTimer: ReturnType<typeof setInterval> | null = null;

/**
 * 读取数据源并更新缓存。
 * 成功：更新缓存，dataStale = false
 * 失败：保留旧缓存，dataStale = true
 */
function refreshData(rootDir: string): boolean {
  try {
    const data = aggregateReport(rootDir);
    cache = {
      data,
      lastUpdated: new Date().toISOString(),
      dataStale: false,
    };
    return true;
  } catch {
    // 读取失败：保留旧缓存，标记数据未更新
    cache = {
      ...cache,
      dataStale: true,
    };
    return false;
  }
}

/**
 * 初始化缓存与刷新调度器。
 * 启动时立即读取数据源；成功则缓存并启动定时器；失败则缓存为空并启动定时器。
 */
export function initCache(rootDir: string): void {
  // 启动时立即读取
  refreshData(rootDir);

  // 启动定时刷新
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
  }
  schedulerTimer = setInterval(() => {
    refreshData(rootDir);
  }, REFRESH_INTERVAL_MS);
}

/**
 * 手动触发刷新（测试用）。
 * 返回刷新结果。
 */
export function triggerRefresh(rootDir: string): {
  success: boolean;
  lastUpdated: string;
  dataStale: boolean;
} {
  const success = refreshData(rootDir);
  return {
    success,
    lastUpdated: cache.lastUpdated,
    dataStale: cache.dataStale,
  };
}

/**
 * 获取当前缓存数据。
 */
export function getCachedData(): WeeklyReportData {
  if (cache.data) {
    return {
      ...cache.data,
      lastUpdated: cache.lastUpdated,
      dataStale: cache.dataStale,
    };
  }

  // 缓存为空时返回空数据
  return {
    weekRange: { start: '', end: '' },
    items: [],
    lastUpdated: cache.lastUpdated,
    dataStale: true,
  };
}
