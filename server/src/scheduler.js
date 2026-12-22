// 定时刷新调度
import { config } from './config.js';
import { runIngest } from './agent/ingestAgent.js';

let oppTimer = null;
let weeklyTimer = null;

export function startScheduler() {
  // 启动后立即执行一次（若 DB 为空）
  setTimeout(() => {
    try {
      runIngest('opportunities', 'startup');
      runIngest('weekly', 'startup');
    } catch (e) {
      console.error('[scheduler] 启动同步失败：', e);
    }
  }, 1000);

  oppTimer = setInterval(() => {
    try {
      runIngest('opportunities', 'schedule');
    } catch (e) {
      console.error('[scheduler] 商机定时同步失败：', e);
    }
  }, config.refreshOpportunitiesMs);

  weeklyTimer = setInterval(() => {
    try {
      runIngest('weekly', 'schedule');
    } catch (e) {
      console.error('[scheduler] 周报定时同步失败：', e);
    }
  }, config.refreshWeeklyMs);

  console.log(`[scheduler] 已启动：商机 ${config.refreshOpportunitiesMs / 1000}s，周报 ${config.refreshWeeklyMs / 1000}s`);
}

export function stopScheduler() {
  if (oppTimer) clearInterval(oppTimer);
  if (weeklyTimer) clearInterval(weeklyTimer);
}
