/**
 * 前端类型定义 — 与 technical-contract.md 中的 API 响应结构一一对应。
 * 所有实体 ID 均为 UUID v4 string 类型，无类型转换。
 */

export interface Announcement {
  id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementListResponse {
  items: Announcement[];
}

export interface Document {
  id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentListResponse {
  items: Document[];
}

export interface KbCategory {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface KbCategoryListResponse {
  items: KbCategory[];
}

export interface KbEntry {
  id: string;
  category_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface KbEntryListResponse {
  items: KbEntry[];
}

export interface DashboardSummary {
  announcement_count: number;
  document_count: number;
  kb_entry_count: number;
  kb_category_count: number;
}

export interface DashboardMetric {
  id: string;
  metric_key: string;
  metric_value: string;
  metric_label: string;
  updated_at: string;
}

export interface DashboardStatsResponse {
  summary: DashboardSummary;
  metrics: DashboardMetric[];
}

export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}
