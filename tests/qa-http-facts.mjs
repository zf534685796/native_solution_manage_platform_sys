// 验证阶段补充事实采集：通过真实 HTTP 调用与名单表交叉核对
// 说明：仅用于采集运行事实，不替代浏览器交互验收

import ExcelJS from 'exceljs';
import { writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const BASE = 'http://localhost:3999';
const ALT = 'http://localhost:4100';
const EXCEL = String.raw`D:\【04】2027年管理例行事项\2026年12月重点跟进项目\FDE客户名单盘点.xlsx`;
const ART = 'tests/qa-artifacts';
mkdirSync(ART, { recursive: true });

const facts = { collectedAt: new Date().toISOString(), checks: {}, errors: [] };

async function getJson(base, path, init) {
  const res = await fetch(`${base}${path}`, init);
  const text = await res.text();
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = text.slice(0, 300);
  }
  return { status: res.status, contentType: res.headers.get('content-type'), body };
}

async function readExcelOrgs() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(EXCEL);
  const ws = wb.getWorksheet('Sheet1') ?? wb.worksheets[0];
  const header = ws.getRow(1).values.slice(1).map((v) => String(v ?? '').replace(/\s/g, ''));
  const colIndex = (name) => header.findIndex((h) => h === name) + 1;
  const cCustomer = colIndex('客户名称');
  const cOrg = colIndex('机构');
  const map = new Map();
  let carriedOrg = '';
  for (let r = 2; r <= ws.rowCount; r += 1) {
    const row = ws.getRow(r);
    const orgRaw = String(row.getCell(cOrg).value ?? '').trim();
    if (orgRaw) carriedOrg = orgRaw;
    const customer = String(row.getCell(cCustomer).value ?? '').trim();
    if (customer && !map.has(customer)) map.set(customer, carriedOrg);
  }
  return { header, totalRows: ws.rowCount - 1, orgMapSize: map.size, map };
}

async function main() {
  // 1. 统一入口与健康检查
  const root = await getJson(BASE, '/');
  const health = await getJson(BASE, '/api/health');
  const assets = readdirSync('dist/assets');
  facts.checks.entry = {
    rootStatus: root.status,
    rootContentType: root.contentType,
    rootTitle: typeof root.body === 'string' ? (root.body.match(/<title>(.*?)<\/title>/) || [])[1] : null,
    rootHasRootDiv: typeof root.body === 'string' && root.body.includes('id="root"'),
    servedAssetsExist: assets,
    health: health.body,
  };

  // 2. 商机列表
  const opp = await getJson(BASE, '/api/opportunities');
  const items = opp.body.items ?? [];
  const key = (it) => `${it.customerName}||${it.projectName}`;
  const dupKeys = items.map(key).filter((k, i, arr) => arr.indexOf(k) !== i);
  const fieldNames = [
    'customerName',
    'projectName',
    'orgName',
    'budgetRange',
    'salesContact',
    'fdeContact',
    'hqFdeOwner',
    'status',
    'agentHighlights',
    'riskContent',
  ];

  const excel = await readExcelOrgs();
  let orgMatched = 0;
  let orgMismatched = 0;
  let orgMissingInExcel = 0;
  const orgMismatchSamples = [];
  for (const it of items) {
    const excelOrg = excel.map.get(String(it.customerName ?? '').trim());
    if (!it.customerName || excelOrg === undefined) {
      orgMissingInExcel += 1;
      continue;
    }
    const apiOrg = it.orgName === null || it.orgName === undefined ? '' : String(it.orgName);
    if (apiOrg === excelOrg) orgMatched += 1;
    else {
      orgMismatched += 1;
      if (orgMismatchSamples.length < 5) {
        orgMismatchSamples.push({ customer: it.customerName, api: apiOrg, excel: excelOrg });
      }
    }
  }

  facts.checks.opportunities = {
    status: opp.status,
    count: items.length,
    batchId: opp.body.batchId,
    refreshedAt: opp.body.refreshedAt,
    refreshIntervalMs: opp.body.refreshIntervalMs,
    stale: opp.body.stale,
    fieldCoverage: Object.fromEntries(fieldNames.map((f) => [f, items.filter((it) => it[f] !== undefined).length])),
    duplicateKeyCount: dupKeys.length,
    orgNullCount: items.filter((it) => it.orgName === null).length,
    orgNonEmptyCount: items.filter((it) => it.orgName).length,
    orgMatched,
    orgMismatched,
    orgMissingInExcel,
    orgMismatchSamples,
    excelTotalRows: excel.totalRows,
    excelHeaderColumns: excel.header.length,
    sampleRows: items.slice(0, 3).map((it) => ({
      customerName: it.customerName,
      projectName: it.projectName,
      orgName: it.orgName,
      status: it.status,
      budgetRange: it.budgetRange,
    })),
  };

  // 3. 状态分布
  const stats = await getJson(BASE, '/api/opportunities/stats/status');
  const dists = stats.body.distributions ?? [];
  facts.checks.statusStats = {
    status: stats.status,
    batchId: stats.body.batchId,
    sameBatchAsList: stats.body.batchId === opp.body.batchId,
    statusCount: dists.length,
    sumCounts: dists.reduce((s, d) => s + d.count, 0),
    listCount: items.length,
    distributions: dists.map((d) => ({ status: d.status, count: d.count, projects: d.projects.length })),
  };

  // 4. Agent 统计
  const agents = await getJson(BASE, '/api/opportunities/stats/agents');
  const agentList = agents.body.agents ?? [];
  facts.checks.agentStats = {
    status: agents.status,
    batchId: agents.body.batchId,
    sameBatchAsList: agents.body.batchId === opp.body.batchId,
    count: agentList.length,
    sumCounts: agentList.reduce((s, a) => s + a.count, 0),
    itemsWithAgentHighlights: items.filter((it) => (it.agentHighlights ?? '').trim()).length,
    suffixLeaks: agentList.filter((a) => /(智能体|Agent|助手|场景)$/i.test(a.agentName)).map((a) => a.agentName),
    agents: agentList,
  };

  // 5. 周报
  const weekly = await getJson(BASE, '/api/weekly-report');
  const witems = weekly.body.items ?? [];
  const weeklyFields = [
    'seq',
    'projectName',
    'organization',
    'includesLingeeAI',
    'salesPerson',
    'fdeConsultants',
    'weeklyProgress',
    'riskFocus',
    'nextWeekPlan',
  ];
  facts.checks.weekly = {
    status: weekly.status,
    weekRange: weekly.body.weekRange,
    lastUpdated: weekly.body.lastUpdated,
    dataStale: weekly.body.dataStale,
    count: witems.length,
    seqs: witems.map((i) => i.seq),
    fieldCoverage: Object.fromEntries(weeklyFields.map((f) => [f, witems.filter((i) => i[f] !== undefined).length])),
    placeholders: {
      noProgress: witems.filter((i) => i.weeklyProgress === '本周未提交进展').length,
      noRisk: witems.filter((i) => i.riskFocus === '未提及').length,
      noPlan: witems.filter((i) => i.nextWeekPlan === '下周暂无明确计划').length,
      orgUnmatched: witems.filter((i) => i.organization === '未匹配').length,
      fdeUnconfigured: witems.filter((i) => i.fdeConsultants === '未配置').length,
    },
    firstTwo: witems.slice(0, 2),
  };

  // 6. 门户接口
  const ann = await getJson(BASE, '/api/announcements');
  const doc = await getJson(BASE, '/api/documents');
  const kbCat = await getJson(BASE, '/api/kb/categories');
  const kbEntry = await getJson(BASE, '/api/kb/entries');
  const dash = await getJson(BASE, '/api/dashboard/stats');
  const annId = ann.body.items?.[0]?.id;
  const annDetail = annId ? await getJson(BASE, `/api/announcements/${annId}`) : { status: null };
  const missing = await getJson(BASE, '/api/announcements/not-exist-id');
  facts.checks.portal = {
    announcements: { status: ann.status, count: ann.body.items?.length ?? 0 },
    announcementDetail: { status: annDetail.status, title: annDetail.body?.title ?? null },
    missingDetail: { status: missing.status, code: missing.body?.code ?? null },
    documents: { status: doc.status, count: doc.body.items?.length ?? 0 },
    kbCategories: { status: kbCat.status, count: kbCat.body.items?.length ?? 0 },
    kbEntries: { status: kbEntry.status, count: kbEntry.body.items?.length ?? 0 },
    dashboard: { status: dash.status, summary: dash.body?.summary, metrics: dash.body?.metrics?.length ?? 0 },
  };

  // 7. 风险事项保存与跨进程读回
  const target = items[0];
  if (target) {
    const marker = `QA验证风险-${Date.now()}`;
    const save = await getJson(BASE, '/api/opportunities/risk', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerName: target.customerName, projectName: target.projectName, riskContent: marker }),
    });
    const readBack3999 = await getJson(BASE, '/api/opportunities');
    const hit3999 = (readBack3999.body.items ?? []).find((it) => key(it) === key(target));
    const readBack4100 = await getJson(ALT, '/api/opportunities');
    const hit4100 = (readBack4100.body.items ?? []).find((it) => key(it) === key(target));
    const tooLong = await getJson(BASE, '/api/opportunities/risk', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerName: target.customerName, projectName: target.projectName, riskContent: 'x'.repeat(201) }),
    });
    const match4100 = hit4100 ? (readBack4100.body.items ?? []).find((it) => key(it) === key(target)) : null;
    facts.checks.risk = {
      saveStatus: save.status,
      saveEcho: save.body?.riskContent === marker,
      readBackInSameProcess: hit3999?.riskContent === marker,
      readBackInOtherProcess: match4100?.riskContent === marker,
      otherProcessBatchId: readBack4100.body.batchId,
      tooLongStatus: tooLong.status,
      tooLongCode: tooLong.body?.code ?? null,
      marker,
    };
    // 清理：恢复为空，避免污染业务数据
    const clear = await getJson(BASE, '/api/opportunities/risk', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerName: target.customerName, projectName: target.projectName, riskContent: '' }),
    });
    const afterClear = await getJson(BASE, '/api/opportunities');
    const clearedRow = (afterClear.body.items ?? []).find((it) => key(it) === key(target));
    facts.checks.risk.clearStatus = clear.status;
    facts.checks.risk.cleared = (clearedRow?.riskContent ?? '') === '';
  }

  // 8. 测试控制实例的刷新能力（独立实例 4100）
  try {
    const altHealth = await getJson(ALT, '/api/health');
    const before = await getJson(ALT, '/api/opportunities');
    const trigger = await getJson(ALT, '/api/test/opportunity-refresh', { method: 'POST' });
    const after = await getJson(ALT, '/api/opportunities');
    const wBefore = await getJson(ALT, '/api/weekly-report');
    const wTrigger = await getJson(ALT, '/api/test/refresh', { method: 'POST' });
    facts.checks.testControls = {
      altHealth: altHealth.body,
      beforeBatch: before.body.batchId,
      triggerStatus: trigger.status,
      newBatch: trigger.body.batchId,
      afterBatch: after.body.batchId,
      batchChanged: before.body.batchId !== after.body.batchId,
      weeklyBefore: wBefore.body.lastUpdated,
      weeklyRefreshStatus: wTrigger.status,
      weeklyAfter: wTrigger.body.lastUpdated,
      weeklyChanged: wBefore.body.lastUpdated !== wTrigger.body.lastUpdated,
    };
  } catch (err) {
    facts.checks.testControls = { error: String(err) };
  }

  writeFileSync(join(ART, 'http-facts.json'), JSON.stringify(facts, null, 2), 'utf8');
  console.log(JSON.stringify(facts, null, 2));
}

main().catch((err) => {
  facts.errors.push(String(err && err.stack ? err.stack : err));
  writeFileSync(join(ART, 'http-facts.json'), JSON.stringify(facts, null, 2), 'utf8');
  console.log(JSON.stringify(facts, null, 2));
  process.exit(1);
});