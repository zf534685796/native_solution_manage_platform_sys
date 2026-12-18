// Tab1 重点商机最新进展 — 10 列表格，风险事项行内编辑保存
// 列顺序按 technical-contract.md §5: 序号、客户名称、项目名称、预算金额范围、
// 机构销售对接人、机构FDE对接人、总部FDE负责人、所属机构名称(orgName??'-')、当前状态、风险事项

import { useState, useEffect, useMemo } from 'react';
import { Table, Input, Button, Space, App, Spin, Empty } from 'antd';
import { EditOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import type { TableProps } from 'antd';
import type { OpportunityItem } from '../../types';
import { saveRisk } from '../../api/client';

const RISK_MAX_LENGTH = 200;

interface RowItem extends OpportunityItem {
  _rowKey: string;
  _seq: number;
}

interface OpportunityTableProps {
  items: OpportunityItem[] | null;
  loading: boolean;
  onRiskSaved?: () => void;
}

function buildRowKey(item: OpportunityItem, index: number): string {
  const key = `${item.customerName}||${item.projectName}`;
  return item.customerName === '' && item.projectName ? `||${item.projectName}` : `${key}#${index}`;
}

export function OpportunityTable({ items, loading, onRiskSaved }: OpportunityTableProps) {
  const { message } = App.useApp();
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [savingKey, setSavingKey] = useState<string | null>(null);

  // 本地副本：风险保存后立即更新，同时同步轮询数据变化
  const [localItems, setLocalItems] = useState<OpportunityItem[] | null>(null);
  useEffect(() => {
    setLocalItems(items ?? null);
    setEditingKey(null);
  }, [items]);

  const rows: RowItem[] = useMemo(() => {
    const source = localItems ?? [];
    return source.map((item, index) => ({
      ...item,
      _rowKey: buildRowKey(item, index),
      _seq: index + 1,
    }));
  }, [localItems]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
        <div style={{ marginTop: 12, color: '#666' }}>正在加载商机数据…</div>
      </div>
    );
  }

  if (!localItems || localItems.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <Empty description="暂无商机数据" />
      </div>
    );
  }

  const startEdit = (row: RowItem) => {
    setEditingKey(row._rowKey);
    setEditingValue(row.riskContent ?? '');
  };

  const cancelEdit = () => {
    setEditingKey(null);
    setEditingValue('');
  };

  const doSave = async (row: RowItem) => {
    const value = editingValue.slice(0, RISK_MAX_LENGTH);
    if (editingValue.length > RISK_MAX_LENGTH) {
      message.warning(`风险事项不能超过${RISK_MAX_LENGTH}字符，已截取前${RISK_MAX_LENGTH}字`);
    }
    setSavingKey(row._rowKey);
    try {
      await saveRisk({
        customerName: row.customerName,
        projectName: row.projectName,
        riskContent: value,
      });
      message.success('风险事项已保存');
      setEditingKey(null);
      setEditingValue('');
      // 立即更新本地行数据（契约：保存后立即可读回）
      setLocalItems((prev) => {
        if (!prev) return prev;
        return prev.map((item) => {
          if (item.customerName === row.customerName && item.projectName === row.projectName) {
            return { ...item, riskContent: value };
          }
          return item;
        });
      });
      onRiskSaved?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      message.error(`保存失败：${msg}`);
    } finally {
      setSavingKey(null);
    }
  };

  const columns: TableProps<RowItem>['columns'] = [
    {
      title: '序号',
      dataIndex: '_seq',
      key: 'seq',
      width: 60,
      fixed: 'left',
    },
    {
      title: '客户名称',
      dataIndex: 'customerName',
      key: 'customerName',
      width: 200,
      render: (val: string) => val || '—',
    },
    {
      title: '项目名称',
      dataIndex: 'projectName',
      key: 'projectName',
      width: 200,
    },
    {
      title: '预算金额范围',
      dataIndex: 'budgetRange',
      key: 'budgetRange',
      width: 120,
      render: (val: string) => val || '—',
    },
    {
      title: '机构销售对接人',
      dataIndex: 'salesContact',
      key: 'salesContact',
      width: 120,
      render: (val: string) => val || '—',
    },
    {
      title: '机构FDE对接人',
      dataIndex: 'fdeContact',
      key: 'fdeContact',
      width: 120,
      render: (val: string) => val || '—',
    },
    {
      title: '总部FDE负责人',
      dataIndex: 'hqFdeOwner',
      key: 'hqFdeOwner',
      width: 120,
      render: (val: string) => val || '—',
    },
    {
      title: '所属机构名称',
      dataIndex: 'orgName',
      key: 'orgName',
      width: 120,
      render: (val: string | null) => (val && val.trim() ? val : '-'),
    },
    {
      title: '当前状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (val: string) => val || '—',
    },
    {
      title: '风险事项',
      dataIndex: 'riskContent',
      key: 'riskContent',
      width: 320,
      render: (_: string, row: RowItem) => {
        if (editingKey === row._rowKey) {
          return (
            <Space direction="vertical" style={{ width: '100%' }} size={4}>
              <Input.TextArea
                value={editingValue}
                onChange={(e) => setEditingValue(e.target.value)}
                autoSize={{ minRows: 2, maxRows: 4 }}
                maxLength={RISK_MAX_LENGTH}
                showCount
                disabled={savingKey === row._rowKey}
                style={{ fontSize: 13 }}
              />
              <Space>
                <Button
                  type="primary"
                  size="small"
                  icon={<CheckOutlined />}
                  loading={savingKey === row._rowKey}
                  onClick={() => doSave(row)}
                >
                  保存
                </Button>
                <Button
                  size="small"
                  icon={<CloseOutlined />}
                  onClick={cancelEdit}
                  disabled={savingKey === row._rowKey}
                >
                  取消
                </Button>
              </Space>
            </Space>
          );
        }
        return (
          <Space>
            <span style={{ color: row.riskContent ? undefined : '#999', fontSize: 13 }}>
              {row.riskContent || '—'}
            </span>
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              onClick={() => startEdit(row)}
            >
              编辑
            </Button>
          </Space>
        );
      },
    },
  ];

  return (
    <Table<RowItem>
      columns={columns}
      dataSource={rows}
      rowKey="_rowKey"
      scroll={{ x: 1400, y: 'calc(100vh - 320px)' }}
      pagination={false}
      size="small"
      bordered
    />
  );
}
