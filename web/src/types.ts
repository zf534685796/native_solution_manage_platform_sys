export interface Opportunity {
  id: number;
  source: string;
  customer_name: string;
  org_name: string;
  project_name: string;
  budget_range: string;
  sales_contact: string;
  branch_fde_contact: string;
  hq_fde_owner: string;
  current_status: string;
  stage: string;
  excel_status: string;
  progress_flag: string;
  project_code: string;
  ai_scenarios: { name: string; raw: string }[];
  ai_scenario_raw: string;
  risk_note: string;
  risk_updated_at: string | null;
  is_manual: boolean;
  updated_at: string;
}

export interface StagePoint {
  status: string;
  x: number;
  y: number;
  id: number;
  customer: string;
  project: string;
  label: string;
}

export interface StageBar {
  status: string;
  count: number;
  index: number;
}

export interface StageDistribution {
  statuses: string[];
  points: StagePoint[];
  bars: StageBar[];
}

export interface ScenarioItem {
  name: string;
  count: number;
  customers: string[];
}

export interface WeeklyRow {
  id: number;
  week_start: string;
  week_end: string;
  opportunity_id: number | null;
  project_name: string;
  customer_name: string;
  org_name: string;
  has_lingee_ai: boolean;
  ai_evidence: string;
  sales_person: string;
  fde_consultant: string;
  progress_points: string[];
  risk_focus: string;
  next_plan: string[];
  source_file: string;
  updated_at: string;
}

export interface WeeklyReport {
  requested_week: string;
  actual_week: { week_start: string; week_end: string };
  is_fallback: boolean;
  rows: WeeklyRow[];
}

export interface Meta {
  appName: string;
  buildYear: number;
  refresh: {
    opportunities_ms: number;
    weekly_ms: number;
    last_opportunities_sync: string;
    last_weekly_sync: string;
  };
  source: {
    resolved_dir: string;
    exists: boolean;
    candidates: string[];
    excel: string;
    sheet: string;
  };
  team_members: string[];
  recent_runs: any[];
}
