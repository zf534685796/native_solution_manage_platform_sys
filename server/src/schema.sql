-- 原生平台方案组综合管理平台 数据库 Schema（SQLite）
-- ER 关系见 docs/ARCHITECTURE.md

-- 团队成员（本空间所有成员）
CREATE TABLE IF NOT EXISTS team_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  role TEXT,
  is_core INTEGER NOT NULL DEFAULT 1
);

-- 重点商机
CREATE TABLE IF NOT EXISTS opportunities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL DEFAULT 'manual',           -- excel / folder / excel+folder / manual
  source_key TEXT NOT NULL UNIQUE,                 -- 去重键（客户核心名 + 项目名）
  customer_name TEXT NOT NULL,                     -- 客户名称
  org_name TEXT,                                   -- 机构名称
  project_name TEXT,                               -- 项目名称
  budget_range TEXT,                               -- 预算金额范围
  sales_contact TEXT,                              -- 机构销售对接人
  branch_fde_contact TEXT,                         -- 机构FDE对接人
  hq_fde_owner TEXT,                               -- 总部FDE负责人
  current_status TEXT,                             -- 当前状态（展示值）
  stage TEXT,                                      -- 文件夹阶段（原始）
  excel_status TEXT,                               -- Excel 原始状态
  progress_flag TEXT,                              -- 有进展 / 无进展
  project_code TEXT,                               -- 项目编号（103...）
  ai_scenario_raw TEXT,                            -- 原始亮点/智能体文本
  risk_note TEXT NOT NULL DEFAULT '',              -- 风险事项（手工编辑，<=200）
  risk_updated_at TEXT,
  risk_updated_by TEXT,
  source_file TEXT,
  source_excel_row INTEGER,
  source_mtime TEXT,
  is_manual INTEGER NOT NULL DEFAULT 0,            -- 1=手工新增，自动录入不覆盖
  manual_locked INTEGER NOT NULL DEFAULT 0,        -- 1=手工编辑锁定核心字段，自动录入不覆盖
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 商机 ↔ AI应用场景（多值，归一化后的智能体名称）
CREATE TABLE IF NOT EXISTS opportunity_scenarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  opportunity_id INTEGER NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  scenario_name TEXT NOT NULL,                     -- 归一化后的 Agent/智能体名称
  raw_label TEXT,                                  -- 原始片段
  UNIQUE(opportunity_id, scenario_name)
);

-- 团队周报
CREATE TABLE IF NOT EXISTS weekly_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  week_start TEXT NOT NULL,                        -- 周一 YYYY-MM-DD
  week_end TEXT NOT NULL,                          -- 周日 YYYY-MM-DD
  opportunity_id INTEGER REFERENCES opportunities(id) ON DELETE SET NULL,
  project_name TEXT NOT NULL,
  customer_name TEXT,
  org_name TEXT,
  has_lingee_ai INTEGER NOT NULL DEFAULT 0,        -- 是否包括灵基AI
  ai_evidence TEXT,                                -- 判定依据片段
  sales_person TEXT,                               -- 销售人员
  fde_consultant TEXT,                             -- 灵基FDE对接顾问
  progress_points TEXT NOT NULL DEFAULT '[]',      -- JSON 数组（1-3 点，每点<=100字）
  risk_focus TEXT,                                 -- 风险关注点
  next_plan TEXT NOT NULL DEFAULT '[]',            -- JSON 数组
  source_file TEXT,
  source_mtime TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE(week_start, project_name)
);

-- 自动录入运行记录
CREATE TABLE IF NOT EXISTS sync_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,                              -- opportunities / weekly
  trigger TEXT NOT NULL,                           -- startup / manual / schedule / api
  status TEXT NOT NULL,                            -- success / failed / skipped
  started_at TEXT NOT NULL,
  finished_at TEXT,
  summary TEXT,
  details TEXT,                                    -- JSON 日志行数组
  counts TEXT                                      -- JSON {inserted,updated,skipped,total}
);

-- 应用设置
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE INDEX IF NOT EXISTS idx_opp_status ON opportunities(current_status);
CREATE INDEX IF NOT EXISTS idx_opp_customer ON opportunities(customer_name);
CREATE INDEX IF NOT EXISTS idx_opp_hq ON opportunities(hq_fde_owner);
CREATE INDEX IF NOT EXISTS idx_scen_name ON opportunity_scenarios(scenario_name);
CREATE INDEX IF NOT EXISTS idx_week_start ON weekly_reports(week_start);
