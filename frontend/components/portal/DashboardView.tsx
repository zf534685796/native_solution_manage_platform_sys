// 数据看板 — 4 个内容计数卡片 + 指标卡片网格，标注「门户配置指标」
// 契约 §1.7: GET /api/dashboard/stats

import { useEffect, useState } from 'react';
import { Card, Row, Col, Spin, Empty, Alert, Statistic } from 'antd';
import { fetchDashboardStats } from '../../api/client';
import type { DashboardStats } from '../../types';

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return iso;
  }
}

export function DashboardView() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetchDashboardStats();
        if (!mounted) return;
        setStats(res);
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

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
          <div style={{ marginTop: 12, color: '#666' }}>正在加载数据看板…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 40 }}>
        <Alert type="error" message={`数据看板加载失败：${error}`} showIcon />
      </div>
    );
  }

  if (!stats) {
    return (
      <div style={{ padding: 40 }}>
        <Empty description="暂无数据" />
      </div>
    );
  }

  const summaryCards = [
    { title: '公告总数', value: stats.summary.announcement_count, color: '#1890ff' },
    { title: '文档总数', value: stats.summary.document_count, color: '#52c41a' },
    { title: '知识条目', value: stats.summary.kb_entry_count, color: '#722ed1' },
    { title: '知识分类', value: stats.summary.kb_category_count, color: '#fa8c16' },
  ];

  return (
    <div>
      {/* 内容计数卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {summaryCards.map((card) => (
          <Col key={card.title} xs={12} md={6}>
            <Card size="small">
              <Statistic
                title={card.title}
                value={card.value}
                valueStyle={{ color: card.color }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      {/* 指标卡片网格 */}
      <Card
        title="门户配置指标"
        size="small"
      >
        {stats.metrics.length === 0 ? (
          <Empty description="暂无配置指标" />
        ) : (
          <Row gutter={[16, 16]}>
            {stats.metrics.map((metric) => (
              <Col key={metric.id} xs={12} md={6}>
                <Card size="small" style={{ textAlign: 'center' }}>
                  <Statistic
                    title={metric.metric_label}
                    value={metric.metric_value}
                  />
                  <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
                    {formatDateTime(metric.updated_at)}
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Card>
    </div>
  );
}
