/**
 * 加载/错误/空态通用容器 — 统一 Tab 内容的加载与异常展示。
 */

import type { ReactNode } from 'react';
import { Spin, Result, Button, Empty } from 'antd';

interface StateContainerProps {
  loading: boolean;
  error: Error | null;
  empty?: boolean;
  emptyText?: string;
  onRetry?: () => void;
  children: ReactNode;
}

export function StateContainer({
  loading,
  error,
  empty = false,
  emptyText = '暂无数据',
  onRetry,
  children,
}: StateContainerProps) {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 0' }}>
        <Spin tip="加载中..." />
      </div>
    );
  }

  if (error) {
    return (
      <Result
        status="warning"
        title="数据加载失败"
        subTitle={error.message}
        extra={
          onRetry && (
            <Button type="primary" onClick={onRetry}>
              重试
            </Button>
          )
        }
      />
    );
  }

  if (empty) {
    return (
      <Empty
        description={emptyText}
        style={{ padding: '60px 0' }}
      />
    );
  }

  return <>{children}</>;
}
