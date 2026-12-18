/**
 * 异步数据加载 Hook — 统一管理加载/错误/重试状态。
 */

import { useCallback, useEffect, useState } from 'react';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

/**
 * @param fetcher 返回 Promise 的取数函数
 * @param immediate 是否立即执行（默认 true）
 */
export function useAsync<T>(
  fetcher: () => Promise<T>,
  immediate = true,
) {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: immediate,
    error: null,
  });
  const [reloadToken, setReloadToken] = useState(0);

  const execute = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    fetcher()
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error: Error) =>
        setState({ data: null, loading: false, error }),
      );
  }, [fetcher, reloadToken]);

  useEffect(() => {
    if (immediate) {
      execute();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadToken]);

  const reload = useCallback(() => setReloadToken((t) => t + 1), []);

  return { ...state, reload };
}
