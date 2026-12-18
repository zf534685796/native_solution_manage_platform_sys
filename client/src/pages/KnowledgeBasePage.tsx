import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useFetch } from '../hooks/useFetch';
import { fetchKbCategories, fetchKbEntries } from '../api';
import { ErrorBar } from '../components/ui/ErrorBar';
import { SkeletonList } from '../components/ui/Loading';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDate } from '../utils/format';

export function KnowledgeBasePage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = useFetch(() => fetchKbCategories(), []);
  const entries = useFetch(
    () => fetchKbEntries(selectedCategory ?? undefined),
    [selectedCategory],
  );

  return (
    <Layout title="知识库" subtitle="分类浏览知识条目">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* 分类浏览 */}
        <aside className="lg:col-span-1">
          <h3 className="mb-3 text-sm font-semibold text-slate-500 uppercase tracking-wide">分类</h3>
          <div className="space-y-1 rounded-lg border border-slate-200 bg-white p-2">
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className={`w-full rounded-md px-3 py-2 text-left text-sm transition ${
                selectedCategory === null
                  ? 'bg-brand-50 text-brand-700 font-medium'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              全部条目
            </button>
            {categories.loading ? (
              <div className="space-y-2 p-2">
                <div className="h-4 animate-pulse rounded bg-slate-200" />
                <div className="h-4 animate-pulse rounded bg-slate-200" />
                <div className="h-4 animate-pulse rounded bg-slate-200" />
              </div>
            ) : categories.error ? (
              <p className="px-3 py-2 text-xs text-red-500">分类加载失败</p>
            ) : categories.data ? (
              categories.data.items.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`w-full rounded-md px-3 py-2 text-left text-sm transition ${
                    selectedCategory === cat.id
                      ? 'bg-brand-50 text-brand-700 font-medium'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat.name}
                </button>
              ))
            ) : null}
          </div>
        </aside>

        {/* 条目列表 */}
        <div className="lg:col-span-3">
          <h3 className="mb-3 text-sm font-semibold text-slate-500 uppercase tracking-wide">
            知识条目
            {selectedCategory && (
              <span className="ml-2 text-brand-600">（已筛选分类）</span>
            )}
          </h3>
          {entries.loading ? (
            <SkeletonList count={5} />
          ) : entries.error ? (
            <ErrorBar message={entries.error.message} onRetry={entries.retry} />
          ) : entries.data && entries.data.items.length > 0 ? (
            <div className="space-y-3">
              {entries.data.items.map((entry) => (
                <Link
                  key={entry.id}
                  to={`/knowledge-base/entries/${entry.id}`}
                  className="block rounded-lg border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <h4 className="font-semibold text-slate-800">{entry.title}</h4>
                    <span className="ml-4 flex-shrink-0 text-xs text-slate-400">
                      {formatDate(entry.created_at)}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                    {entry.content.replace(/[#*`>\-\[\]()]/g, '').slice(0, 120)}
                    {entry.content.length > 120 ? '...' : ''}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-white">
              <EmptyState
                title="暂无知识条目"
                description={selectedCategory ? '该分类下还没有知识条目。' : '知识库中还没有任何条目。'}
              />
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
