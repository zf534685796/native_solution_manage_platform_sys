import { Layout } from '../components/Layout';
import { useFetch } from '../hooks/useFetch';
import { fetchDashboardStats } from '../api';
import { ErrorBar } from '../components/ui/ErrorBar';
import { SkeletonCards, Skeleton } from '../components/ui/Loading';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDate } from '../utils/format';

export function DashboardPage() {
  const { data, loading, error, retry } = useFetch(() => fetchDashboardStats(), []);

  return (
    <Layout title="数据看板" subtitle="统计数据与自定义指标">
      {loading ? (
        <div className="space-y-6">
          <SkeletonCards count={4} />
          <div className="space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        </div>
      ) : error ? (
        <ErrorBar message={error.message} onRetry={retry} />
      ) : data ? (
        <div className="space-y-6">
          {/* 统计数据卡片 */}
          <section>
            <h3 className="mb-3 text-sm font-semibold text-slate-500 uppercase tracking-wide">模块统计</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="公告总数" value={data.summary.announcement_count} icon="📢" color="bg-blue-50 text-blue-700" />
              <StatCard label="文档总数" value={data.summary.document_count} icon="📄" color="bg-emerald-50 text-emerald-700" />
              <StatCard label="知识条目" value={data.summary.kb_entry_count} icon="📚" color="bg-purple-50 text-purple-700" />
              <StatCard label="知识分类" value={data.summary.kb_category_count} icon="🗂️" color="bg-amber-50 text-amber-700" />
            </div>
          </section>

          {/* 自定义指标展示 */}
          <section>
            <h3 className="mb-3 text-sm font-semibold text-slate-500 uppercase tracking-wide">自定义指标</h3>
            {data.metrics.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.metrics.map((metric) => (
                  <div
                    key={metric.id}
                    className="rounded-lg border border-slate-200 bg-white p-5"
                  >
                    <p className="text-sm text-slate-500">{metric.metric_label}</p>
                    <p className="mt-2 text-3xl font-bold text-slate-800">{metric.metric_value}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-slate-400">{metric.metric_key}</span>
                      <span className="text-xs text-slate-400">{formatDate(metric.updated_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-white">
                <EmptyState title="暂无自定义指标" description="还没有配置任何自定义指标。" />
              </div>
            )}
          </section>
        </div>
      ) : null}
    </Layout>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: string;
  color: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-lg text-lg ${color}`}>
          {icon}
        </span>
        <span className="text-3xl font-bold text-slate-800">{value}</span>
      </div>
      <p className="mt-2 text-sm text-slate-500">{label}</p>
    </div>
  );
}
