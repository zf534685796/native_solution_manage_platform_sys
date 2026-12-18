// 团队周报视图 — 标题区 + 9 列表格 + dataStale 提示 + 5 分钟前端轮询
// 契约 §1.5, §3: 前端轮询 300000ms

import { Alert, Spin, Empty, Table } from 'antd';
import type { TableProps } from 'antd';
import { usePolling } from '../../hooks/usePolling';
import { fetchWeeklyReport } from '../../api/client';
import type { WeeklyReportItem, WeeklyReportResponse } from '../../types';

const POLL_INTERVAL = 300000; // 前端轮询 5 分钟（契约 §3）

function formatDate(iso: string): string {
  try {
    return iso;
  } catch {
    return iso;
  }
}

const columns: TableProps<WeeklyReportItem>['columns'] = [
  {
    title: '序号',
    dataIndex: 'seq',
    key: 'seq',
    width: 60,
    fixed: 'left',
  },
  {
    title: '项目名称',
    dataIndex: 'projectName',
    key: 'projectName',
    width: 200,
  },
  {
    title: '机构',
    dataIndex: 'organization',
    key: 'organization',
    width: 100,
  },
  {
    title: '是否包括灵基AI',
    dataIndex: 'includesLingeeAI',
    key: 'includesLingeeAI',
    width: 120,
  },
  {
    title: '销售人员',
    dataIndex: 'salesPerson',
    key: 'salesPerson',
    width: 100,
  },
  {
    title: '灵基FDE对接顾问',
    dataIndex: 'fdeConsultants',
    key: 'fdeConsultants',
    width: 120,
  },
  {
    title: '本周进展要点',
    dataIndex: 'weeklyProgress',
    key: 'weeklyProgress',
    width: 260,
  },
  {
    title: '风险关注点',
    dataIndex: 'riskFocus',
    key: 'riskFocus',
    width: 160,
  },
  {
    title: '下周推进计划',
    dataIndex: 'nextWeekPlan',
    key: 'nextWeekPlan',
    width: 260,
  },
];

export function WeeklyReportView() {
  const { data, loading, error, lastUpdated } = usePolling<WeeklyReportResponse>(
    fetchWeeklyReport,
    POLL_INTERVAL,
  );

  const weekRange = data?.weekRange;
  const items = data?.items ?? [];
  const dataStale = data?.dataStale ?? false;

  const titleText = weekRange
    ? `重点项目进展：本周完成与下周计划（${formatDate(weekRange.start)} ~ ${formatDate(weekRange.end)}）`
    : '重点项目进展：本周完成与下周计划';

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
          <div style={{ marginTop: 12, color: '#666' }}>正在加载周报数据…</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>{titleText}</h2>
        {data?.lastUpdated && (
          <span style={{ color: '#666', fontSize: 13 }}>
            数据更新时间：{new Date(data.lastUpdated).toLocaleString('zh-CN', { hour12: false })}
          </span>
        )}
      </div>

      {dataStale && (
        <Alert
          type="warning"
          message="周报数据源暂时不可用，当前展示的是上次成功获取的数据"
          showIcon
          style={{ marginBottom: 12 }}
        />
      )}

      {error && !data && (
        <Alert
          type="error"
          message={`周报数据加载失败：${error}`}
          showIcon
          style={{ marginBottom: 12 }}
        />
      )}

      {items.length === 0 ? (
        <Empty description="暂无周报数据" />
      ) : (
        <Table<WeeklyReportItem>
          columns={columns}
          dataSource={items}
          rowKey="seq"
          scroll={{ x: 1400, y: 'calc(100vh - 320px)' }}
          pagination={false}
          size="small"
          bordered
        />
      )}
    </div>
  );
}
