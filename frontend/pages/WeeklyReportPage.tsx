// 周报页面：展示「重点项目进展：本周完成与下周计划」周报视图
import { useEffect, useMemo } from 'react';
import { Alert, Empty, Spin, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useWeeklyReport } from '../hooks/useWeeklyReport';
import { MultiLineText, TruncatedText } from '../components/MultiLineText';
import type { WeeklyReportItem } from '../types/api';

const { Title, Text } = Typography;

/** 页面标题 */
const PAGE_TITLE = '重点项目进展：本周完成与下周计划';
/** 数据未更新提示文案 */
const STALE_ALERT_MESSAGE = '数据源暂时不可用，当前展示最近一次成功获取的数据';
/** 空数据文案 */
const EMPTY_TEXT = '暂无项目数据';
/** 最后更新时间前缀 */
const LAST_UPDATED_LABEL = '最后更新：';

/**
 * 将 ISO 8601 时间戳格式化为本地可读时间（YYYY-MM-DD HH:mm）。
 */
function formatLastUpdated(iso: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return iso;
  }
}

export function WeeklyReportPage() {
  const { data, status, error } = useWeeklyReport();

  // 文档标题随数据更新
  useEffect(() => {
    document.title = PAGE_TITLE;
  }, []);

  const columns: ColumnsType<WeeklyReportItem> = useMemo(
    () => [
      {
        title: '序号',
        dataIndex: 'seq',
        key: 'seq',
        width: 64,
        fixed: 'left',
        align: 'center',
      },
      {
        title: '项目名称',
        dataIndex: 'projectName',
        key: 'projectName',
        width: 220,
        render: (text: string) => <TruncatedText text={text} />,
      },
      {
        title: '机构',
        dataIndex: 'organization',
        key: 'organization',
        width: 100,
        render: (text: string) => <TruncatedText text={text} />,
      },
      {
        title: '是否包括灵基AI',
        dataIndex: 'includesLingeeAI',
        key: 'includesLingeeAI',
        width: 130,
        align: 'center',
        render: (text: string) => (
          <Tag color={text === '是' ? 'green' : 'default'}>{text}</Tag>
        ),
      },
      {
        title: '销售人员',
        dataIndex: 'salesPerson',
        key: 'salesPerson',
        width: 120,
        render: (text: string) => <TruncatedText text={text} />,
      },
      {
        title: '灵基FDE对接顾问',
        dataIndex: 'fdeConsultants',
        key: 'fdeConsultants',
        width: 150,
        render: (text: string) => <MultiLineText text={text} maxLines={2} />,
      },
      {
        title: '本周进展要点',
        dataIndex: 'weeklyProgress',
        key: 'weeklyProgress',
        width: 300,
        render: (text: string) => <MultiLineText text={text} maxLines={4} />,
      },
      {
        title: '风险关注点',
        dataIndex: 'riskFocus',
        key: 'riskFocus',
        width: 200,
        render: (text: string) => <MultiLineText text={text} maxLines={3} />,
      },
      {
        title: '下周推进计划',
        dataIndex: 'nextWeekPlan',
        key: 'nextWeekPlan',
        width: 320,
        render: (text: string) => <MultiLineText text={text} maxLines={4} />,
      },
    ],
    [],
  );

  const weekRangeText = data
    ? `${data.weekRange.start} ~ ${data.weekRange.end}`
    : '';

  const lastUpdatedText = data ? formatLastUpdated(data.lastUpdated) : '';

  // 加载中（首次加载且无数据）
  if (status === 'loading' && !data) {
    return (
      <div className="weekly-report-page">
        <div className="weekly-report-loading">
          <Spin size="large" tip="加载中…" />
        </div>
      </div>
    );
  }

  // 首次加载失败且无任何数据
  if (status === 'error' && !data) {
    return (
      <div className="weekly-report-page">
        <Title level={3}>{PAGE_TITLE}</Title>
        <Alert
          type="error"
          showIcon
          message="数据加载失败"
          description={error ?? '无法获取周报数据，请稍后重试'}
        />
      </div>
    );
  }

  return (
    <div className="weekly-report-page">
      <header className="weekly-report-header">
        <Title level={3} style={{ marginBottom: 4 }}>
          {PAGE_TITLE}
        </Title>
        <div className="weekly-report-meta">
          {weekRangeText && (
            <Text className="weekly-report-week-range">{weekRangeText}</Text>
          )}
          {lastUpdatedText && (
            <Text type="secondary" className="weekly-report-last-updated">
              {LAST_UPDATED_LABEL}
              {lastUpdatedText}
            </Text>
          )}
        </div>
      </header>

      {data?.dataStale && (
        <Alert
          type="warning"
          showIcon
          banner
          message={STALE_ALERT_MESSAGE}
          style={{ marginBottom: 12 }}
        />
      )}

      {data && data.items.length > 0 ? (
        <Table<WeeklyReportItem>
          rowKey="seq"
          columns={columns}
          dataSource={data.items}
          pagination={false}
          bordered
          size="middle"
          scroll={{ x: 1600, y: 'calc(100vh - 220px)' }}
          tableLayout="fixed"
        />
      ) : (
        <Empty description={EMPTY_TEXT} />
      )}
    </div>
  );
}
