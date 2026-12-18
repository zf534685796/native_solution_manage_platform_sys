import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useFetch } from '../hooks/useFetch';
import { fetchAnnouncements } from '../api';
import { ErrorBar } from '../components/ui/ErrorBar';
import { SkeletonList } from '../components/ui/Loading';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDate } from '../utils/format';

export function AnnouncementsPage() {
  const { data, loading, error, retry } = useFetch(() => fetchAnnouncements(), []);

  return (
    <Layout title="公告管理" subtitle="按时间倒序排列">
      {loading ? (
        <SkeletonList count={6} />
      ) : error ? (
        <ErrorBar message={error.message} onRetry={retry} />
      ) : data && data.items.length > 0 ? (
        <div className="space-y-3">
          {data.items.map((item) => (
            <Link
              key={item.id}
              to={`/announcements/${item.id}`}
              className="block rounded-lg border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <h3 className="font-semibold text-slate-800">{item.title}</h3>
                <span className="ml-4 flex-shrink-0 text-xs text-slate-400">
                  {formatDate(item.created_at)}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                {item.content.replace(/[#*`>\-\[\]()]/g, '').slice(0, 120)}
                {item.content.length > 120 ? '...' : ''}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-white">
          <EmptyState title="暂无公告" description="还没有发布任何公告内容。" />
        </div>
      )}
    </Layout>
  );
}
