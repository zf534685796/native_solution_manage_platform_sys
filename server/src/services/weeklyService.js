// 团队周报业务服务
import { db, nowIso } from '../db.js';

export function listWeeks() {
  const rows = db.prepare(`SELECT DISTINCT week_start, week_end FROM weekly_reports ORDER BY week_start DESC`).all();
  return rows;
}

export function currentSystemWeek() {
  const now = new Date();
  const day = now.getDay() || 7; // 周日=7
  const monday = new Date(now);
  monday.setDate(now.getDate() - day + 1);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { week_start: iso(monday), week_end: iso(sunday) };
}

function iso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getWeeklyReport(weekStart) {
  const target = weekStart || (currentSystemWeek().week_start);
  let rows = db.prepare(`SELECT * FROM weekly_reports WHERE week_start = ? ORDER BY id`).all(target);
  // 若系统本周无数据，取最近一周
  if (rows.length === 0 && !weekStart) {
    const latest = db.prepare(`SELECT week_start, week_end FROM weekly_reports ORDER BY week_start DESC LIMIT 1`).get();
    if (latest) {
      rows = db.prepare(`SELECT * FROM weekly_reports WHERE week_start = ? ORDER BY id`).all(latest.week_start);
      return {
        requested_week: target,
        actual_week: { week_start: latest.week_start, week_end: latest.week_end },
        is_fallback: true,
        rows: rows.map(formatRow),
      };
    }
  }
  return {
    requested_week: target,
    actual_week: { week_start: target, week_end: rows[0]?.week_end || '' },
    is_fallback: false,
    rows: rows.map(formatRow),
  };
}

function formatRow(r) {
  return {
    id: r.id,
    week_start: r.week_start,
    week_end: r.week_end,
    opportunity_id: r.opportunity_id,
    project_name: r.project_name,
    customer_name: r.customer_name,
    org_name: r.org_name,
    has_lingee_ai: !!r.has_lingee_ai,
    ai_evidence: r.ai_evidence,
    sales_person: r.sales_person,
    fde_consultant: r.fde_consultant,
    progress_points: safeJson(r.progress_points, []),
    risk_focus: r.risk_focus || '',
    next_plan: safeJson(r.next_plan, []),
    source_file: r.source_file,
    updated_at: r.updated_at,
  };
}

function safeJson(s, fallback) {
  try {
    return JSON.parse(s) || fallback;
  } catch {
    return fallback;
  }
}
