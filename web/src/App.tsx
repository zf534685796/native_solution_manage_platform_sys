import { useEffect, useState, useCallback } from 'react';
import { api } from './api';
import type { Meta, Opportunity, StageDistribution, ScenarioItem, WeeklyReport, Opportunity as Opp } from './types';
import { timeAgo } from './theme';
import { OpportunityTable } from './components/OpportunityTable';
import { OpportunityForm } from './components/OpportunityForm';
import { StageScatter, StageBar } from './components/StageCharts';
import { VolcanoChart } from './components/VolcanoChart';
import { WeeklyReportView } from './components/WeeklyReportView';
import { AgentPanel } from './components/AgentPanel';

type Menu = 'opportunities' | 'weekly';
type Tab = 'progress' | 'stage' | 'volcano';

const OPP_REFRESH_MS = 5 * 60 * 1000;
const WEEKLY_REFRESH_MS = 30 * 60 * 1000;

export default function App() {
  const [menu, setMenu] = useState<Menu>('opportunities');
  const [tab, setTab] = useState<Tab>('progress');
  const [meta, setMeta] = useState<Meta | null>(null);
  const [opps, setOpps] = useState<Opp[]>([]);
  const [stages, setStages] = useState<StageDistribution | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [weekly, setWeekly] = useState<WeeklyReport | null>(null);
  const [weeks, setWeeks] = useState<{ week_start: string; week_end: string }[]>([]);
  const [systemWeek, setSystemWeek] = useState({ week_start: '', week_end: '' });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editing, setEditing] = useState<Opp | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [agentOpen, setAgentOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(OPP_REFRESH_MS / 1000);

  const loadMeta = useCallback(async () => {
    try {
      const m = await api.meta();
      setMeta(m);
    } catch {}
  }, []);

  const loadOpps = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.opportunities({ search, status: statusFilter });
      setOpps(r.items);
    } catch {} finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  const loadStages = useCallback(async () => {
    try {
      setStages(await api.stages());
    } catch {}
  }, []);

  const loadScenarios = useCallback(async () => {
    try {
      const r = await api.scenarios();
      setScenarios(r.items);
    } catch {}
  }, []);

  const loadWeekly = useCallback(async () => {
    try {
      setWeekly(await api.weekly());
    } catch {}
  }, []);

  const loadWeeks = useCallback(async () => {
    try {
      const r = await api.weeklyWeeks();
      setWeeks(r.weeks);
      setSystemWeek(r.system_week);
    } catch {}
  }, []);

  // 首次加载
  useEffect(() => {
    loadMeta();
    loadOpps();
    loadStages();
    loadScenarios();
    loadWeeks();
    loadWeekly();
  }, [loadMeta, loadOpps, loadStages, loadScenarios, loadWeeks, loadWeekly]);

  // 搜索/筛选
  useEffect(() => {
    const t = setTimeout(loadOpps, 250);
    return () => clearTimeout(t);
  }, [loadOpps]);

  // 5 分钟自动刷新（商机三 Tab）
  useEffect(() => {
    if (menu !== 'opportunities') return;
    const id = setInterval(() => {
      loadMeta();
      loadOpps();
      loadStages();
      loadScenarios();
    }, OPP_REFRESH_MS);
    return () => clearInterval(id);
  }, [menu, loadMeta, loadOpps, loadStages, loadScenarios]);

  // 30 分钟自动刷新（周报）
  useEffect(() => {
    if (menu !== 'weekly') return;
    const id = setInterval(() => {
      loadMeta();
      loadWeekly();
    }, WEEKLY_REFRESH_MS);
    return () => clearInterval(id);
  }, [menu, loadMeta, loadWeekly]);

  // 倒计时
  useEffect(() => {
    const id = setInterval(() => {
      setCountdown((c) => (c <= 1 ? (menu === 'opportunities' ? OPP_REFRESH_MS / 1000 : WEEKLY_REFRESH_MS / 1000) : c - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [menu]);

  const refreshAll = useCallback(() => {
    if (menu === 'opportunities') {
      loadMeta();
      loadOpps();
      loadStages();
      loadScenarios();
    } else {
      loadMeta();
      loadWeekly();
    }
  }, [menu, loadMeta, loadOpps, loadStages, loadScenarios, loadWeekly]);

  const onAgentDone = useCallback(() => {
    loadMeta();
    loadOpps();
    loadStages();
    loadScenarios();
    loadWeeks();
    loadWeekly();
  }, [loadMeta, loadOpps, loadStages, loadScenarios, loadWeeks, loadWeekly]);

  const lastSync = menu === 'opportunities' ? meta?.refresh.last_opportunities_sync : meta?.refresh.last_weekly_sync;
  const stale = lastSync ? Date.now() - new Date(lastSync).getTime() > (menu === 'opportunities' ? OPP_REFRESH_MS + 60000 : WEEKLY_REFRESH_MS + 60000) : true;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <h1>原生平台方案组<br />综合管理平台</h1>
          <p>重点商机 · 团队周报 · 动态更新</p>
        </div>
        <nav>
          <div className={`nav-item ${menu === 'opportunities' ? 'active' : ''}`} onClick={() => { setMenu('opportunities'); setTab('progress'); }}>
            <span className="nav-idx">1</span>
            <span>重点商机跟踪</span>
          </div>
          <div className={`nav-item ${menu === 'weekly' ? 'active' : ''}`} onClick={() => setMenu('weekly')}>
            <span className="nav-idx">2</span>
            <span>团队周报进展与计划</span>
          </div>
        </nav>
        <div className="side-footer">
          {meta?.source?.exists ? '数据源已连接' : '数据源未连接'}
          <br />© {meta?.buildYear}
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="title">
            {menu === 'opportunities' ? '重点商机跟踪' : '团队周报进展与计划'}
          </div>
          <div className="spacer" />
          <span className={`meta-chip ${stale ? 'stale' : ''}`}>
            <span className="dot" />
            最近同步：{timeAgo(lastSync)}
          </span>
          <span className="meta-chip">
            {menu === 'opportunities' ? '5 分钟' : '30 分钟'}自动刷新 · {Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2, '0')}
          </span>
          <button onClick={() => setAgentOpen(true)}>⚙ Agent 助手</button>
        </header>

        <div className="content">
          {menu === 'opportunities' && (
            <>
              <div className="tabs">
                <button className={`tab ${tab === 'progress' ? 'active' : ''}`} onClick={() => setTab('progress')}>重点商机最新进展</button>
                <button className={`tab ${tab === 'stage' ? 'active' : ''}`} onClick={() => setTab('stage')}>重点商机分阶段跟踪</button>
                <button className={`tab ${tab === 'volcano' ? 'active' : ''}`} onClick={() => setTab('volcano')}>重点 Agent 场景应用火山图</button>
              </div>

              {tab === 'progress' && (
                <>
                  <div className="toolbar">
                    <input className="search" placeholder="搜索客户/项目/机构/负责人…" value={search} onChange={(e) => setSearch(e.target.value)} />
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 160 }}>
                      <option value="">全部状态</option>
                      {Array.from(new Set(opps.map((o) => o.current_status))).map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <div className="spacer" />
                    <button onClick={refreshAll}>刷新</button>
                    <button className="primary" onClick={() => { setEditing(null); setShowForm(true); }}>+ 新增商机</button>
                  </div>
                  <OpportunityTable items={opps} onRefresh={loadOpps} onEdit={(o) => { setEditing(o); setShowForm(true); }} />
                </>
              )}

              {tab === 'stage' && (
                <div className="chart-grid">
                  <div className="chart-card">
                    <h3>项目分阶段状态分布（散点图）</h3>
                    <div className="sub">横轴：当前状态维度值；每个点代表一个项目，同一状态垂直堆叠并标注客户名称</div>
                    {stages ? <StageScatter data={stages} /> : <div style={{ height: 340 }} />}
                  </div>
                  <div className="chart-card">
                    <h3>项目分阶段状态数量（柱状图）</h3>
                    <div className="sub">横轴：当前状态维度值；纵轴：同一状态的项目数量</div>
                    {stages ? <StageBar data={stages} /> : <div style={{ height: 300 }} />}
                  </div>
                </div>
              )}

              {tab === 'volcano' && (
                <div className="chart-card">
                  <h3>重点 Agent 场景应用火山图</h3>
                  <div className="sub">横轴：AI 应用场景中的 Agent/智能体名称（相似名称已合并，分别统计）；纵轴：出现次数。中心为最高峰，向两侧对称排布形成火山轮廓。</div>
                  <VolcanoChart items={scenarios} />
                </div>
              )}
            </>
          )}

          {menu === 'weekly' && weekly && (
            <WeeklyReportView
              data={weekly}
              weeks={weeks}
              systemWeek={systemWeek}
              loading={loading}
              onRefresh={loadWeekly}
            />
          )}
        </div>
      </main>

      {showForm && (
        <OpportunityForm
          initial={editing}
          onClose={() => setShowForm(false)}
          onSaved={() => { loadOpps(); loadStages(); loadScenarios(); }}
        />
      )}

      <AgentPanel open={agentOpen} onClose={() => setAgentOpen(false)} onDone={onAgentDone} />
    </div>
  );
}
