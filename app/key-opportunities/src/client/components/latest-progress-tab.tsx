import { Empty, Skeleton, Table, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { LatestProgressItem } from '../../shared/dashboard-types'

function formatLocal(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const columns: ColumnsType<LatestProgressItem> = [
  {
    title: '商机名称',
    dataIndex: 'opportunityName',
    key: 'opportunityName',
    width: 220,
    ellipsis: { showTitle: false },
    render: (text: string) => <Tooltip title={text}>{text}</Tooltip>,
  },
  {
    title: '所属机构名称',
    dataIndex: 'orgName',
    key: 'orgName',
    width: 160,
    // orgName 为 null 或空串显示「-」，不过滤记录、不隐藏列。
    render: (value: string | null) => (value && value.trim() !== '' ? value : '-'),
  },
  {
    title: '当前阶段',
    dataIndex: 'stageName',
    key: 'stageName',
    width: 140,
    ellipsis: { showTitle: false },
    render: (text: string) => <Tooltip title={text}>{text}</Tooltip>,
  },
  {
    title: '进展时间',
    dataIndex: 'progressAt',
    key: 'progressAt',
    width: 160,
    render: (iso: string) => formatLocal(iso),
  },
  {
    title: '进展内容',
    dataIndex: 'summary',
    key: 'summary',
    ellipsis: { showTitle: false },
    render: (text: string) => <Tooltip title={text}>{text}</Tooltip>,
  },
  {
    title: '负责人',
    dataIndex: 'ownerName',
    key: 'ownerName',
    width: 120,
  },
]

interface LatestProgressTabProps {
  data: LatestProgressItem[] | undefined
  loading: boolean
}

/**
 * 「重点商机最新进展」页签。
 * 首次加载用 Skeleton；空数据用 Empty；表格允许容器内横向滚动。
 */
export function LatestProgressTab({ data, loading }: LatestProgressTabProps) {
  if (loading && !data) {
    return <Skeleton active paragraph={{ rows: 6 }} />
  }
  if (!data || data.length === 0) {
    return <Empty description="暂无重点商机最新进展" />
  }
  return (
    <Table<LatestProgressItem>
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
