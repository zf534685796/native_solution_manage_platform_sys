// 命令行：手动触发一次数据同步（npm run sync）
import { runIngest } from '../agent/ingestAgent.js';
import { describeSource } from '../config.js';

console.log('数据源：', describeSource());
console.log('开始同步商机...');
const r1 = runIngest('opportunities', 'cli');
console.log(`  状态：${r1.status}，新增 ${r1.counts?.inserted}，更新 ${r1.counts?.updated}，跳过 ${r1.counts?.skipped}`);
r1.steps.forEach((s) => console.log('  -', s.msg));

console.log('开始同步周报...');
const r2 = runIngest('weekly', 'cli');
console.log(`  状态：${r2.status}，新增 ${r2.counts?.inserted}，更新 ${r2.counts?.updated}`);
r2.steps.forEach((s) => console.log('  -', s.msg));

console.log('完成。');
process.exit(0);
