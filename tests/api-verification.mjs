// QA 应用层验证脚本 — 在进程内驱动真实 Hono 路由 + 真实 node:sqlite + 真实 Excel/文件夹数据源
// 用途：补齐后端数据通路的运行证据（浏览器不可用环境下不替代 UI 验收）
// 运行：node tests/api-verification.mjs

import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { Hono } from 'hono';
import { initDatabase, closeDatabase } from '../dist/backend/src/db/database.js';
import { OpportunityService } from '../dist/backend/src/services/OpportunityService.js';
import { createOpportunitiesRouter } from '../dist/backend/src/routes/opportunities.js';
import { FIXED_MEMBERS } from '../dist/backend/src/config.js';

const EXCEL_PATH = process.env.EXCEL_PATH;
const PROJECT_FOLDER_PATH = process.env.PROJECT_FOLDER_PATH;
const DB_PATH = path.resolve('tests/.tmp/qa-verify.db');

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`);
}

function splitContacts(v) {
  return String(v ?? '')
    .split(/[、,，;；\n\r\t|/]+/)
    .map(s => s.trim())
    .filter(Boolean);
}

/** 独立解析真实 Excel，得到表头与行数据 */
async function readExcel() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(EXCEL_PATH);
  const ws = wb.worksheets[0];
  const headers = [];
  ws.getRow(1).eachCell((c, n) => { headers[n] = String(c.text ?? '').trim(); });
  const rows = [];
  for (let r = 2; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const obj = {};
    let has = false;
    row.eachCell({ includeEmpty: true }, (c, n) => {
      const h = headers[n];
      if (h) { obj[h] = c.value == null ? '' : String(c.value).trim(); if (obj[h]) has = true; }
    });
    if (has) rows.push(obj);
  }
  return { headers: headers.filter(Boolean), rows };
}

async function main() {
  if (!EXCEL_PATH || !fs.existsSync(EXCEL_PATH)) throw new Error('EXCEL_PATH 不存在: ' + EXCEL_PATH);
  if (!PROJECT_FOLDER_PATH || !fs.existsSync(PROJECT_FOLDER_PATH)) throw new Error('PROJECT_FOLDER_PATH 不存在: ' + PROJECT_FOLDER_PATH);

  // ---- 1. 真实数据源解析 ----
  const { headers, rows } = await readExcel();
  // 业务字段 ↔ 真实表头（含需求别名），正向核对真实文件能否支撑 7 个展示字段
  const fieldAliases = {
    customerName: ['客户名称'],
    projectName: ['项目名称'],
    budgetRange: ['预算金额范围', '灵基合同金额', '灵基产品金额'],
    salesContact: ['机构销售对接人', '销售'],
    fdeContact: ['机构FDE对接人', '机构FDE'],
    hqFdeOwner: ['总部FDE负责人', '本部FDE', '组织负责'],
    status: ['状态', '当前状态'],
    agentHighlights: ['亮点/智能体', '亮点'],
  };
  const norm = s => String(s).replace(/[\s\u3000]+/g, '');
  const mappedFields = Object.entries(fieldAliases)
    .filter(([, aliases]) => headers.some(h => aliases.some(a => norm(h) === norm(a) || norm(h).startsWith(norm(a)))))
    .map(([f]) => f);
  check('真实 Excel 表头可映射业务字段（缺项目名称列时允许以客户名称回填）',
    mappedFields.length >= 7 && mappedFields.filter(f => f !== 'projectName').length === 7,
    `可映射=${mappedFields.join(',')} 表头=[${headers.join('|')}] 数据行=${rows.length}`);

  const folderNames = fs.readdirSync(PROJECT_FOLDER_PATH, { withFileTypes: true })
    .filter(e => e.isDirectory()).map(e => e.name).sort();

  // 独立计算集合A（固定三人命中），按真实表头取对接人字段
  const memberSet = new Set(FIXED_MEMBERS);
  const pick = (row, aliases) => {
    for (const a of aliases) {
      const key = Object.keys(row).find(k => norm(k) === norm(a) || norm(k).startsWith(norm(a)));
      if (key && row[key]) return row[key];
    }
    return '';
  };
  const expectedA = new Set();
  for (const row of rows) {
    const contacts = [
      ...splitContacts(pick(row, fieldAliases.salesContact)),
      ...splitContacts(pick(row, fieldAliases.fdeContact)),
      ...splitContacts(pick(row, fieldAliases.hqFdeOwner)),
    ];
    const customer = pick(row, fieldAliases.customerName);
    const project = pick(row, fieldAliases.projectName) || customer;
    if (customer && contacts.some(c => memberSet.has(c))) expectedA.add(`${customer}\u0000${project}`);
  }

  // ---- 2. 启动应用（进程内）----
  fs.rmSync(path.dirname(DB_PATH), { recursive: true, force: true });
  initDatabase(DB_PATH);
  const cfg = {
    port: 0, dbPath: DB_PATH, excelPath: EXCEL_PATH, projectFolderPath: PROJECT_FOLDER_PATH,
    workspaceMemberSource: 'local', workspaceMemberConfig: '',
  };
  const app = new Hono();
  app.route('/api/opportunities', createOpportunitiesRouter(new OpportunityService(cfg)));

  const call = async (p, init) => {
    const res = await app.fetch(new Request('http://qa.local' + p, init));
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* 非 JSON */ }
    return { status: res.status, json, text };
  };

  // ---- 3. AC-01 数据通路 ----
  const list = await call('/api/opportunities');
  check('GET /api/opportunities 返回 200', list.status === 200, `status=${list.status}`);
  const items = list.json?.items ?? [];
  const keys = items.map(i => `${i.customerName}\u0000${i.projectName}`);
  check('返回商机数 > 0', items.length > 0, `items=${items.length}`);
  check('客户名称+项目名称 无重复', new Set(keys).size === keys.length, `unique=${new Set(keys).size}/${keys.length}`);
  const fields = ['customerName', 'projectName', 'budgetRange', 'salesContact', 'fdeContact', 'hqFdeOwner', 'status', 'agentHighlights', 'riskContent'];
  check('每行均含 9 个约定字段', items.every(i => fields.every(f => f in i)), `字段=${fields.join(',')}`);
  const missingA = [...expectedA].filter(k => !keys.includes(k));
  check('集合A（张飞/李志强/齐欢欢命中）全部纳入', missingA.length === 0, `期望A=${expectedA.size} 缺失=${missingA.length}`);
  const itemProjectNames = new Set(items.map(i => i.projectName));
  const missingFolders = folderNames.filter(n => !itemProjectNames.has(n));
  check('集合B（项目文件夹子目录）全部纳入', missingFolders.length === 0, `文件夹=${folderNames.length} 缺失=${missingFolders.length}`);
  const aItemSample = items.find(i => expectedA.has(`${i.customerName}\u0000${i.projectName}`));
  check('集合A行 7 个业务字段取自 Excel（示例行非空）',
    !!aItemSample && aItemSample.projectName !== '' && aItemSample.customerName !== '' && aItemSample.status !== '',
    aItemSample ? `示例=${aItemSample.customerName}/${aItemSample.projectName}/状态=${aItemSample.status}` : `无示例（期望A=${expectedA.size}）`);

  // ---- 4. AC-02 风险事项保存与读回（真实 SQLite 文件）----
  const target = items.find(i => i.customerName && i.projectName) ?? { customerName: '', projectName: '' };
  check('存在可用于风险事项验证的商机行', !!(target.customerName && target.projectName), `items=${items.length}`);
  const riskText = 'QA验证风险事项-预算审批延迟';
  const put1 = await call('/api/opportunities/risk', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: target.customerName, projectName: target.projectName, riskContent: riskText }),
  });
  check('PUT 保存风险事项返回 200 且回显一致', put1.status === 200 && put1.json?.riskContent === riskText, `status=${put1.status} body=${put1.text.slice(0, 120)}`);

  const list2 = await call('/api/opportunities');
  const readBack = (list2.json?.items ?? []).find(i => i.customerName === target.customerName && i.projectName === target.projectName);
  check('重新加载可读回已保存风险事项', readBack?.riskContent === riskText, `读回=${readBack?.riskContent}`);

  // 关闭并用同一文件重新初始化，验证落盘持久化
  closeDatabase();
  initDatabase(DB_PATH);
  const app2 = new Hono();
  app2.route('/api/opportunities', createOpportunitiesRouter(new OpportunityService(cfg)));
  const res2 = await app2.fetch(new Request('http://qa.local/api/opportunities'));
  const items2 = (await res2.json()).items ?? [];
  const readBack2 = items2.find(i => i.customerName === target.customerName && i.projectName === target.projectName);
  check('进程重连数据库后仍可读回风险事项（会话持久化）', readBack2?.riskContent === riskText, `读回=${readBack2?.riskContent}`);

  const over = await call('/api/opportunities/risk', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: target.customerName, projectName: target.projectName, riskContent: 'x'.repeat(201) }),
  });
  check('超过 200 字符返回 400 RISK_CONTENT_TOO_LONG', over.status === 400 && over.json?.code === 'RISK_CONTENT_TOO_LONG', `status=${over.status} code=${over.json?.code}`);
  const exactly200 = await call('/api/opportunities/risk', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: target.customerName, projectName: target.projectName, riskContent: 'y'.repeat(200) }),
  });
  check('恰好 200 字符可保存', exactly200.status === 200, `status=${exactly200.status}`);
  const missingField = await call('/api/opportunities/risk', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: '', projectName: target.projectName, riskContent: 'x' }),
  });
  check('缺少 customerName 返回 400 MISSING_REQUIRED_FIELD', missingField.status === 400 && missingField.json?.code === 'MISSING_REQUIRED_FIELD', `status=${missingField.status} code=${missingField.json?.code}`);

  // 还原风险事项为空，避免污染
  await call('/api/opportunities/risk', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: target.customerName, projectName: target.projectName, riskContent: '' }),
  });

  // ---- 5. AC-03 状态分布统计 ----
  const st = await call('/api/opportunities/stats/status');
  const dists = st.json?.distributions ?? [];
  check('GET stats/status 返回 200 且非空', st.status === 200 && dists.length > 0, `status=${st.status} districts=${dists.length}`);
  const withStatus = items2.filter(i => i.status !== '').length;
  const sumCount = dists.reduce((s, d) => s + d.count, 0);
  check('状态统计 count 之和 = 商机总数（无状态项目归入“未设置”）', sumCount === items.length, `sum=${sumCount} items=${items.length}`);
  check('每个状态的 projects 数与 count 一致', dists.every(d => Array.isArray(d.projects) && d.projects.length === d.count), dists.map(d => `${d.status}:${d.count}`).join(','));
  const excelStatuses = new Set(rows.map(r => norm(pick(r, fieldAliases.status))).filter(Boolean));
  check('状态维度值均来自 Excel 状态列（另含“未设置”归集桶）',
    dists.every(d => d.status === '(未设置)' || [...excelStatuses].some(s => s === norm(d.status))),
    `状态值=${dists.map(d => d.status).join(',')}`);

  // ---- 6. AC-04 Agent 场景统计 ----
  const ag = await call('/api/opportunities/stats/agents');
  const agents = ag.json?.agents ?? [];
  check('GET stats/agents 返回 200 且非空', ag.status === 200 && agents.length > 0, `status=${ag.status} agents=${agents.length}`);
  check('Agent 名称未重复（相似名称已合并）', new Set(agents.map(a => a.agentName)).size === agents.length, agents.map(a => `${a.agentName}:${a.count}`).join(','));
  const maxCount = Math.max(...agents.map(a => a.count));
  check('Agent 出现次数不超过项目总数', maxCount <= items2.length, `max=${maxCount} items=${items2.length}`);

  closeDatabase();

  const failed = results.filter(r => !r.ok);
  console.log(`\n===== 汇总: ${results.length - failed.length}/${results.length} 通过 =====`);
  if (failed.length) { console.log('失败项: ' + failed.map(f => f.name).join('; ')); process.exitCode = 1; }
}

main().catch(e => { console.error('脚本异常:', e); process.exitCode = 2; });
