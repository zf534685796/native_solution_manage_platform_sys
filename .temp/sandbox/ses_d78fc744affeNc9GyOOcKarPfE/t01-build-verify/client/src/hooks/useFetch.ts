/**
 * useFetch — 通用数据获取 hook，统一处理加载中 / 空数据 / 错误 + 重试状态。
 */
import { useCallback, useEffect, useState, useRef } from 'react';
import { ApiRequestError } from '../api/client';

export interface FetchState<T> {
  data: T | null;
  loading: boolean;
  error: ApiRequestError | null;
}

export function useFetch<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = [],
): FetchState<T> & { retry: () => void } {
  const [state, setState] = useState<FetchState<T>>({
    data: null,
    loading: true,
    error: null,
  });
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const mountedRef = useRef(true);
  const [retryToken, setRetryToken] = useState(0);

  const retry = useCallback(() => setRetryToken((n) => n + 1), []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: null });
    fetcherRef
      .current()
      .then((data) => {
        if (!cancelled && mountedRef.current) {
          setState({ data, loading: false, error: null });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled && mountedRef.current) {
          const error =
            err instanceof ApiRequestError
              ? err
              : new ApiRequestError(0, 'UNKNOWN_ERROR', '发生未知错误。');
          setState({ data: null, loading: false, error });
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryToken, ...deps]);

  return { ...state, retry };
}
