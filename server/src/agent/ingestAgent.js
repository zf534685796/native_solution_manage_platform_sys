// Agent 自动录入助手：扫描本地文件 → 并集去重 → 增量入库（保留手工编辑）
import { db, nowIso, setSetting } from '../db.js';
import { readExcelRows, filterTeamRows, excelRowToOpportunity } from '../ingest/excelSource.js';
import { scanFolders, folderToOpportunity, folderToWeeklyEntries } from '../ingest/folderSource.js';
import { describeSource } from '../config.js';
import { normalizeCustomer } from '../ingest/customers.js';

function log() {
  return { ts: new Date().toISOString(), msg: Array.from(arguments).join(' ') };
}

// 并集去重：Excel 成员相关行 ∪ 文件夹所有项目
export function buildOpportunityUniverse() {
  const steps = [];
  const { file, mtime, rows, error } = readExcelRows();
  if (error) steps.push(log('Excel 读取失败：', error, '路径：', file));
  else steps.push(log(`Excel 读取完成：${rows.length} 行，文件：`, file));

  const teamRows = error ? [] : filterTeamRows(rows);
  steps.push(log(`筛选本空间成员（张飞/李志强/齐欢欢）相关 Excel 行：${teamRows.length} 条`));

  const excelOpps = teamRows.map((r) => excelRowToOpportunity(r, file, mtime));
  // Excel 客户列表（含场景），供文件夹匹配
  const excelCustomers = excelOpps.map((o) => ({
    name: o.customer_name,
    org_name: o.org_name,
    scenarios: o.scenarios,
    budget_range: o.budget_range,
    sales_contact: o.sales_contact,
    branch_fde_contact: o.branch_fde_contact,
    hq_fde_owner: o.hq_fde_owner,
    excel_status: o.excel_status,
    ai_scenario_raw: o.ai_scenario_raw,
  }));

  const { folders, error: fErr } = scanFolders();
  if (fErr) steps.push(log('项目目录扫描失败：', fErr));
  else steps.push(log(`项目文件夹扫描完成：${folders.length} 个`));

  const folderOpps = folders.map((f) => folderToOpportunity(f, excelCustomers));
  const matchedFolderCount = folderOpps.filter((o) => o.source === 'excel+folder').length;
  steps.push(log(`文件夹与 Excel 客户匹配：${matchedFolderCount}/${folderOpps.length} 命中`));

  // 并集去重：source_key = 归一化客户名 + 项目名
  const map = new Map();
  for (const o of excelOpps) {
    const key = makeKey(o.customer_name, o.project_name);
    if (!map.has(key)) {
      o._folders = [];
      map.set(key, o);
    }
  }
  for (const o of folderOpps) {
    const key = makeKey(o.customer_name, o.project_name);
    // 文件夹优先覆盖项目名称与阶段
    const existing = map.get(key);
    if (existing) {
      existing.source = 'excel+folder';
      existing.project_name = o.project_name || existing.project_name;
      existing.current_status = o.current_status || existing.current_status;
      existing.stage = o.stage || existing.stage;
      existing.progress_flag = o.progress_flag;
      existing.project_code = o.project_code;
      existing.source_file = o.source_file;
      existing.source_mtime = o.source_mtime;
      if (existing.budget_range === '') existing.budget_range = o.budget_range;
      existing._folder = o._folder;
    } else {
      o._folders = [];
      map.set(key, o);
    }
  }

  const universe = Array.from(map.values());
  steps.push(log(`并集去重后商机总数：${universe.length}（Excel 成员 ${excelOpps.length} + 文件夹新增 ${universe.length - excelOpps.length}）`));
  return { universe, folders, excelOpps, steps, sourceInfo: describeSource() };
}

// 去重键：归一化客户核心名（Excel 无「项目名称」列，按客户去重；
// 同一客户在 Excel 与文件夹中各有一条时合并为 excel+folder）
function makeKey(customer /* project */) {
  return normalizeCustomer(customer);
}

// 写入商机（增量 upsert，保留 risk_note 与手工编辑）
export function applyOpportunities(universe, trigger) {
  const counts = { inserted: 0, updated: 0, skipped: 0, total: universe.length };
  const tx = db.exec.bind(null, 'BEGIN');
  try {
    db.exec('BEGIN');
    const find = db.prepare('SELECT id, risk_note, manual_locked, is_manual FROM opportunities WHERE source_key = ?');
    const insert = db.prepare(`INSERT INTO opportunities
      (source, source_key, customer_name, org_name, project_name, budget_range, sales_contact,
       branch_fde_contact, hq_fde_owner, current_status, stage, excel_status, progress_flag, project_code,
       ai_scenario_raw, risk_note, source_file, source_excel_row, source_mtime, is_manual, manual_locked,
       created_at, updated_at)
      VALUES (@source,@source_key,@customer_name,@org_name,@project_name,@budget_range,@sales_contact,
        @branch_fde_contact,@hq_fde_owner,@current_status,@stage,@excel_status,@progress_flag,@project_code,
        @ai_scenario_raw,@risk_note,@source_file,@source_excel_row,@source_mtime,@is_manual,@manual_locked,
        @created_at,@updated_at)`);
    const update = db.prepare(`UPDATE opportunities SET
      source=@source, customer_name=@customer_name, org_name=@org_name, project_name=@project_name,
      budget_range=@budget_range, sales_contact=@sales_contact, branch_fde_contact=@branch_fde_contact,
      hq_fde_owner=@hq_fde_owner, current_status=@current_status, stage=@stage, excel_status=@excel_status,
      progress_flag=@progress_flag, project_code=@project_code, ai_scenario_raw=@ai_scenario_raw,
      source_file=@source_file, source_excel_row=@source_excel_row, source_mtime=@source_mtime, updated_at=@updated_at
      WHERE id=@id`);
    const delScen = db.prepare('DELETE FROM opportunity_scenarios WHERE opportunity_id = ?');
    const insScen = db.prepare('INSERT OR IGNORE INTO opportunity_scenarios (opportunity_id, scenario_name, raw_label) VALUES (?, ?, ?)');

    for (const o of universe) {
      const key = makeKey(o.customer_name, o.project_name);
      const existing = find.get(key);
      const now = nowIso();
      if (!existing) {
        const r = insert.run({
          source: o.source, source_key: key, customer_name: o.customer_name, org_name: o.org_name || '',
          project_name: o.project_name || '', budget_range: o.budget_range || '', sales_contact: o.sales_contact || '',
          branch_fde_contact: o.branch_fde_contact || '', hq_fde_owner: o.hq_fde_owner || '',
          current_status: o.current_status || '待补充', stage: o.stage || '', excel_status: o.excel_status || '',
          progress_flag: o.progress_flag || '', project_code: o.project_code || '',
          ai_scenario_raw: o.ai_scenario_raw || '', risk_note: '', source_file: o.source_file || '',
          source_excel_row: o.source_excel_row || null, source_mtime: o.source_mtime || null,
          is_manual: 0, manual_locked: 0, created_at: now, updated_at: now,
        });
        const id = r.lastInsertRowid;
        for (const s of o.scenarios || []) insScen.run(id, s.scenario_name, s.raw_label);
        counts.inserted++;
      } else {
        if (existing.is_manual || existing.manual_locked) {
          // 仅更新非核心字段（阶段、来源信息），保留手工核心字段
          counts.skipped++;
          continue;
        }
        update.run({
          source: o.source, customer_name: o.customer_name, org_name: o.org_name || '',
          project_name: o.project_name || '', budget_range: o.budget_range || '',
          sales_contact: o.sales_contact || '', branch_fde_contact: o.branch_fde_contact || '',
          hq_fde_owner: o.hq_fde_owner || '', current_status: o.current_status || '待补充',
          stage: o.stage || '', excel_status: o.excel_status || '', progress_flag: o.progress_flag || '',
          project_code: o.project_code || '', ai_scenario_raw: o.ai_scenario_raw || '',
          source_file: o.source_file || '', source_excel_row: o.source_excel_row || null,
          source_mtime: o.source_mtime || null, updated_at: now, id: existing.id,
        });
        delScen.run(existing.id);
        for (const s of o.scenarios || []) insScen.run(existing.id, s.scenario_name, s.raw_label);
        counts.updated++;
      }
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  setSetting('last_opportunities_sync', nowIso());
  return counts;
}

// 周报录入
export function applyWeekly(trigger) {
  const { universe, folders, steps } = buildOpportunityUniverse();
  const counts = { inserted: 0, updated: 0, skipped: 0, total: 0 };
  const oppByCustomer = new Map();
  for (const o of universe) {
    oppByCustomer.set(String(o.customer_name).replace(/\s+/g, '').toLowerCase(), o);
  }
  db.exec('BEGIN');
  try {
    const find = db.prepare('SELECT id FROM weekly_reports WHERE week_start = ? AND project_name = ?');
    const insert = db.prepare(`INSERT INTO weekly_reports
      (week_start, week_end, opportunity_id, project_name, customer_name, org_name, has_lingee_ai, ai_evidence,
       sales_person, fde_consultant, progress_points, risk_focus, next_plan, source_file, source_mtime, updated_at)
      VALUES (@week_start,@week_end,@opportunity_id,@project_name,@customer_name,@org_name,@has_lingee_ai,@ai_evidence,
        @sales_person,@fde_consultant,@progress_points,@risk_focus,@next_plan,@source_file,@source_mtime,@updated_at)`);
    const update = db.prepare(`UPDATE weekly_reports SET
      week_end=@week_end, opportunity_id=@opportunity_id, customer_name=@customer_name, org_name=@org_name,
      has_lingee_ai=@has_lingee_ai, ai_evidence=@ai_evidence, sales_person=@sales_person, fde_consultant=@fde_consultant,
      progress_points=@progress_points, risk_focus=@risk_focus, next_plan=@next_plan, source_file=@source_file,
      source_mtime=@source_mtime, updated_at=@updated_at WHERE id=@id`);

    for (const f of folders) {
      const matchedOpp = folderOppMatch(f, universe);
      const entries = folderToWeeklyEntries(f, matchedOpp ? matchedOpp._id : null, matchedOpp);
      counts.total += entries.length;
      for (const e of entries) {
        const now = nowIso();
        const existing = find.get(e.week_start, e.project_name);
        const payload = {
          week_start: e.week_start, week_end: e.week_end, opportunity_id: e.opportunity_id,
          project_name: e.project_name, customer_name: e.customer_name || '', org_name: e.org_name || '',
          has_lingee_ai: e.has_lingee_ai, ai_evidence: e.ai_evidence || '', sales_person: e.sales_person || '',
          fde_consultant: e.fde_consultant || '', progress_points: JSON.stringify(e.progress_points),
          risk_focus: e.risk_focus || '', next_plan: JSON.stringify(e.next_plan),
          source_file: e.source_file || '', source_mtime: e.source_mtime || null, updated_at: now,
        };
        if (!existing) {
          insert.run(payload);
          counts.inserted++;
        } else {
          update.run({ ...payload, id: existing.id });
          counts.updated++;
        }
      }
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  setSetting('last_weekly_sync', nowIso());
  steps.push(log(`周报录入完成：新增 ${counts.inserted}，更新 ${counts.updated}`));
  return { counts, steps };
}

function folderOppMatch(folder, universe) {
  for (const o of universe) {
    if (o._folder && o._folder.folder_name === folder.folder_name) {
      // 查 DB id
      const row = db.prepare('SELECT id FROM opportunities WHERE source_key = ?').get(makeKey(o.customer_name, o.project_name));
      return row ? { ...o, _id: row.id } : null;
    }
  }
  return null;
}

// 一次完整运行
export function runIngest(kind, trigger = 'manual') {
  const started = nowIso();
  const result = { kind, trigger, started, status: 'success', steps: [], counts: null, sourceInfo: null };
  try {
    if (kind === 'opportunities') {
      const { universe, steps, sourceInfo } = buildOpportunityUniverse();
      result.steps = steps;
      result.sourceInfo = sourceInfo;
      result.counts = applyOpportunities(universe, trigger);
      result.steps.push(log(`商机入库：新增 ${result.counts.inserted}，更新 ${result.counts.updated}，跳过(手工锁定) ${result.counts.skipped}`));
    } else if (kind === 'weekly') {
      const { counts, steps } = applyWeekly(trigger);
      result.steps = steps;
      result.counts = counts;
    } else {
      throw new Error('unknown kind: ' + kind);
    }
  } catch (e) {
    result.status = 'failed';
    result.error = String(e && e.message || e);
    result.steps.push(log('运行失败：', result.error));
  }
  result.finished = nowIso();
  recordSyncRun(result);
  return result;
}

function recordSyncRun(r) {
  db.prepare(`INSERT INTO sync_runs (kind, trigger, status, started_at, finished_at, summary, details, counts)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
    r.kind, r.trigger, r.status, r.started, r.finished,
    r.error || `${r.kind} sync ${r.status}`,
    JSON.stringify(r.steps || []), JSON.stringify(r.counts || null)
  );
}
