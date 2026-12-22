import { useState } from 'react';
import { api } from '../api';
import type { Opportunity } from '../types';
import { statusStyle, STATUS_ORDER } from '../theme';

interface Props {
  initial?: Opportunity | null;
  onClose: () => void;
  onSaved: () => void;
}

export function OpportunityForm({ initial, onClose, onSaved }: Props) {
  const isEdit = !!initial;
  const [form, setForm] = useState<any>({
    customer_name: initial?.customer_name || '',
    org_name: initial?.org_name || '',
    project_name: initial?.project_name || '',
    budget_range: initial?.budget_range || '',
    sales_contact: initial?.sales_contact || '',
    branch_fde_contact: initial?.branch_fde_contact || '',
    hq_fde_owner: initial?.hq_fde_owner || '',
    current_status: initial?.current_status || '意向洽谈中',
    stage: initial?.stage || '',
    project_code: initial?.project_code || '',
    ai_scenario_raw: initial?.ai_scenario_raw || '',
    risk_note: initial?.risk_note || '',
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    setErr('');
    try {
      if (isEdit && initial) {
        await api.updateOpportunity(initial.id, form);
      } else {
        await api.createOpportunity(form);
      }
      onSaved();
      onClose();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  const riskLen = (form.risk_note || '').length;

  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{isEdit ? '编辑商机' : '新增商机'}</h3>
          <button className="ghost" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {err && <div className="notice" style={{ background: '#fef2f2', borderColor: '#fecaca', color: '#b91c1c' }}>{err}</div>}
          <div className="form-grid">
            <div className="form-field">
              <label>客户名称 *</label>
              <input value={form.customer_name} onChange={(e) => set('customer_name', e.target.value)} />
            </div>
            <div className="form-field">
              <label>机构名称</label>
              <input value={form.org_name} onChange={(e) => set('org_name', e.target.value)} />
            </div>
            <div className="form-field full">
              <label>项目名称</label>
              <input value={form.project_name} onChange={(e) => set('project_name', e.target.value)} />
            </div>
            <div className="form-field">
              <label>预算金额范围</label>
              <select value={form.budget_range} onChange={(e) => set('budget_range', e.target.value)}>
                <option value="">—</option>
                <option value="0-30">0-30 万</option>
                <option value="30-100">30-100 万</option>
                <option value="100以上">100 万以上</option>
              </select>
            </div>
            <div className="form-field">
              <label>当前状态</label>
              <select value={form.current_status} onChange={(e) => set('current_status', e.target.value)}>
                {STATUS_ORDER.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-field">
              <label>机构销售对接人</label>
              <input value={form.sales_contact} onChange={(e) => set('sales_contact', e.target.value)} />
            </div>
            <div className="form-field">
              <label>机构 FDE 对接人</label>
              <input value={form.branch_fde_contact} onChange={(e) => set('branch_fde_contact', e.target.value)} />
            </div>
            <div className="form-field">
              <label>总部 FDE 负责人</label>
              <input value={form.hq_fde_owner} onChange={(e) => set('hq_fde_owner', e.target.value)} />
            </div>
            <div className="form-field">
              <label>项目编号</label>
              <input value={form.project_code} onChange={(e) => set('project_code', e.target.value)} placeholder="如 103" />
            </div>
            <div className="form-field full">
              <label>AI 应用场景（亮点/智能体原文，自动归一化）</label>
              <textarea
                rows={3}
                value={form.ai_scenario_raw}
                onChange={(e) => set('ai_scenario_raw', e.target.value)}
                placeholder="如：费用报销Agent、资金预测分析Agent、智能对账场景"
              />
            </div>
            <div className="form-field full">
              <label>风险事项（手工编辑，≤200 字）</label>
              <textarea
                className="risk-textarea"
                rows={3}
                maxLength={200}
                value={form.risk_note}
                onChange={(e) => set('risk_note', e.target.value)}
                placeholder="手工录入风险事项，后续待补充自动取数规则"
              />
              <div className={`char-count ${riskLen > 200 ? 'over' : ''}`}>{riskLen} / 200</div>
            </div>
          </div>
        </div>
        <div className="modal-foot">
          <button onClick={onClose}>取消</button>
          <button className="primary" onClick={save} disabled={saving || !form.customer_name}>
            {saving ? '保存中…' : '保存'}
          </button>
        </div>
      </div>
    </div>
  );
}
