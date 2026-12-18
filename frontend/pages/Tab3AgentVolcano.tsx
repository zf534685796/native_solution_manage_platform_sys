/**
 * Tab 3 — 重点 Agent 场景应用火山图
 *
 * 横轴 = 合并后 Agent 名称，纵轴 = 出现次数。
 * 数据来源：GET /api/opportunities/stats/agents
 */

import { message } from 'antd';
import { getAgentStats } from '../api';
import { ApiError } from '../api/client';
import { useAsync } from '../hooks/useAsync';
import { StateContainer } from '../components/StateContainer';
import { AgentVolcanoChart } from '../components/AgentVolcanoChart';

export function Tab3AgentVolcano() {
  const { data, loading, error, reload } = useAsync(getAgentStats);

  if (error) {
    const apiErr = error instanceof ApiError ? error : null;
    const msg =
      apiErr?.code === 'EXCEL_READ_FAILED'
        ? '数据源文件读取失败，请检查文件路径'
        : 'Agent 统计数据加载失败，请重试';
    message.error(msg);
  }

  const agents = data?.agents ?? [];

  return (
    <StateContainer
      loading={loading}
      error={error}
      empty={agents.length === 0}
      emptyText="暂无 Agent 场景统计数据"
      onRetry={reload}
    >
      <AgentVolcanoChart agents={agents} />
    </StateContainer>
  );
}
