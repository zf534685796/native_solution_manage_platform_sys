import { useState } from 'react';
import { api } from '../api';

interface LogLine { ts: string; msg: string; }
interface SyncResult {
  kind: string;
  trigger: string;
  status: string;
  started: string;
  finished: string;
  steps: LogLine[];
  counts: { inserted: number; updated: number; skipped: number; total: number } | null;
  error?: string;
}

export function AgentPanel({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [result, setResult] = useState<SyncResult | null>(null);
  const [running, setRunning] = useState(false);

  const run = async (kind: 'opportunities' | 'weekly') => {
    setRunning(true);
    setLogs([{ ts: new Date().toISOString(), msg: `开始执行 ${kind === 'opportunities' ? '重点商机' : '团队周报'} 自动录入…` }]);
    setResult(null);
    try {
      const r = (await api.agentSync(kind)) as SyncResult;
      setResult(r);
      setLogs(r.steps || []);
      onDone();
    } catch (e: any) {
      setLogs((prev) => [...prev, { ts: new Date().toISOString(), msg: '执行失败：' + e.message }]);
    } finally {
      setRunning(false);
    }
  };

  const preview = async () => {
    setRunning(true);
    setLogs([{ ts: new Date().toISOString(), msg: '正在扫描本地文件（预览，不写入）…' }]);
    try {
      const r = await api.agentPreview();
      setLogs([{ ts: new Date().toISOString(), msg: `扫描完成：预计商机 ${r.counts.total} 条（Excel 成员 ${r.counts.excel} + 文件夹 ${r.counts.folders}）` }, ...r.steps.map((m: string) => ({ ts: new Date().toISOString(), msg: m }))]);
    } catch (e: any) {
      setLogs((prev) => [...prev, { ts: new Date().toISOString(), msg: '预览失败：' + e.message }]);
    } finally {
      setRunning(false);
    }
  };

  return (
    <>
      <div className={`agent-panel ${open ? 'open' : ''}`}>
        <div className="ap-head">
          <div>
            <h3 style={{ margin: 0 }}>Agent 自动录入助手</h3>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#94a3b8' }}>扫描本地 Excel + 项目文件夹，并集去重后增量入库</p>
          </div>
          <button className="ghost" onClick={onClose}>✕</button>
        </div>
        <div className="ap-body">
          <div className="stat-row">
            <div className="stat-card">
              <div className="num">{result?.counts?.inserted ?? '—'}</div>
              <div className="lbl">本次新增</div>
            </div>
            <div className="stat-card">
              <div className="num">{result?.counts?.updated ?? '—'}</div>
              <div className="lbl">本次更新</div>
            </div>
            <div className="stat-card">
              <div className="num">{result?.counts?.total ?? '—'}</div>
              <div className="lbl">扫描总数</div>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 8px' }}>
              <b>录入规则：</b>①筛选《FDE客户名单盘点.xlsx》中张飞/李志强/齐欢欢相关项目；②与目录下所有项目文件夹取并集去重；③风险事项与手工编辑不被覆盖。
            </p>
            <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 8px' }}>
              <b>周报规则：</b>读取各项目文件夹下「进展情况.txt」，按本周/下周段落结构化。
            </p>
          </div>

          <div className="log-list">
            {logs.length === 0 && <div style={{ color: '#94a3b8', fontSize: 12 }}>点击下方按钮启动 Agent…</div>}
            {logs.map((l, i) => (
              <div className={`log-line ${l.msg.includes('失败') ? 'err' : ''}`} key={i}>
                <span className="ts">{new Date(l.ts).toLocaleTimeString()}</span>
                <span className="msg">{l.msg}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="ap-foot">
          <button onClick={preview} disabled={running}>预览扫描</button>
          <button className="primary" onClick={() => run('opportunities')} disabled={running}>
            {running ? '执行中…' : '录入商机'}
          </button>
          <button onClick={() => run('weekly')} disabled={running}>录入周报</button>
        </div>
      </div>
      {open && <div style={{ position: 'fixed', inset: 0, zIndex: 85 }} onClick={onClose} />}
    </>
  );
}
