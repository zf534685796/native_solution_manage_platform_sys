import { useState } from 'react';
import { api } from '../api';
import type { Opportunity } from '../types';
import { statusStyle, formatDate } from '../theme';

export function OpportunityTable({
  items,
  onRefresh,
  onEdit,
}: {
  items: Opportunity[];
  onRefresh: () => void;
  onEdit: (o: Opportunity) => void;
}) {
  const [editingRisk, setEditingRisk] = useState<number | null>(null);
  const [riskDraft, setRiskDraft] = useState('');
  const [savingRisk, setSavingRisk] = useState(false);

  const startEditRisk = (o: Opportunity) => {
    setEditingRisk(o.id);
    setRiskDraft(o.risk_note || '');
  };

  const saveRisk = async (id: number) => {
    setSavingRisk(true);
    try {
      await api.updateRisk(id, riskDraft);
      setEditingRisk(null);
      onRefresh();
    } finally {
      setSavingRisk(false);
    }
  };

  const del = async (o: Opportunity) => {
    if (!confirm(`确认删除商机「${o.customer_name}」？`)) return;
    await api.deleteOpportunity(o.id);
    onRefresh();
  };

  return (
    <div className="table-wrap" style={{ maxHeight: 'calc(100vh - 220px)', overflow: 'auto' }}>
      <table className="data">
        <thead>
          <tr>
            <th className="cell-num">序号</th>
            <th>客户名称</th>
            <th>机构名称</th>
            <th>项目名称</th>
            <th>AI 应用场景</th>
            <th>预算金额范围</th>
            <th>机构销售对接人</th>
            <th>机构 FDE 对接人</th>
            <th>总部 FDE 负责人</th>
            <th>当前状态</th>
            <th>风险事项</th>
            <th style={{ width: 90 }}>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr>
              <td colSpan={12} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                暂无商机数据。请点击右上角「Agent 助手」触发自动录入，或手工新增。
              </td>
            </tr>
          )}
          {items.map((o, i) => {
            const ss = statusStyle(o.current_status);
            return (
              <tr key={o.id}>
                <td className="cell-num">{i + 1}</td>
                <td className="cell-customer">{o.customer_name}</td>
                <td>{o.org_name || '—'}</td>
                <td>{o.project_name || '—'}</td>
                <td className="cell-scenarios">
                  <div className="tag-row">
                    {o.ai_scenarios && o.ai_scenarios.length > 0
                      ? o.ai_scenarios.map((s, idx) => <span className="tag" key={idx}>{s.name}</span>)
                      : <span className="tag muted">—</span>}
                  </div>
                </td>
                <td className="budget">{o.budget_range || '—'}</td>
                <td>{o.sales_contact || '—'}</td>
                <td>{o.branch_fde_contact || '—'}</td>
                <td>{o.hq_fde_owner || '—'}</td>
                <td>
                  <span className="status-badge" style={{ background: ss.bg, color: ss.color }}>
                    {o.current_status || '待补充'}
                  </span>
                </td>
                <td>
                  <div className="risk-cell">
                    {editingRisk === o.id ? (
                      <div className="risk-edit" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                        <textarea
                          maxLength={200}
                          value={riskDraft}
                          onChange={(e) => setRiskDraft(e.target.value)}
                          placeholder="风险事项（≤200字）"
                        />
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <button style={{ padding: '3px 10px' }} onClick={() => setEditingRisk(null)}>取消</button>
                          <button className="primary" style={{ padding: '3px 10px' }} onClick={() => saveRisk(o.id)} disabled={savingRisk}>
                            保存
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="risk-view">{o.risk_note || <span className="empty-risk">— 待补充</span>}</div>
                        <div style={{ display: 'flex', gap: 8, fontSize: 11 }}>
                          <button className="ghost" style={{ padding: '2px 6px', fontSize: 11 }} onClick={() => startEditRisk(o)}>编辑风险</button>
                          {o.risk_updated_at && <span className="refresh-note">{formatDate(o.risk_updated_at)}</span>}
                        </div>
                      </>
                    )}
                  </div>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button className="ghost" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => onEdit(o)}>编辑</button>
                    <button className="ghost danger" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => del(o)}>删除</button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
