/**
 * 应用外壳 — 顶部标题栏 + Tab 导航 + 主工作区。
 * 3 个 Tab 子页签切换。
 */

import { useState } from 'react';
import { Tabs } from 'antd';
import type { TabsProps } from 'antd';
import { Tab1OpportunityTable } from './pages/Tab1OpportunityTable';
import { Tab2StageTracking } from './pages/Tab2StageTracking';
import { Tab3AgentVolcano } from './pages/Tab3AgentVolcano';

export function App() {
  const [activeKey, setActiveKey] = useState('tab1');

  const items: TabsProps['items'] = [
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
      label: '重点Agent场景应用',
      children: <Tab3AgentVolcano />,
    },
  ];

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">重点商机跟踪</h1>
      </header>
      <main className="app-main">
        <Tabs
          activeKey={activeKey}
          onChange={setActiveKey}
          items={items}
          size="large"
          destroyInactiveTabPane={false}
        />
      </main>
    </div>
  );
}
