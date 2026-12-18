// 应用壳：顶部标题栏 + 主工作区，无左侧导航（单页面应用）
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { WeeklyReportPage } from './pages/WeeklyReportPage';

export default function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#1677ff',
          borderRadius: 6,
        },
      }}
    >
      <div className="app-shell">
        <WeeklyReportPage />
      </div>
    </ConfigProvider>
  );
}
