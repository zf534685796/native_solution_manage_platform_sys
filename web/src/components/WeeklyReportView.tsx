import { useState } from 'react';
import { api } from '../api';
import type { WeeklyReport as WeeklyReportData } from '../types';
import { formatDate } from '../theme';

export function WeeklyReportView({
  data,
  weeks,
  systemWeek,
  loading,
  onRefresh,
}: {
  data: WeeklyReportData;
  weeks: { week_start: string; week_end: string }[];
  systemWeek: { week_start: string; week_end: string };
  loading: boolean;
  onRefresh: () => void;
}) {
  const [selectedWeek, setSelectedWeek] = useState(data.actual_week?.week_start || systemWeek.week_start);

  const pickWeek = async (w: string) => {
    setSelectedWeek(w);
    onRefresh();
  };

  return (
    <div>
      <div className="toolbar">
        <div className="search" style={{ width: 'auto' }}>
          <label style={{ fontSize: 12, color: '#64748b', marginRight: 8 }}>周次：</label>
          <select
            value={selectedWeek}
            onChange={(e) => pickWeek(e.target.value)}
            style={{ width: 220 }}
            disabled={loading}
          >
            <option value={systemWeek.week_start}>
              系统本周（{systemWeek.week_start} ~ {systemWeek.week_end}）
            </option>
            {weeks
              .filter((w) => w.week_start !== systemWeek.week_start)
              .map((w) => (
                <option key={w.week_start} value={w.week_start}>
                  {w.week_start} ~ {w.week_end}
                </option>
              ))}
          </select>
        </div>
        <div className="spacer" />
        <span className="refresh-note">数据来源：各项目文件夹下「进展情况.txt」｜每 30 分钟自动刷新</span>
      </div>

      {data.is_fallback && (
        <div className="notice">
          系统本周（{systemWeek.week_start} ~ {systemWeek.week_end}）暂无周报数据，已自动回退至最近一周（{data.actual_week.week_start} ~ {data.actual_week.week_end}）。周报通常在每周一更新。
        </div>
      )}

      {!data.is_fallback && data.rows.length > 0 && (
        <div className="notice" style={{ background: '#eff6ff', borderColor: '#bfdbfe', color: '#1e40af' }}>
          本周时间范围：{data.actual_week.week_start}（周一） ~ {data.actual_week.week_end}（周日）｜共 {data.rows.length} 个项目
        </div>
      )}

      {data.rows.length === 0 ? (
        <div className="empty-state">
          <h3>暂无周报数据</h3>
          <p>请确认本地数据源目录存在，或点击右上角「Agent 助手」执行「录入周报」。</p>
        </div>
      ) : (
        <div>
          {data.rows.map((r, i) => (
            <div className="week-card" key={r.id}>
              <div className="head">
                <span className="proj">{i + 1}. {r.project_name}</span>
                <span className="org">｜{r.org_name || '机构待补充'}</span>
                {r.customer_name && <span className="org">｜{r.customer_name}</span>}
                <div style={{ flex: 1 }} />
                {r.has_lingee_ai ? (
                  <span className="tag status">含灵基AI</span>
                ) : (
                  <span className="tag muted">无灵基AI</span>
                )}
              </div>
              <div className="body">
                <div>
                  <div className="field-label">销售人员</div>
                  <div className="field-value">{r.sales_person || '—'}</div>
                </div>
                <div>
                  <div className="field-label">灵基 FDE 对接顾问</div>
                  <div className="field-value">{r.fde_consultant || '—'}</div>
                </div>
                <div className="full">
                  <div className="field-label">本周进展要点</div>
                  <div className="field-value">
                    {r.progress_points.length > 0 ? (
                      <ol className="points">
                        {r.progress_points.map((p, idx) => <li key={idx}>{p}</li>)}
                      </ol>
                    ) : <span className="empty-risk">—</span>}
                  </div>
                </div>
                <div className="full">
                  <div className="field-label">风险关注点</div>
                  <div className="field-value risk-text">{r.risk_focus || <span className="empty-risk">暂无明确风险</span>}</div>
                </div>
                <div className="full">
                  <div className="field-label">下周推进计划</div>
                  <div className="field-value">
                    {r.next_plan.length > 0 ? (
                      <ol className="points">
                        {r.next_plan.map((p, idx) => <li key={idx}>{p}</li>)}
                      </ol>
                    ) : <span className="empty-risk">—</span>}
                  </div>
                </div>
                <div className="full" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8', borderTop: '1px dashed #e2e8f0', paddingTop: 8 }}>
                  <span>AI判定依据：{r.ai_evidence || '—'}</span>
                  <span>更新：{formatDate(r.updated_at)}｜来源：{r.source_file ? r.source_file.split('\\').pop() : '—'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
