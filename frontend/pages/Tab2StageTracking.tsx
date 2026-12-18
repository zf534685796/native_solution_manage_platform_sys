/**
 * Tab 2 — 重点商机分阶段跟踪
 *
 * 左右分布布局：
 * - 左侧：散点图（横轴=状态，纵轴=项目点，标注客户名称）
 * - 右侧：柱状图（横轴=状态，纵轴=项目数量）
 *
 * 数据来源：GET /api/opportunities/stats/status
 */

import { message } from 'antd';
import { getStatusStats } from '../api';
import { ApiError } from '../api/client';
import { useAsync } from '../hooks/useAsync';
import { StateContainer } from '../components/StateContainer';
import { StatusScatterChart } from '../components/StatusScatterChart';
import { StatusBarChart } from '../components/StatusBarChart';

export function Tab2StageTracking() {
  // 先获取商机数据确认是否有数据，再获取统计
  const {
    data: statsData,
    loading,
    error,
    reload,
  } = useAsync(getStatusStats);

  if (error) {
    const apiErr = error instanceof ApiError ? error : null;
    const msg =
      apiErr?.code === 'EXCEL_READ_FAILED'
        ? '数据源文件读取失败，请检查文件路径'
        : '统计数据加载失败，请重试';
    message.error(msg);
  }

  const distributions = statsData?.distributions ?? [];

  return (
    <StateContainer
      loading={loading}
      error={error}
      empty={distributions.length === 0}
      emptyText="暂无统计数据"
      onRetry={reload}
    >
      <div
        style={{
          display: 'flex',
          gap: 16,
          alignItems: 'flex-start',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ flex: '1 1 48%', minWidth: 380 }}>
          <StatusScatterChart distributions={distributions} />
        </div>
        <div style={{ flex: '1 1 48%', minWidth: 380 }}>
          <StatusBarChart distributions={distributions} />
        </div>
      </div>
    </StateContainer>
  );
}
