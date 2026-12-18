import { Activity, ShieldCheck } from "lucide-react";
import { StatusOverview } from "./components/StatusOverview";
import "./styles";

/**
 * 应用壳：saas-ops-console 风格管理控制台。
 *
 * 布局：
 * - 顶部上下文栏：系统名称 + 服务状态指示。
 * - 主工作区：服务状态总览页面（由 StatusOverview 承载）。
 */
export function App(): JSX.Element {
  return (
    <div className="app-shell">
      <header className="app-topbar" role="banner">
        <div className="app-topbar__brand">
          <ShieldCheck className="app-topbar__brand-icon" size={20} aria-hidden="true" />
          <span className="app-topbar__title">系统服务管理控制台</span>
        </div>
        <div className="app-topbar__context" aria-live="polite">
          <Activity className="app-topbar__context-icon" size={16} aria-hidden="true" />
          <span>服务状态总览</span>
        </div>
      </header>

      <main className="app-main" role="main">
        <StatusOverview />
      </main>
    </div>
  );
}
