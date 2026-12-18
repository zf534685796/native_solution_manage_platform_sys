import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';

export function NotFoundPage() {
  return (
    <Layout title="页面未找到" subtitle="404">
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-6xl font-bold text-slate-300">404</p>
        <p className="mt-4 text-lg text-slate-500">抱歉，您访问的页面不存在。</p>
        <Link
          to="/"
          className="mt-6 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700"
        >
          返回首页
        </Link>
      </div>
    </Layout>
  );
}
