import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

interface LayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** SaaS 运营台布局壳：左侧固定导航栏 + 顶部上下文栏 + 右侧主工作区 */
export function Layout({ title, subtitle, children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <div className="ml-64">
        <TopBar title={title} subtitle={subtitle} />
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
