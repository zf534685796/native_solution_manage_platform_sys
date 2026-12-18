-- 0001_init.sql: source tables, snapshot tables, and demo seed data.
-- Executed in a single transaction by dbkit runMigrations.

-- ── Source data tables ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS organizations (
  id   TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS opportunities (
  id                TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  org_id            TEXT,
  owner_name        TEXT NOT NULL,
  current_stage_name TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  FOREIGN KEY (org_id) REFERENCES organizations(id)
);

CREATE TABLE IF NOT EXISTS opportunity_progress (
  id              TEXT PRIMARY KEY,
  opportunity_id  TEXT NOT NULL,
  progress_at     TEXT NOT NULL,
  summary         TEXT NOT NULL,
  owner_name      TEXT NOT NULL,
  created_at      TEXT NOT NULL,
  FOREIGN KEY (opportunity_id) REFERENCES opportunities(id)
);

CREATE TABLE IF NOT EXISTS opportunity_stage_tracking (
  id             TEXT PRIMARY KEY,
  opportunity_id TEXT NOT NULL,
  stage_code     TEXT NOT NULL,
  stage_name     TEXT NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('completed', 'in_progress', 'pending')),
  planned_at     TEXT,
  completed_at   TEXT,
  note           TEXT,
  seq            INTEGER NOT NULL,
  FOREIGN KEY (opportunity_id) REFERENCES opportunities(id)
);

CREATE TABLE IF NOT EXISTS agent_scenario_applications (
  id               TEXT PRIMARY KEY,
  scenario_name    TEXT NOT NULL,
  scenario_layer   TEXT NOT NULL,
  application_count INTEGER NOT NULL,
  covered_org_count INTEGER NOT NULL,
  updated_at       TEXT NOT NULL
);

-- ── Batch & snapshot tables ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS refresh_batches (
  id           TEXT PRIMARY KEY,
  refreshed_at TEXT NOT NULL,
  trigger      TEXT NOT NULL,
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS latest_progress_snapshot (
  batch_id        TEXT NOT NULL,
  progress_id     TEXT NOT NULL,
  opportunity_id  TEXT NOT NULL,
  opportunity_name TEXT NOT NULL,
  org_name        TEXT,
  stage_name      TEXT NOT NULL,
  progress_at     TEXT NOT NULL,
  summary        TEXT NOT NULL,
  owner_name     TEXT NOT NULL,
  ordinal        INTEGER NOT NULL,
  PRIMARY KEY (batch_id, progress_id),
  FOREIGN KEY (batch_id) REFERENCES refresh_batches(id)
);

CREATE TABLE IF NOT EXISTS stage_tracking_snapshot (
  batch_id        TEXT NOT NULL,
  tracking_id     TEXT NOT NULL,
  opportunity_id  TEXT NOT NULL,
  opportunity_name TEXT NOT NULL,
  stage_code      TEXT NOT NULL,
  stage_name      TEXT NOT NULL,
  status          TEXT NOT NULL,
  planned_at      TEXT,
  completed_at    TEXT,
  note            TEXT,
  ordinal         INTEGER NOT NULL,
  PRIMARY KEY (batch_id, tracking_id),
  FOREIGN KEY (batch_id) REFERENCES refresh_batches(id)
);

CREATE TABLE IF NOT EXISTS agent_volcano_snapshot (
  batch_id          TEXT NOT NULL,
  scenario_id       TEXT NOT NULL,
  scenario_name     TEXT NOT NULL,
  scenario_layer    TEXT NOT NULL,
  application_count INTEGER NOT NULL,
  covered_org_count INTEGER NOT NULL,
  ordinal           INTEGER NOT NULL,
  PRIMARY KEY (batch_id, scenario_id),
  FOREIGN KEY (batch_id) REFERENCES refresh_batches(id)
);

-- ── Demo seed data ──────────────────────────────────────────────

INSERT INTO organizations (id, name) VALUES
  ('org-east', '华东大区'),
  ('org-south', '华南大区');

INSERT INTO opportunities (id, name, org_id, owner_name, current_stage_name, updated_at) VALUES
  ('opp-001', '华东制造集团数字化升级', 'org-east', '李明', '方案确认', '2026-12-18T02:10:00.000Z'),
  ('opp-002', '华南零售连锁智能供应链', 'org-south', '王芳', '需求调研', '2026-12-17T08:00:00.000Z'),
  ('opp-003', '独立咨询客户战略规划', NULL, '赵磊', '商机初评', '2026-12-16T05:30:00.000Z');

INSERT INTO opportunity_progress (id, opportunity_id, progress_at, summary, owner_name, created_at) VALUES
  ('prog-001', 'opp-001', '2026-12-18T02:10:00.000Z', '完成方案二次评审，等待客户预算确认', '李明', '2026-12-18T02:12:00.000Z'),
  ('prog-002', 'opp-001', '2026-12-17T09:00:00.000Z', '客户提出新增移动端模块需求', '李明', '2026-12-17T09:05:00.000Z'),
  ('prog-003', 'opp-002', '2026-12-17T08:00:00.000Z', '完成华南区域门店调研，确认三家试点', '王芳', '2026-12-17T08:10:00.000Z'),
  ('prog-004', 'opp-003', '2026-12-16T05:30:00.000Z', '客户确认战略规划范围，进入初评阶段', '赵磊', '2026-12-16T05:35:00.000Z');

INSERT INTO opportunity_stage_tracking (id, opportunity_id, stage_code, stage_name, status, planned_at, completed_at, note, seq) VALUES
  ('track-001', 'opp-001', 'requirement', '需求调研', 'completed', '2026-12-10T00:00:00.000Z', '2026-12-09T10:00:00.000Z', NULL, 1),
  ('track-002', 'opp-001', 'solution', '方案确认', 'in_progress', '2026-12-20T00:00:00.000Z', NULL, '预算待客户内部审批', 2),
  ('track-003', 'opp-001', 'negotiation', '商务谈判', 'pending', NULL, NULL, NULL, 3),
  ('track-004', 'opp-002', 'requirement', '需求调研', 'in_progress', '2026-12-22T00:00:00.000Z', NULL, '三家试点门店待确认', 1),
  ('track-005', 'opp-003', 'qualify', '商机初评', 'in_progress', '2026-12-19T00:00:00.000Z', NULL, NULL, 1);

INSERT INTO agent_scenario_applications (id, scenario_name, scenario_layer, application_count, covered_org_count, updated_at) VALUES
  ('scenario-001', '智能销售预测', '业务场景层', 42, 18, '2026-12-17T00:00:00.000Z'),
  ('scenario-002', '智能供应链优化', '业务场景层', 35, 12, '2026-12-17T00:00:00.000Z'),
  ('scenario-003', '客户画像与精准营销', '数据智能层', 28, 22, '2026-12-17T00:00:00.000Z'),
  ('scenario-004', '智能风控引擎', '技术能力层', 15, 8, '2026-12-17T00:00:00.000Z'),
  ('scenario-005', '智能客服对话', '技术能力层', 50, 30, '2026-12-17T00:00:00.000Z');
