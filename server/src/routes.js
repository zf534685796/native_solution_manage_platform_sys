// REST API 路由
import { Router } from 'express';
import { config, describeSource, TEAM_MEMBERS } from './config.js';
import { db, getSetting } from './db.js';
import { runIngest, buildOpportunityUniverse } from './agent/ingestAgent.js';
import {
  listOpportunities, getOpportunity, createOpportunity, updateOpportunity,
  updateRiskNote, deleteOpportunity, stageDistribution, scenarioVolcano, listStatuses,
} from './services/opportunityService.js';
import { listWeeks, getWeeklyReport, currentSystemWeek } from './services/weeklyService.js';

export const api = Router();

api.get('/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

api.get('/meta', (req, res) => {
  const source = describeSource();
  const lastOpp = getSetting('last_opportunities_sync');
  const lastWeekly = getSetting('last_weekly_sync');
  const latestRun = db.prepare('SELECT * FROM sync_runs ORDER BY id DESC LIMIT 8').all();
  res.json({
    appName: '原生平台方案组综合管理平台',
    buildYear: config.buildYear,
    refresh: {
      opportunities_ms: config.refreshOpportunitiesMs,
      weekly_ms: config.refreshWeeklyMs,
      last_opportunities_sync: lastOpp,
      last_weekly_sync: lastWeekly,
    },
    source: {
      resolved_dir: source.resolvedDir,
      exists: source.exists,
      candidates: source.candidates,
      excel: source.excelFile,
      sheet: source.sheet,
    },
    team_members: TEAM_MEMBERS,
    recent_runs: latestRun,
  });
});

// 商机 CRUD
api.get('/opportunities', (req, res) => {
  const { search, status, owner } = req.query;
  res.json({ items: listOpportunities({ search, status, owner }) });
});

api.get('/opportunities/statuses', (req, res) => {
  res.json({ statuses: listStatuses() });
});

api.get('/opportunities/:id', (req, res) => {
  const o = getOpportunity(Number(req.params.id));
  if (!o) return res.status(404).json({ error: 'not_found' });
  res.json(o);
});

api.post('/opportunities', (req, res) => {
  try {
    const o = createOpportunity(req.body || {});
    res.status(201).json(o);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

api.put('/opportunities/:id', (req, res) => {
  const o = updateOpportunity(Number(req.params.id), req.body || {});
  if (!o) return res.status(404).json({ error: 'not_found' });
  res.json(o);
});

api.patch('/opportunities/:id/risk', (req, res) => {
  const note = String(req.body?.risk_note ?? '');
  if (note.length > config.riskNoteMaxLength) {
    return res.status(400).json({ error: 'risk_note_too_long', max: config.riskNoteMaxLength });
  }
  const o = updateRiskNote(Number(req.params.id), note, req.body?.by || 'manual');
  if (!o) return res.status(404).json({ error: 'not_found' });
  res.json(o);
});

api.delete('/opportunities/:id', (req, res) => {
  const ok = deleteOpportunity(Number(req.params.id));
  if (!ok) return res.status(404).json({ error: 'not_found' });
  res.json({ ok: true });
});

// 商机统计
api.get('/stats/stages', (req, res) => {
  res.json(stageDistribution());
});

api.get('/stats/scenarios', (req, res) => {
  res.json({ items: scenarioVolcano() });
});

// 周报
api.get('/weekly/weeks', (req, res) => {
  res.json({ weeks: listWeeks(), system_week: currentSystemWeek() });
});

api.get('/weekly', (req, res) => {
  const week = req.query.week;
  res.json(getWeeklyReport(week));
});

// Agent 自动录入助手
api.post('/agent/sync', (req, res) => {
  const kind = req.body?.kind;
  if (kind !== 'opportunities' && kind !== 'weekly') {
    return res.status(400).json({ error: 'kind required: opportunities | weekly' });
  }
  const result = runIngest(kind, 'api');
  res.json(result);
});

api.get('/agent/preview', (req, res) => {
  // 预览：构建 universe 但不写入
  try {
    const r = buildOpportunityUniverse();
    res.json({
      steps: r.steps.map((s) => s.msg),
      sourceInfo: r.sourceInfo,
      counts: { total: r.universe.length, excel: r.excelOpps.length, folders: r.folders.length },
      sample: r.universe.slice(0, 5).map((o) => ({
        customer_name: o.customer_name, project_name: o.project_name,
        org_name: o.org_name, current_status: o.current_status,
        scenarios: (o.scenarios || []).map((s) => s.scenario_name),
        source: o.source,
      })),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
