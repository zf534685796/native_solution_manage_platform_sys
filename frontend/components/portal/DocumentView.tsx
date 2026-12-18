// 文档管理 — 列表 + 详情切换（Markdown 渲染，提供返回）
// 契约 §1.7: GET /api/documents, GET /api/documents/:id

import { useEffect, useState } from 'react';
import { Table, Button, Spin, Empty, Alert, Descriptions, Tag } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import type { TableProps } from 'antd';
import { fetchDocuments, fetchDocumentDetail } from '../../api/client';
import { MarkdownView } from '../MarkdownView';
import type { DocumentItem } from '../../types';

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return iso;
  }
}

interface ListRow {
  key: string;
  title: string;
  createdAt: string;
  raw: DocumentItem;
}

const columns: TableProps<ListRow>['columns'] = [
  { title: '标题', dataIndex: 'title', key: 'title' },
  {
    title: '时间',
    dataIndex: 'createdAt',
    key: 'createdAt',
    width: 200,
    render: (val: string) => <Tag color="green">{val}</Tag>,
  },
];

export function DocumentView() {
  const [mode, setMode] = useState<'list' | 'detail'>('list');
  const [list, setList] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<DocumentItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetchDocuments();
        if (!mounted) return;
        setList(res.items);
        setLoading(false);
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const openDetail = async (id: string) => {
    setMode('detail');
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const item = await fetchDocumentDetail(id);
      setDetail(item);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : String(err));
    } finally {
      setDetailLoading(false);
    }
  };

  if (mode === 'detail') {
    return (
      <div>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => setMode('list')}
          style={{ marginBottom: 16 }}
        >
          返回列表
        </Button>
        {detailLoading ? (
          <div style={{ textAlign: 'center', padding: 60 }}>
            <Spin size="large" />
          </div>
        ) : detailError ? (
          <Alert type="error" message={`加载详情失败：${detailError}`} showIcon />
        ) : detail ? (
          <div>
            <Descriptions title={detail.title} bordered column={1} size="small">
              <Descriptions.Item label="创建时间">
                {formatDateTime(detail.created_at)}
              </Descriptions.Item>
              <Descriptions.Item label="更新时间">
                {formatDateTime(detail.updated_at)}
              </Descriptions.Item>
            </Descriptions>
            <div style={{ marginTop: 16, padding: 16, background: '#fafafa', borderRadius: 6 }}>
              <MarkdownView content={detail.content} />
            </div>
          </div>
        ) : (
          <Empty description="未找到文档" />
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
          <div style={{ marginTop: 12, color: '#666' }}>正在加载文档列表…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 40 }}>
        <Alert type="error" message={`文档列表加载失败：${error}`} showIcon />
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <div style={{ padding: 40 }}>
        <Empty description="暂无文档" />
      </div>
    );
  }

  const rows: ListRow[] = list.map((item) => ({
    key: item.id,
    title: item.title,
    createdAt: formatDateTime(item.created_at),
    raw: item,
  }));

  return (
    <Table<ListRow>
      columns={columns}
      dataSource={rows}
      onRow={(row) => ({
        onClick: () => openDetail(row.raw.id),
        style: { cursor: 'pointer' },
      })}
      pagination={{ pageSize: 20, showSizeChanger: false }}
      size="small"
      bordered
    />
  );
}
