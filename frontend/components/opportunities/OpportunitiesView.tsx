// 商机视图容器 — 三页签共用数据与轮询，保证同批次一致性
// 契约 §3: 三个接口共用同一批次；前端轮询 300000ms

import { useState, useCallback } from 'react';
import { Tabs, Alert, Spin, Empty } from 'antd';
import type { TabsProps } from 'antd';
import { usePolling } from '../../hooks/usePolling';
import {
  fetchOpportunities,
  fetchStatusStats,
  fetchAgentStats,
} from '../../api/client';
import { OpportunityTable } from './OpportunityTable';
import { StatusCharts } from './StatusCharts';
import { AgentVolcano } from './AgentVolcano';
import type {
  OpportunityResponse,
  StatusStatsResponse,
  AgentStatsResponse,
} from '../../types';

const POLL_INTERVAL = 300000; // 5 分钟

function formatRefreshTime(iso: string | null): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString('zh-CN', { hour12: false });
  } catch {
    return iso;
  }
}

export function OpportunitiesView() {
  // 三个接口同时轮询，保证同一批次
  const oppState = usePolling<OpportunityResponse>(fetchOpportunities, POLL_INTERVAL);
  const statusState = usePolling<StatusStatsResponse>(fetchStatusStats, POLL_INTERVAL);
  const agentState = usePolling<AgentStatsResponse>(fetchAgentStats, POLL_INTERVAL);

  const [activeTab, setActiveTab] = useState('1');

  // 刷新信息：取任一非空响应的 refreshedAt / stale
  const refreshedAt = oppState.data?.refreshedAt ?? statusState.data?.refreshedAt ?? agentState.data?.refreshedAt ?? null;
  const stale = oppState.data?.stale ?? statusState.data?.stale ?? agentState.data?.stale ?? false;

  const loading = oppState.loading && !oppState.data;
  const error = oppState.error;

  const handleRiskSaved = useCallback(() => {
    // 风险保存后重新拉取列表以读回最新内容
    void fetchOpportunities().then(() => {});
  }, []);

  const tabItems: TabsProps['items'] = [
    {
      key: '1',
      label: '重点商机最新进展',
      children: (
        <OpportunityTable
          items={oppState.data?.items ?? null}
          loading={oppState.loading && !oppState.data}
          onRiskSaved={handleRiskSaved}
        />
      ),
    },
    {
      key: '2',
      label: '重点商机分阶段跟踪',
      children: (
        <StatusCharts
          data={statusState.data?.distributions ?? null}
          loading={statusState.loading && !statusState.data}
          itemCount={oppState.data?.items?.length ?? null}
        />
      ),
    },
    {
      key: '3',
      label: '重点Agent场景应用火山图',
      children: (
        <AgentVolcano
          data={agentState.data?.agents ?? null}
          loading={agentState.loading && !agentState.data}
        />
      ),
    },
  ];

  return (
    <div>
      {/* 刷新信息栏 */}
      <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ color: '#666', fontSize: 13 }}>
          最近刷新：{formatRefreshTime(refreshedAt)}
        </span>
        {stale && (
          <Alert
            type="warning"
            message="数据刷新失败，当前展示的是上次成功获取的数据"
            showIcon
            style={{ padding: '2px 12px', fontSize: 13 }}
          />
        )}
      </div>

      {/* 数据源错误 */}
      {error && !loading && (
        <Alert
          type="error"
          message={`商机数据加载失败：${error}`}
          showIcon
          style={{ marginBottom: 12 }}
        />
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 80 }}>
          <Spin size="large" />
          <div style={{ marginTop: 12, color: '#666' }}>正在加载商机数据…</div>
        </div>
      ) : (
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
          destroyInactiveTabPane={false}
        />
      )}
    </div>
  );
}
