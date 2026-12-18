// 周报缓存 — 30 分钟刷新、失败降级保留上次成功数据
// 以 technical-contract.md §1.5、§3.3 为准

import { aggregateWeeklyReport } from './reportAggregator';
import type { WeeklyReportCache as WeeklyReportCacheData } from '../../types';

export class WeeklyReportCache {
  private cache: WeeklyReportCacheData | null = null;
  private refreshing: Promise<void> | null = null;
  private readonly refreshMs: number;
  private readonly dataSourceDir: string;
  private readonly excelPath: string;

  constructor(dataSourceDir: string, excelPath: string, refreshMs: number) {
    this.dataSourceDir = dataSourceDir;
    this.excelPath = excelPath;
    this.refreshMs = refreshMs;
  }

  isStale(): boolean {
    if (!this.cache) return true;
    const elapsed = Date.now() - new Date(this.cache.lastUpdated).getTime();
    return elapsed >= this.refreshMs;
  }

  async get(): Promise<WeeklyReportCacheData> {
    if (this.cache && !this.isStale()) {
      return this.cache;
    }
    await this.refresh();
    if (!this.cache) {
      // 降级：返回空缓存
      return this.emptyCache();
    }
    return this.cache;
  }

  async refreshNow(): Promise<{ success: boolean; lastUpdated: string; dataStale: boolean }> {
    await this.refresh();
    if (!this.cache) {
      return { success: false, lastUpdated: '', dataStale: true };
    }
    return {
      success: !this.cache.dataStale,
      lastUpdated: this.cache.lastUpdated,
      dataStale: this.cache.dataStale,
    };
  }

  private async refresh(): Promise<void> {
    if (this.refreshing) {
      await this.refreshing;
      return;
    }
    this.refreshing = this.doRefresh();
    try {
      await this.refreshing;
    } finally {
      this.refreshing = null;
    }
  }

  private async doRefresh(): Promise<void> {
    try {
      const result = await aggregateWeeklyReport(this.dataSourceDir, this.excelPath);
      this.cache = {
        weekRange: result.weekRange,
        items: result.items,
        lastUpdated: new Date().toISOString(),
        dataStale: false,
      };
    } catch {
      // 数据源不可用：保留上次成功数据，标记 dataStale
      if (this.cache) {
        this.cache = { ...this.cache, dataStale: true };
      } else {
        // 无旧数据，返回空缓存并标记 stale
        this.cache = this.emptyCache();
      }
    }
  }

  private emptyCache(): WeeklyReportCacheData {
    const now = new Date();
    const { start, end } = getWeekRange(now);
    return {
      weekRange: { start, end },
      items: [],
      lastUpdated: now.toISOString(),
      dataStale: true,
    };
  }
}

export function getWeekRange(date: Date): { start: string; end: string } {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sunday, 1=Monday
  const diff = day === 0 ? -6 : 1 - day; // 周一为起点
  const monday = new Date(d);
  monday.setDate(d.getDate() + diff);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const fmt = (dt: Date): string => {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  };

  return { start: fmt(monday), end: fmt(sunday) };
}
