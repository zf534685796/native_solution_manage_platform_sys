// 门户首页 — 平台名称 + 5 个入口导航 + 最新 3 条公告 + 最近 3 篇文档 + 指标卡片
// 契约 §1.7, §5: GET /api/announcements?limit=3, GET /api/documents?limit=3, GET /api/dashboard/stats

import { useEffect, useState } from 'react';
import { Card, Row, Col, Spin, Empty, List, Statistic } from 'antd';
import {
  NotificationOutlined,
  FileTextOutlined,
  BookOutlined,
  DashboardOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import { fetchAnnouncements, fetchDocuments, fetchDashboardStats } from '../../api/client';
import type { Announcement, DocumentItem, DashboardStats } from '../../types';

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return iso;
  }
}

interface PortalHomeProps {
  onNavigate?: (tab: string) => void;
}

export function PortalHome({ onNavigate }: PortalHomeProps) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [annRes, docRes, statRes] = await Promise.all([
          fetchAnnouncements(3),
          fetchDocuments(3),
          fetchDashboardStats(),
        ]);
        if (!mounted) return;
        setAnnouncements(annRes.items);
        setDocuments(docRes.items);
        setStats(statRes);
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
          <div style={{ marginTop: 12, color: '#666' }}>正在加载门户首页…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 40 }}>
        <Empty description={`门户首页加载失败：${error}`} />
      </div>
    );
  }

  const entryCards = [
    { key: 'announcements', title: '公告管理', icon: <NotificationOutlined />, desc: '查看平台公告与详情' },
    { key: 'documents', title: '文档管理', icon: <FileTextOutlined />, desc: '浏览平台文档内容' },
    { key: 'kb', title: '知识库', icon: <BookOutlined />, desc: '按分类浏览知识条目' },
    { key: 'dashboard', title: '数据看板', icon: <DashboardOutlined />, desc: '查看平台数据概览' },
  ];

  return (
    <div>
      {/* 平台名称 */}
      <Card style={{ marginBottom: 16, background: 'linear-gradient(135deg, #1890ff 0%, #0050b3 100%)' }}>
        <div style={{ color: '#fff' }}>
          <HomeOutlined style={{ fontSize: 28, marginRight: 12 }} />
          <span style={{ fontSize: 24, fontWeight: 600 }}>原生平台方案组综合管理平台</span>
        </div>
        <p style={{ color: 'rgba(255,255,255,0.8)', marginTop: 8, marginBottom: 0 }}>
          统一提供重点商机跟踪、团队周报进展与计划、平台门户等综合管理功能
        </p>
      </Card>

      {/* 入口卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {entryCards.map((entry) => (
          <Col key={entry.key} xs={12} sm={12} md={6}>
            <Card
              hoverable
              size="small"
              onClick={() => onNavigate?.(entry.key)}
              style={{ textAlign: 'center', cursor: onNavigate ? 'pointer' : 'default' }}
            >
              <div style={{ fontSize: 28, color: '#1890ff', marginBottom: 8 }}>{entry.icon}</div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{entry.title}</div>
              <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>{entry.desc}</div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 指标卡片 */}
      {stats && (
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="公告总数" value={stats.summary.announcement_count} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="文档总数" value={stats.summary.document_count} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="知识条目" value={stats.summary.kb_entry_count} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="知识分类" value={stats.summary.kb_category_count} />
            </Card>
          </Col>
        </Row>
      )}

      {/* 最新公告与近期文档 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card title="最新公告" size="small">
            {announcements.length === 0 ? (
              <Empty description="暂无公告" />
            ) : (
              <List
                size="small"
                dataSource={announcements}
                renderItem={(item) => (
                  <List.Item>
                    <List.Item.Meta
                      title={item.title}
                      description={formatDateTime(item.created_at)}
                    />
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card title="近期文档" size="small">
            {documents.length === 0 ? (
              <Empty description="暂无文档" />
            ) : (
              <List
                size="small"
                dataSource={documents}
                renderItem={(item) => (
                  <List.Item>
                    <List.Item.Meta
                      title={item.title}
                      description={formatDateTime(item.created_at)}
                    />
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
