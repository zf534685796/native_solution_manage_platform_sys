import { Typography } from 'antd'
import type { DashboardResponse } from '../../shared/dashboard-types'

const { Text } = Typography

function formatLocal(iso: string | null | undefined): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  // 本地时区格式化：YYYY-MM-DD HH:mm
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

interface ContextBarProps {
  data: DashboardResponse | null
}

/**
 * 顶部上下文栏：展示最近刷新时间与「每 5 分钟自动刷新」说明。
 * 数据尚未到达时显示占位。
 */
export function ContextBar({ data }: ContextBarProps) {
  return (
    <div className="ko-context-bar">
      <Text type="secondary">
        最近刷新时间：{data ? formatLocal(data.refreshedAt) : '加载中…'}
      </Text>
      <Text type="secondary" style={{ marginLeft: 16 }}>
        每 5 分钟自动刷新
      </Text>
    </div>
  )
}
