/**
 * 后端 API 进程内验证脚本。
 *
 * 环境防火墙阻止 127.0.0.1 TCP 连接，无法通过 curl/HTTP 测试。
 * 本脚本通过 Hono app.fetch() 在进程内直接调用路由，验证全部 8 个 GET 接口
 * 及错误场景（limit 校验、不存在 ID 404）。
 *
 * 运行: node scripts/test-api.mjs
 */

import { rmSync } from 'node:fs';
import path from 'node:path';
import { createApp } from '../src/app.js';

// 使用临时数据目录
const testDataDir = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\//, '')),
  '..',
  '.temp',
  'test-api-data',
);

// 清理旧数据
rmSync(testDataDir, { recursive: true, force: true });
process.env.DATA_DIR = testDataDir;

// createApp 会读取 process.env.DATA_DIR
const app = createApp(false);

let pass = 0;
let fail = 0;

/**
 * 调用 Hono app.fetch 并断言响应。
 */
async function check(label, request, assertions) {
  try {
    const res = await app.fetch(request);
    const body = await res.json();
    for (const assertion of assertions) {
      const ok = assertion.test(res, body);
      if (ok) {
        // assertion passed
      } else {
        throw new Error(assertion.label);
      }
    }
    console.log(`  [PASS] ${label} — ${res.status}`);
    pass++;
  } catch (err) {
    console.log(`  [FAIL] ${label} — ${err.message}`);
    fail++;
  }
}

function req(url, method = 'GET') {
  return new Request(`http://localhost${url}`, { method });
}

console.log('=== 后端 API 进程内验证 ===\n');

// --- 收集真实 ID ---
const annRes = await app.fetch(req('/api/announcements'));
const annBody = await annRes.json();
const annId = annBody.items[0].id;

const docRes = await app.fetch(req('/api/documents'));
const docBody = await docRes.json();
const docId = docBody.items[0].id;

const catRes = await app.fetch(req('/api/kb/categories'));
const catBody = await catRes.json();
const catId = catBody.items[0].id;

const entryRes = await app.fetch(req('/api/kb/entries'));
const entryBody = await entryRes.json();
const entryId = entryBody.items[0].id;

console.log('1. GET /api/announcements');
await check('默认返回公告列表', req('/api/announcements'), [
  { label: '状态码 200', test: (r) => r.status === 200 },
  { label: '返回 items 数组', test: (r, b) => Array.isArray(b.items) && b.items.length > 0 },
  { label: '包含 id/title/content/created_at/updated_at', test: (r, b) => {
    const i = b.items[0];
    return i.id && i.title && i.content && i.created_at && i.updated_at;
  }},
]);

await check('limit=1 限制返回条数', req('/api/announcements?limit=1'), [
  { label: '状态码 200', test: (r) => r.status === 200 },
  { label: '仅返回 1 条', test: (r, b) => b.items.length === 1 },
]);

await check('limit=abc 返回 400', req('/api/announcements?limit=abc'), [
  { label: '状态码 400', test: (r) => r.status === 400 },
  { label: 'error.code = INVALID_PARAM', test: (r, b) => b.error?.code === 'INVALID_PARAM' },
]);

await check('limit=0 返回 400', req('/api/announcements?limit=0'), [
  { label: '状态码 400', test: (r) => r.status === 400 },
]);

await check('limit=101 返回 400', req('/api/announcements?limit=101'), [
  { label: '状态码 400', test: (r) => r.status === 400 },
]);

console.log('\n2. GET /api/announcements/:id');
await check('返回公告详情', req(`/api/announcements/${annId}`), [
  { label: '状态码 200', test: (r) => r.status === 200 },
  { label: 'id 匹配', test: (r, b) => b.id === annId },
]);

await check('不存在 ID 返回 404', req('/api/announcements/00000000-0000-4000-8000-000000000000'), [
  { label: '状态码 404', test: (r) => r.status === 404 },
  { label: 'error.code = NOT_FOUND', test: (r, b) => b.error?.code === 'NOT_FOUND' },
]);

console.log('\n3. GET /api/documents');
await check('默认返回文档列表', req('/api/documents'), [
  { label: '状态码 200', test: (r) => r.status === 200 },
  { label: '返回 items 数组', test: (r, b) => Array.isArray(b.items) && b.items.length > 0 },
]);

console.log('\n4. GET /api/documents/:id');
await check('返回文档详情', req(`/api/documents/${docId}`), [
  { label: '状态码 200', test: (r) => r.status === 200 },
  { label: 'id 匹配', test: (r, b) => b.id === docId },
]);

await check('不存在 ID 返回 404', req('/api/documents/00000000-0000-4000-8000-000000000000'), [
  { label: '状态码 404', test: (r) => r.status === 404 },
]);

console.log('\n5. GET /api/kb/categories');
await check('返回分类列表', req('/api/kb/categories'), [
  { label: '状态码 200', test: (r) => r.status === 200 },
  { label: '返回 items 数组', test: (r, b) => Array.isArray(b.items) && b.items.length > 0 },
  { label: '包含 id/name/description/created_at', test: (r, b) => {
    const i = b.items[0];
    return i.id && i.name && i.created_at;
  }},
]);

console.log('\n6. GET /api/kb/entries');
await check('默认返回条目列表', req('/api/kb/entries'), [
  { label: '状态码 200', test: (r) => r.status === 200 },
  { label: '返回 items 数组', test: (r, b) => Array.isArray(b.items) && b.items.length > 0 },
  { label: '包含 category_id', test: (r, b) => !!b.items[0].category_id },
]);

await check('category_id 筛选', req(`/api/kb/entries?category_id=${catId}`), [
  { label: '状态码 200', test: (r) => r.status === 200 },
  { label: '所有条目 category_id 匹配', test: (r, b) => b.items.every((e) => e.category_id === catId) },
]);

await check('非法 category_id 返回 400', req('/api/kb/entries?category_id=invalid'), [
  { label: '状态码 400', test: (r) => r.status === 400 },
  { label: 'error.code = INVALID_PARAM', test: (r, b) => b.error?.code === 'INVALID_PARAM' },
]);

console.log('\n7. GET /api/kb/entries/:id');
await check('返回条目详情', req(`/api/kb/entries/${entryId}`), [
  { label: '状态码 200', test: (r) => r.status === 200 },
  { label: 'id 匹配', test: (r, b) => b.id === entryId },
]);

await check('不存在 ID 返回 404', req('/api/kb/entries/00000000-0000-4000-8000-000000000000'), [
  { label: '状态码 404', test: (r) => r.status === 404 },
]);

console.log('\n8. GET /api/dashboard/stats');
await check('返回看板统计', req('/api/dashboard/stats'), [
  { label: '状态码 200', test: (r) => r.status === 200 },
  { label: '包含 summary', test: (r, b) => {
    const s = b.summary;
    return typeof s.announcement_count === 'number' &&
      typeof s.document_count === 'number' &&
      typeof s.kb_entry_count === 'number' &&
      typeof s.kb_category_count === 'number';
  }},
  { label: '包含 metrics 数组', test: (r, b) => Array.isArray(b.metrics) && b.metrics.length > 0 },
  { label: 'metric 包含 id/metric_key/metric_value/metric_label/updated_at', test: (r, b) => {
    const m = b.metrics[0];
    return m.id && m.metric_key && m.metric_value && m.metric_label && m.updated_at;
  }},
]);

// --- 验证首次启动写入种子数据 ---
console.log('\n=== 首次启动种子数据验证 ===');
const fs = await import('node:fs');
const dataFiles = ['announcements.json', 'documents.json', 'kb_categories.json', 'kb_entries.json', 'dashboard_metrics.json'];
let seedOk = true;
for (const f of dataFiles) {
  const fp = path.join(testDataDir, f);
  if (fs.existsSync(fp)) {
    const data = JSON.parse(fs.readFileSync(fp, 'utf-8'));
    console.log(`  [PASS] ${f} — ${data.length} 条`);
  } else {
    console.log(`  [FAIL] ${f} — 文件不存在`);
    seedOk = false;
  }
}
if (seedOk) pass++;
else fail++;

console.log(`\n=== 结果: ${pass} 通过, ${fail} 失败 ===`);
process.exit(fail > 0 ? 1 : 0);
