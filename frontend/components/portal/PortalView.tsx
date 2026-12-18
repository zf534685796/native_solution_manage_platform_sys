// 门户视图容器 — 次级 Tabs 承载 5 个入口，详情在内容区切换并提供返回

import { useState } from 'react';
import { Tabs } from 'antd';
import type { TabsProps } from 'antd';
import { PortalHome } from './PortalHome';
import { AnnouncementView } from './AnnouncementView';
import { DocumentView } from './DocumentView';
import { KnowledgeBaseView } from './KnowledgeBaseView';
import { DashboardView } from './DashboardView';

const PORTAL_TAB_KEYS = ['home', 'announcements', 'documents', 'kb', 'dashboard'] as const;
type PortalTabKey = (typeof PORTAL_TAB_KEYS)[number];

export function PortalView() {
  const [activeTab, setActiveTab] = useState<PortalTabKey>('home');

  const items: TabsProps['items'] = [
    {
      key: 'home',
      label: '门户首页',
      children: <PortalHome />,
    },
    {
      key: 'announcements',
      label: '公告管理',
      children: <AnnouncementView />,
    },
    {
      key: 'documents',
      label: '文档管理',
      children: <DocumentView />,
    },
    {
      key: 'kb',
      label: '知识库',
      children: <KnowledgeBaseView />,
    },
    {
      key: 'dashboard',
      label: '数据看板',
      children: <DashboardView />,
    },
  ];

  return (
    <Tabs
      activeKey={activeTab}
      onChange={(key) => setActiveTab(key as PortalTabKey)}
      items={items}
      destroyInactiveTabPane={false}
    />
  );
}
