// 知识库 — 左侧分类 + 右侧条目表格，点击条目进入详情（Markdown 渲染，提供返回）
// 契约 §1.7: GET /api/kb/categories, GET /api/kb/entries, GET /api/kb/entries/:id

import { useEffect, useState, useCallback } from 'react';
import {
  Table,
  Button,
  Spin,
  Empty,
  Alert,
  Descriptions,
  Tag,
  Menu,
} from 'antd';
import { ArrowLeftOutlined, AppstoreOutlined } from '@ant-design/icons';
import type { TableProps } from 'antd';
import { fetchKbCategories, fetchKbEntries, fetchKbEntryDetail } from '../../api/client';
import { MarkdownView } from '../MarkdownView';
import type { KbCategory, KbEntry } from '../../types';

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return iso;
  }
}

interface EntryRow {
  key: string;
  title: string;
  createdAt: string;
  raw: KbEntry;
}

const entryColumns: TableProps<EntryRow>['columns'] = [
  { title: '标题', dataIndex: 'title', key: 'title' },
  {
    title: '时间',
    dataIndex: 'createdAt',
    key: 'createdAt',
    width: 200,
    render: (val: string) => <Tag color="purple">{val}</Tag>,
  },
];

export function KnowledgeBaseView() {
  const [mode, setMode] = useState<'list' | 'detail'>('list');
  const [categories, setCategories] = useState<KbCategory[]>([]);
  const [entries, setEntries] = useState<KbEntry[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<KbEntry | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // 加载分类
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const catRes = await fetchKbCategories();
        if (!mounted) return;
        setCategories(catRes.items);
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

  // 加载条目
  const loadEntries = useCallback(async (categoryId?: string) => {
    setEntriesLoading(true);
    try {
      const res = await fetchKbEntries(categoryId);
      setEntries(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setEntriesLoading(false);
    }
  }, []);

  // 初始加载全部条目 + 分类切换时重新加载
  useEffect(() => {
    if (!loading) {
      loadEntries(selectedCategoryId);
    }
  }, [loading, selectedCategoryId, loadEntries]);

  const openDetail = async (id: string) => {
    setMode('detail');
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const item = await fetchKbEntryDetail(id);
      setDetail(item);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : String(err));
    } finally {
      setDetailLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
          <div style={{ marginTop: 12, color: '#666' }}>正在加载知识库…</div>
      </div>
    );
  }

  if (error && categories.length === 0) {
    return (
      <div style={{ padding: 40 }}>
        <Alert type="error" message={`知识库加载失败：${error}`} showIcon />
      </div>
    );
  }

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
          <Empty description="未找到知识条目" />
        )}
      </div>
    );
  }

  // 分类菜单项
  const menuItems = [
    {
      key: '__all__',
      icon: <AppstoreOutlined />,
      label: '全部分类',
    },
    ...categories.map((cat) => ({
      key: cat.id,
      label: cat.name,
    })),
  ];

  const entryRows: EntryRow[] = entries.map((item) => ({
    key: item.id,
    title: item.title,
    createdAt: formatDateTime(item.created_at),
    raw: item,
  }));

  return (
    <div style={{ display: 'flex', gap: 16 }}>
      {/* 左侧分类 */}
      <div style={{ width: 200, flexShrink: 0 }}>
        <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 14 }}>知识库分类</div>
        <Menu
          mode="inline"
          selectedKeys={[selectedCategoryId ?? '__all__']}
          items={menuItems}
          onClick={({ key }) => {
            setSelectedCategoryId(key === '__all__' ? undefined : key);
          }}
          style={{ borderInlineEnd: 'none' }}
        />
      </div>

      {/* 右侧条目 */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {entriesLoading ? (
          <div style={{ textAlign: 'center', padding: 60 }}>
            <Spin size="large" />
          </div>
        ) : entries.length === 0 ? (
          <Empty description="该分类下暂无知识条目" />
        ) : (
          <Table<EntryRow>
            columns={entryColumns}
            dataSource={entryRows}
            onRow={(row) => ({
              onClick: () => openDetail(row.raw.id),
              style: { cursor: 'pointer' },
            })}
            pagination={{ pageSize: 20, showSizeChanger: false }}
            size="small"
            bordered
          />
        )}
      </div>
    </div>
  );
}
