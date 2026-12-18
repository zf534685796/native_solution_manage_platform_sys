// 平台外壳 — 标题栏 + 水平菜单 + 内容区
// 菜单: 重点商机跟踪 / 团队周报进展与计划 / 平台门户
// 默认菜单1 + 第一个页签；切回菜单1 保留上次页签（由 OpportunitiesView 内部 Tabs state 维护）

import { useState, useCallback } from 'react';
import { Layout, Menu } from 'antd';
import type { MenuProps } from 'antd';
import { OpportunitiesView } from './components/opportunities/OpportunitiesView';
import { WeeklyReportView } from './components/weekly-report/WeeklyReportView';
import { PortalView } from './components/portal/PortalView';

const { Header, Content } = Layout;

type MenuKey = 'opportunities' | 'weekly' | 'portal';

const menuItems: MenuProps['items'] = [
  { key: 'opportunities', label: '重点商机跟踪' },
  { key: 'weekly', label: '团队周报进展与计划' },
  { key: 'portal', label: '平台门户' },
];

export function App() {
  const [activeMenu, setActiveMenu] = useState<MenuKey>('opportunities');

  const handleMenuClick: MenuProps['onClick'] = useCallback((info: { key: string }) => {
    setActiveMenu(info.key as MenuKey);
  }, []);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          display: 'flex',
          alignItems: 'center',
          background: '#001529',
          padding: '0 24px',
        }}
      >
        <div
          style={{
            color: '#fff',
            fontSize: 18,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            marginRight: 48,
          }}
        >
          原生平台方案组综合管理平台
        </div>
        <Menu
          theme="dark"
          mode="horizontal"
          selectedKeys={[activeMenu]}
          items={menuItems}
          onClick={handleMenuClick}
          style={{ minWidth: 0, flex: 1 }}
        />
      </Header>
      <Content style={{ padding: '24px', background: '#f0f2f5' }}>
        <div
          style={{
            background: '#fff',
            padding: '24px',
            borderRadius: 8,
            minHeight: 'calc(100vh - 112px)',
          }}
        >
          {activeMenu === 'opportunities' && <OpportunitiesView />}
          {activeMenu === 'weekly' && <WeeklyReportView />}
          {activeMenu === 'portal' && <PortalView />}
        </div>
      </Content>
    </Layout>
  );
}
