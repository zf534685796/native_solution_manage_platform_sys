import { Alert, ConfigProvider, Tabs, Typography } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { useDashboardData } from '../hooks/use-dashboard-data'
import { ContextBar } from './context-bar'
import { LatestProgressTab } from './latest-progress-tab'
import { StageTrackingTab } from './stage-tracking-tab'
import { AgentVolcanoTab } from './agent-volcano-tab'

const { Title } = Typography

const TAB_ITEMS = [
  {
    key: 'latest-progress',
    label: '重点商机最新进展',
    children: null as React.ReactNode,
  },
  {
    key: 'stage-tracking',
    label: '重点商机分阶段跟踪',
    children: null as React.ReactNode,
  },
  {
    key: 'agent-volcano',
    label: '重点Agent场景应用火山图',
    children: null as React.ReactNode,
  },
]

/**
 * 看板主工作区：Tabs 承载三个页签，顶部上下文栏展示刷新时间与说明。
 * 页签名称严格使用「重点商机最新进展」「重点商机分阶段跟踪」「重点Agent场景应用火山图」。
 */
export function DashboardTabs() {
  const { data, loading, error } = useDashboardData()

  const items = TAB_ITEMS.map((tab) => {
    let children: React.ReactNode
    if (tab.key === 'latest-progress') {
      children = (
        <LatestProgressTab
          data={data?.latestProgress}
          loading={loading}
        />
      )
    } else if (tab.key === 'stage-tracking') {
      children = (
        <StageTrackingTab
          data={data?.stageTracking}
          loading={loading}
        />
      )
    } else {
      children = (
        <AgentVolcanoTab
          data={data?.agentVolcano}
          loading={loading}
        />
      )
    }
    return { key: tab.key, label: tab.label, children }
  })

  return (
    <ConfigProvider locale={zhCN}>
      <div className="ko-app">
        <aside className="ko-sidebar">
          <Title level={4} style={{ color: '#fff', margin: 0 }}>
            商机跟踪
          </Title>
          <nav className="ko-sidebar-nav">重点商机看板</nav>
        </aside>
        <div className="ko-main">
          <ContextBar data={data} />
          {error && (
            <Alert
              type="warning"
              showIcon
              message={error}
              style={{ margin: '12px 0' }}
            />
          )}
          <main className="ko-content">
            <Tabs items={items} />
          </main>
        </div>
      </div>
    </ConfigProvider>
  )
}
