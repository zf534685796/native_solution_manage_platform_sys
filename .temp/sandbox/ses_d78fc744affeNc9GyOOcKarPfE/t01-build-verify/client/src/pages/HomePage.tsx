import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useFetch } from '../hooks/useFetch';
import { fetchAnnouncements, fetchDocuments, fetchDashboardStats } from '../api';
import { ErrorBar } from '../components/ui/ErrorBar';
import { SkeletonList, SkeletonCards } from '../components/ui/Loading';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDate } from '../utils/format';

const NAV_CARDS = [
  { to: '/announcements', title: '公告管理', desc: '查看团队公告与通知', color: 'bg-blue-50 text-blue-600' },
  { to: '/documents', title: '文档管理', desc: '浏览项目文档与规范', color: 'bg-emerald-50 text-emerald-600' },
  { to: '/knowledge-base', title: '知识库', desc: '分类浏览知识条目', color: 'bg-purple-50 text-purple-600' },
  { to: '/dashboard', title: '数据看板', desc: '查看统计数据与指标', color: 'bg-amber-50 text-amber-600' },
];

export function HomePage() {
  const announcements = useFetch(() => fetchAnnouncements(5), []);
  const documents = useFetch(() => fetchDocuments(5), []);
  const stats = useFetch(() => fetchDashboardStats(), []);

  return (
    <Layout title="门户首页" subtitle="原生平台方案组综合管理平台">
      {/* 平台名称区 */}
      <div className="mb-6 rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 p-6 text-white">
        <h2 className="text-2xl font-bold">原生平台方案组综合管理平台</h2>
        <p className="mt-1 text-sm text-brand-50">
          公告 · 文档 · 知识库 · 数据看板 — 综合信息门户
        </p>
      </div>

      {/* 看板统计卡片 */}
      <section className="mb-6">
        <h3 className="mb-3 text-sm font-semibold text-slate-500 uppercase tracking-wide">数据概览</h3>
        {stats.loading ? (
          <SkeletonCards count={4} />
        ) : stats.error ? (
          <ErrorBar message={stats.error.message} onRetry={stats.retry} />
        ) : stats.data ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="公告总数" value={stats.data.summary.announcement_count} icon="📢" />
            <StatCard label="文档总数" value={stats.data.summary.document_count} icon="📄" />
            <StatCard label="知识条目" value={stats.data.summary.kb_entry_count} icon="📚" />
            <StatCard label="知识分类" value={stats.data.summary.kb_category_count} icon="🗂️" />
          </div>
        ) : null}
      </section>

      {/* 导航入口 */}
      <section className="mb-6">
        <h3 className="mb-3 text-sm font-semibold text-slate-500 uppercase tracking-wide">快捷入口</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NAV_CARDS.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="group rounded-lg border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-md"
            >
              <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg ${card.color}`}>
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </div>
              <p className="font-medium text-slate-800 group-hover:text-brand-700">{card.title}</p>
              <p className="mt-1 text-sm text-slate-400">{card.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 最新公告 */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">最新公告</h3>
            <Link to="/announcements" className="text-sm text-brand-600 hover:text-brand-700">查看全部 →</Link>
          </div>
          {announcements.loading ? (
            <SkeletonList count={3} />
          ) : announcements.error ? (
            <ErrorBar message={announcements.error.message} onRetry={announcements.retry} />
          ) : announcements.data && announcements.data.items.length > 0 ? (
            <div className="space-y-2">
              {announcements.data.items.map((item) => (
                <Link
                  key={item.id}
                  to={`/announcements/${item.id}`}
                  className="block rounded-lg border border-slate-200 bg-white p-4 transition hover:border-brand-300 hover:shadow-sm"
                >
                  <p className="font-medium text-slate-800">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{formatDate(item.created_at)}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-white">
              <EmptyState title="暂无公告" description="还没有发布任何公告。" />
            </div>
          )}
        </section>

        {/* 近期文档 */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">近期文档</h3>
            <Link to="/documents" className="text-sm text-brand-600 hover:text-brand-700">查看全部 →</Link>
          </div>
          {documents.loading ? (
            <SkeletonList count={3} />
          ) : documents.error ? (
            <ErrorBar message={documents.error.message} onRetry={documents.retry} />
          ) : documents.data && documents.data.items.length > 0 ? (
            <div className="space-y-2">
              {documents.data.items.map((item) => (
                <Link
                  key={item.id}
                  to={`/documents/${item.id}`}
                  className="block rounded-lg border border-slate-200 bg-white p-4 transition hover:border-brand-300 hover:shadow-sm"
                >
                  <p className="font-medium text-slate-800">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{formatDate(item.created_at)}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-white">
              <EmptyState title="暂无文档" description="还没有上传任何文档。" />
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="text-2xl">{icon}</span>
        <span className="text-3xl font-bold text-slate-800">{value}</span>
      </div>
      <p className="mt-2 text-sm text-slate-500">{label}</p>
    </div>
  );
}
