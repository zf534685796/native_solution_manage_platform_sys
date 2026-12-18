import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useFetch } from '../hooks/useFetch';
import { fetchDocuments } from '../api';
import { ErrorBar } from '../components/ui/ErrorBar';
import { SkeletonList } from '../components/ui/Loading';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDate } from '../utils/format';

export function DocumentsPage() {
  const { data, loading, error, retry } = useFetch(() => fetchDocuments(), []);

  return (
    <Layout title="文档管理" subtitle="浏览项目文档">
      {loading ? (
        <SkeletonList count={6} />
      ) : error ? (
        <ErrorBar message={error.message} onRetry={retry} />
      ) : data && data.items.length > 0 ? (
        <div className="space-y-3">
          {data.items.map((item) => (
            <Link
              key={item.id}
              to={`/documents/${item.id}`}
              className="block rounded-lg border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <svg className="mt-0.5 h-5 w-5 flex-shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <div>
                    <h3 className="font-semibold text-slate-800">{item.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                      {item.content.replace(/[#*`>\-\[\]()]/g, '').slice(0, 120)}
                      {item.content.length > 120 ? '...' : ''}
                    </p>
                  </div>
                </div>
                <span className="ml-4 flex-shrink-0 text-xs text-slate-400">
                  {formatDate(item.created_at)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-white">
          <EmptyState title="暂无文档" description="还没有添加任何文档内容。" />
        </div>
      )}
    </Layout>
  );
}
