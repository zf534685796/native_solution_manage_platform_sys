import { Link, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useFetch } from '../hooks/useFetch';
import { fetchKbEntryById, fetchKbCategories } from '../api';
import { ErrorBar } from '../components/ui/ErrorBar';
import { Skeleton } from '../components/ui/Loading';
import { formatDate } from '../utils/format';
import { renderMarkdown } from '../utils/markdown';

export function KbEntryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, retry } = useFetch(
    () => fetchKbEntryById(id!),
    [id],
  );
  const categories = useFetch(() => fetchKbCategories(), []);

  const categoryName = (() => {
    if (!data || !categories.data) return null;
    const cat = categories.data.items.find((c) => c.id === data.category_id);
    return cat?.name ?? null;
  })();

  return (
    <Layout title="知识条目详情" subtitle="查看条目完整内容">
      <div className="mb-4">
        <Link
          to="/knowledge-base"
          className="inline-flex items-center text-sm text-brand-600 hover:text-brand-700"
        >
          <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 17l-5-5m0 0l5-5m-5 5h12" />
          </svg>
          返回知识库
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ) : error ? (
        <ErrorBar message={error.message} onRetry={retry} />
      ) : data ? (
        <article className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800">{data.title}</h2>
            {categoryName && (
              <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-600">
                {categoryName}
              </span>
            )}
          </div>
          <div className="mt-2 flex items-center space-x-4 text-xs text-slate-400">
            <span>创建时间：{formatDate(data.created_at)}</span>
            <span>更新时间：{formatDate(data.updated_at)}</span>
          </div>
          <div
            className="prose-content mt-4 border-t border-slate-100 pt-4 text-slate-700"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(data.content) }}
          />
        </article>
      ) : null}
    </Layout>
  );
}
