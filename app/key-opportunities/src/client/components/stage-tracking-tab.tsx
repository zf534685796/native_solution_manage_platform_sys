import { Empty, Skeleton, Table, Tag, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { StageStatus, StageTrackingItem } from '../../shared/dashboard-types'

function formatLocal(iso: string | null): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const STATUS_LABEL: Record<StageStatus, string> = {
  completed: '已完成',
  in_progress: '进行中',
  pending: '未开始',
}

const STATUS_COLOR: Record<StageStatus, string> = {
  completed: 'green',
  in_progress: 'blue',
  pending: 'default',
}

const columns: ColumnsType<StageTrackingItem> = [
  {
    title: '商机名称',
    dataIndex: 'opportunityName',
    key: 'opportunityName',
    width: 220,
    ellipsis: { showTitle: false },
    render: (text: string) => <Tooltip title={text}>{text}</Tooltip>,
  },
  {
    title: '阶段名称',
    dataIndex: 'stageName',
    key: 'stageName',
    width: 160,
    ellipsis: { showTitle: false },
    render: (text: string) => <Tooltip title={text}>{text}</Tooltip>,
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    width: 120,
    render: (status: StageStatus) => (
      <Tag color={STATUS_COLOR[status]}>{STATUS_LABEL[status]}</Tag>
    ),
  },
  {
    title: '计划时间',
    dataIndex: 'plannedAt',
    key: 'plannedAt',
    width: 160,
    render: (iso: string | null) => formatLocal(iso),
  },
  {
    title: '完成时间',
    dataIndex: 'completedAt',
    key: 'completedAt',
    width: 160,
    // null 显示「-」。
    render: (iso: string | null) => (iso ? formatLocal(iso) : '-'),
  },
  {
    title: '备注',
    dataIndex: 'note',
    key: 'note',
    ellipsis: { showTitle: false },
    // null 显示「-」。
    render: (note: string | null) => (note ? <Tooltip title={note}>{note}</Tooltip> : '-'),
  },
]

interface StageTrackingTabProps {
  data: StageTrackingItem[] | undefined
  loading: boolean
}

/**
 * 「重点商机分阶段跟踪」页签。
 * 状态标签按契约映射颜色；可空字段 null 显示「-」。
 */
export function StageTrackingTab({ data, loading }: StageTrackingTabProps) {
  if (loading && !data) {
    return <Skeleton active paragraph={{ rows: 6 }} />
  }
  if (!data || data.length === 0) {
    return <Empty description="暂无重点商机分阶段跟踪" />
  }
  return (
    <Table<StageTrackingItem>
      rowKey="id"
      columns={columns}
      dataSource={data}
      pagination={false}
      size="middle"
      scroll={{ x: 'max-content' }}
      tableLayout="fixed"
    />
  )
}
