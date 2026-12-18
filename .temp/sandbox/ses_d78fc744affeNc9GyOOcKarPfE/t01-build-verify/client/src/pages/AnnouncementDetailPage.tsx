import { Link, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useFetch } from '../hooks/useFetch';
import { fetchAnnouncementById } from '../api';
import { ErrorBar } from '../components/ui/ErrorBar';
import { Skeleton } from '../components/ui/Loading';
import { formatDate } from '../utils/format';
import { renderMarkdown } from '../utils/markdown';

export function AnnouncementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, retry } = useFetch(
    () => fetchAnnouncementById(id!),
    [id],
  );

  return (
    <Layout title="公告详情" subtitle="查看公告完整内容">
      <div className="mb-4">
        <Link
          to="/announcements"
          className="inline-flex items-center text-sm text-brand-600 hover:text-brand-700"
        >
          <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 17l-5-5m0 0l5-5m-5 5h12" />
          </svg>
          返回公告列表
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
          <h2 className="text-xl font-bold text-slate-800">{data.title}</h2>
          <div className="mt-2 flex items-center space-x-4 text-xs text-slate-400">
            <span>发布时间：{formatDate(data.created_at)}</span>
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
