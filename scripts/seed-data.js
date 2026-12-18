/**
 * 种子数据生成脚本。
 *
 * 用法: node scripts/seed-data.js [--data-dir ./data]
 *
 * 清空指定数据目录并重新写入种子数据。
 * 不指定 --data-dir 时使用 DATA_DIR 环境变量或默认 ./data。
 */

import fs from 'node:fs';
import path from 'node:path';
import { generateSeedData } from '../src/store/seed-data.js';

const args = process.argv.slice(2);
let dataDir = process.env.DATA_DIR || './data';

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--data-dir' && args[i + 1]) {
    dataDir = args[i + 1];
    i++;
  }
}

dataDir = path.resolve(dataDir);

const FILES = {
  announcements: 'announcements.json',
  documents: 'documents.json',
  kbCategories: 'kb_categories.json',
  kbEntries: 'kb_entries.json',
  dashboardMetrics: 'dashboard_metrics.json',
};

console.log(`[seed] 写入种子数据到: ${dataDir}`);

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const seed = generateSeedData();

for (const [key, file] of Object.entries(FILES)) {
  const filePath = path.join(dataDir, file);
  const tmpPath = filePath + '.tmp';
  const content = JSON.stringify(seed[key], null, 2) + '\n';
  fs.writeFileSync(tmpPath, content, 'utf-8');
  fs.renameSync(tmpPath, filePath);
  console.log(`[seed] 已写入: ${file} (${seed[key].length} 条)`);
}

console.log('[seed] 种子数据生成完成');
