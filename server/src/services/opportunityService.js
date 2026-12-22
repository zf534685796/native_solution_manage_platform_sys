// 商机业务服务：CRUD + 统计
import { db, nowIso } from '../db.js';
import { config } from '../config.js';
import { splitAndNormalizeScenarios } from '../ingest/scenarioNormalizer.js';

function rowToOpportunity(r) {
  return {
    id: r.id,
    source: r.source,
    customer_name: r.customer_name,
    org_name: r.org_name,
    project_name: r.project_name,
    budget_range: r.budget_range,
    sales_contact: r.sales_contact,
    branch_fde_contact: r.branch_fde_contact,
    hq_fde_owner: r.hq_fde_owner,
    current_status: r.current_status,
    stage: r.stage,
    excel_status: r.excel_status,
    progress_flag: r.progress_flag,
    project_code: r.project_code,
    ai_scenarios: listScenarios(r.id),
    ai_scenario_raw: r.ai_scenario_raw,
    risk_note: r.risk_note,
    risk_updated_at: r.risk_updated_at,
    is_manual: !!r.is_manual,
    updated_at: r.updated_at,
  };
}

function listScenarios(oppId) {
  return db.prepare('SELECT scenario_name, raw_label FROM opportunity_scenarios WHERE opportunity_id = ? ORDER BY scenario_name').all(oppId)
    .map((s) => ({ name: s.scenario_name, raw: s.raw_label }));
}

export function listOpportunities({ search = '', status = '', owner = '' } = {}) {
  let sql = 'SELECT * FROM opportunities WHERE 1=1';
  const params = [];
  if (search) {
    sql += ' AND (customer_name LIKE ? OR project_name LIKE ? OR org_name LIKE ? OR hq_fde_owner LIKE ?)';
    const q = `%${search}%`;
    params.push(q, q, q, q);
  }
  if (status) {
    sql += ' AND current_status = ?';
    params.push(status);
  }
  if (owner) {
    sql += ' AND (hq_fde_owner LIKE ? OR branch_fde_contact LIKE ?)';
    const o = `%${owner}%`;
    params.push(o, o);
  }
  sql += ' ORDER BY project_code, customer_name';
  const rows = db.prepare(sql).all(...params);
  return rows.map(rowToOpportunity);
}

export function getOpportunity(id) {
  const r = db.prepare('SELECT * FROM opportunities WHERE id = ?').get(id);
  return r ? rowToOpportunity(r) : null;
}

export function createOpportunity(input) {
  const now = nowIso();
  const key = makeKey(input.customer_name, input.project_name);
  const r = db.prepare(`INSERT INTO opportunities
    (source, source_key, customer_name, org_name, project_name, budget_range, sales_contact, branch_fde_contact,
     hq_fde_owner, current_status, stage, excel_status, progress_flag, project_code, ai_scenario_raw, risk_note,
     risk_updated_at, risk_updated_by, is_manual, manual_locked, created_at, updated_at)
    VALUES ('manual',?,?,?,?,?,?,?, ?,?,?,?,?,?,?,?, ?,?,1,1,?,?)`).run(
    key,
    input.customer_name || '', input.org_name || '', input.project_name || '',
    input.budget_range || '', input.sales_contact || '', input.branch_fde_contact || '',
    input.hq_fde_owner || '', input.current_status || '待补充', input.stage || '',
    input.excel_status || '', input.progress_flag || '', input.project_code || '',
    input.ai_scenario_raw || '', (input.risk_note || '').slice(0, config.riskNoteMaxLength),
    input.risk_note ? now : null, 'manual', now, now
  );
  const id = r.lastInsertRowid;
  syncScenarios(id, input.ai_scenarios || input.ai_scenario_raw || '');
  return getOpportunity(id);
}

export function updateOpportunity(id, input) {
  const existing = db.prepare('SELECT * FROM opportunities WHERE id = ?').get(id);
  if (!existing) return null;
  const now = nowIso();
  db.prepare(`UPDATE opportunities SET
    customer_name=?, org_name=?, project_name=?, budget_range=?, sales_contact=?, branch_fde_contact=?,
    hq_fde_owner=?, current_status=?, stage=?, excel_status=?, progress_flag=?, project_code=?,
    ai_scenario_raw=?, is_manual=1, manual_locked=1, updated_at=? WHERE id=?`).run(
    input.customer_name ?? existing.customer_name,
    input.org_name ?? existing.org_name,
    input.project_name ?? existing.project_name,
    input.budget_range ?? existing.budget_range,
    input.sales_contact ?? existing.sales_contact,
    input.branch_fde_contact ?? existing.branch_fde_contact,
    input.hq_fde_owner ?? existing.hq_fde_owner,
    input.current_status ?? existing.current_status,
    input.stage ?? existing.stage,
    input.excel_status ?? existing.excel_status,
    input.progress_flag ?? existing.progress_flag,
    input.project_code ?? existing.project_code,
    input.ai_scenario_raw ?? existing.ai_scenario_raw,
    now, id
  );
  if (input.risk_note !== undefined) {
    const note = String(input.risk_note || '').slice(0, config.riskNoteMaxLength);
    db.prepare('UPDATE opportunities SET risk_note=?, risk_updated_at=?, risk_updated_by=?, updated_at=? WHERE id=?')
      .run(note, now, 'manual', now, id);
  }
  syncScenarios(id, input.ai_scenarios || input.ai_scenario_raw || '');
  return getOpportunity(id);
}

export function updateRiskNote(id, riskNote, by = 'manual') {
  const existing = db.prepare('SELECT id FROM opportunities WHERE id = ?').get(id);
  if (!existing) return null;
  const now = nowIso();
  const note = String(riskNote || '').slice(0, config.riskNoteMaxLength);
  db.prepare('UPDATE opportunities SET risk_note=?, risk_updated_at=?, risk_updated_by=?, updated_at=? WHERE id=?')
    .run(note, now, by, now, id);
  return getOpportunity(id);
}

export function deleteOpportunity(id) {
  const r = db.prepare('DELETE FROM opportunities WHERE id = ?').run(id);
  return r.changes > 0;
}

function syncScenarios(oppId, source) {
  db.prepare('DELETE FROM opportunity_scenarios WHERE opportunity_id = ?').run(oppId);
  let scenarios = [];
  if (Array.isArray(source)) {
    scenarios = source.map((s) => (typeof s === 'string' ? { scenario_name: s, raw_label: s } : s));
  } else {
    scenarios = splitAndNormalizeScenarios(source);
  }
  const ins = db.prepare('INSERT OR IGNORE INTO opportunity_scenarios (opportunity_id, scenario_name, raw_label) VALUES (?, ?, ?)');
  for (const s of scenarios) ins.run(oppId, s.scenario_name || s.name, s.raw_label || s.raw || '');
}

function makeKey(customer, project) {
  return `${String(customer || '').replace(/\s+/g, '').toLowerCase()}::${String(project || '').replace(/\s+/g, '').toLowerCase()}`;
}

// 阶段排序（散点/柱状横轴顺序）
const STATUS_ORDER = [
  '前期对接', '需求沟通', '需求调研', '方案沟通', '立项沟通',
  '场景梳理与赋能', 'POC验证', '招投标', '意向洽谈中',
  '准备入场', '待签约', '已签约', '已部分签约', '交付中', '已上线', '待补充',
];
function statusRank(s) {
  const i = STATUS_ORDER.indexOf(s);
  return i === -1 ? 99 : i;
}

// 统计：阶段分布（散点 + 柱状）
export function stageDistribution() {
  const rows = db.prepare(`SELECT id, customer_name, project_name, current_status FROM opportunities ORDER BY current_status, project_code`).all();
  const groups = new Map();
  for (const r of rows) {
    const st = r.current_status || '待补充';
    if (!groups.has(st)) groups.set(st, []);
    groups.get(st).push(r);
  }
  const statuses = Array.from(groups.keys()).sort((a, b) => statusRank(a) - statusRank(b));
  const points = [];
  const bars = [];
  statuses.forEach((st, xi) => {
    const items = groups.get(st);
    bars.push({ status: st, count: items.length, index: xi });
    items.forEach((it, yi) => {
      points.push({
        status: st, x: xi, y: yi + 1,
        id: it.id, customer: it.customer_name, project: it.project_name,
        label: shortName(it.customer_name),
      });
    });
  });
  return { statuses, points, bars };
}

function shortName(name) {
  return String(name || '').replace(/(股份有限公司|有限责任公司|有限公司|集团|股份有限公司)/g, '').slice(0, 12);
}

// 统计：Agent 场景火山图（场景出现次数）
export function scenarioVolcano() {
  const rows = db.prepare(`SELECT s.scenario_name AS name, COUNT(*) AS cnt,
    GROUP_CONCAT(o.customer_name, '｜') AS customers
    FROM opportunity_scenarios s JOIN opportunities o ON o.id = s.opportunity_id
    GROUP BY s.scenario_name ORDER BY cnt DESC`).all();
  return rows.map((r) => ({
    name: r.name, count: r.cnt,
    customers: String(r.customers || '').split('｜').filter(Boolean),
  }));
}

export function listStatuses() {
  return db.prepare(`SELECT DISTINCT current_status AS status FROM opportunities WHERE current_status != '' ORDER BY current_status`).all().map((r) => r.status);
}
