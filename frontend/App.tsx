/**
 * 统一应用外壳 — 平台标题栏 + 水平菜单导航 + 主工作区。
 *
 * 顶部标题栏显示"原生平台方案组综合管理平台"，
 * 水平菜单包含 2 个菜单项：
 *   菜单1「重点商机跟踪」— Ant Design Tabs 包含 3 个 Tab 页
 *   菜单2「团队周报进展与计划」— 展示周报页面
 *
 * 默认选中菜单1的第一个 Tab。
 * 菜单切换和 Tab 切换均为页面内组件切换，不触发整页刷新。
 */

import { useState } from 'react';
import { Tabs, Menu } from 'antd';
import type { TabsProps } from 'antd';
import { Tab1OpportunityTable } from './pages/Tab1OpportunityTable';
import { Tab2StageTracking } from './pages/Tab2StageTracking';
import { Tab3AgentVolcano } from './pages/Tab3AgentVolcano';
import { WeeklyReportPage } from './pages/WeeklyReportPage';

type MenuKey = 'opportunities' | 'weekly-report';

export function App() {
  const [activeMenu, setActiveMenu] = useState<MenuKey>('opportunities');
  const [activeTab, setActiveTab] = useState('tab1');

  const tabItems: TabsProps['items'] = [
    {
      key: 'tab1',
      label: '重点商机最新进展',
      children: <Tab1OpportunityTable />,
    },
    {
      key: 'tab2',
      label: '重点商机分阶段跟踪',
      children: <Tab2StageTracking />,
    },
    {
      key: 'tab3',
      label: '重点Agent场景应用火山图',
      children: <Tab3AgentVolcano />,
    },
  ];

  const menuItems = [
    { key: 'opportunities', label: '重点商机跟踪' },
    { key: 'weekly-report', label: '团队周报进展与计划' },
  ];

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">原生平台方案组综合管理平台</h1>
        <Menu
          mode="horizontal"
          selectedKeys={[activeMenu]}
          items={menuItems}
          onClick={(info) => setActiveMenu(info.key as MenuKey)}
          style={{ borderBottom: 'none', flex: 1 }}
        />
      </header>
      <main className="app-main">
        {activeMenu === 'opportunities' ? (
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={tabItems}
            size="large"
            destroyInactiveTabPane={false}
          />
        ) : (
          <WeeklyReportPage />
        )}
      </main>
    </div>
  );
}
